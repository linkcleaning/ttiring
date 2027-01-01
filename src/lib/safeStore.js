// ─────────────────────────────────────────────────────────────
//  기록 지킴이 — 기록이 저절로 사라지지 않게
//
//  왜 필요하냐면:
//  아이폰 앱은 웹 화면을 띄워 쓰는 구조라, 등록한 사람·관상·설정이
//  브라우저 저장소(localStorage)에 들어갑니다.
//  그런데 iOS는 이 저장소를 "언제 지워도 되는 임시 자리"로 봐요.
//  한동안 앱을 안 열거나 폰 용량이 모자라면 조용히 비워 버립니다.
//  (실제로 7일 동안 안 열면 지우는 규칙이 있어요.)
//
//  그래서 앱 안에서는 같은 내용을 앱 전용 저장 공간에도 한 벌 더 적어 둡니다.
//  앱을 열 때 브라우저 저장소가 비어 있으면, 이 한 벌을 보고 조용히 되살려 놓아요.
//
//  ※ 이건 "저절로 지워지는 것"만 막아 줍니다.
//     앱을 손으로 지웠다가 다시 받으면 앱 전용 공간도 함께 지워지니,
//     그때는 [설정 → 기록 백업하기]로 만들어 둔 파일이 필요해요.
//     (그래서 설정 화면에서 백업을 권해 두었습니다.)
// ─────────────────────────────────────────────────────────────
import { isCapacitor } from './nativeBridge.js';

/** 지킬 키 앞글자 (백업과 같은 기준) */
const PREFIXES = ['ttiring.', 'paljja.'];

/**
 * 한 벌 더 적을 때 빼는 키.
 * 알림 구독 주소·시간대는 그 시점에만 쓰는 값이라, 되살리면 오히려 알림이 꼬여요.
 */
const EXCLUDE = ['ttiring.push.endpoint', 'ttiring.push.tz', 'ttiring.notify.last'];

const FILE = 'ttiring-store.json';
const DEBOUNCE_MS = 1200;

let ready = false; // 되살리기가 끝나기 전에는 덮어쓰지 않아요
let timer = null;
let writing = false;
let again = false;

const keep = (k) => !!k && PREFIXES.some((p) => k.startsWith(p)) && !EXCLUDE.includes(k);

/**
 * 휴대폰 쪽에 물어봤는데 답이 안 오는 경우가 있어요.
 * (옛 앱처럼 그 기능이 없는 껍데기 안에서 돌 때)
 * 그럴 때 영영 기다리지 않도록, 정해진 시간이 지나면 포기합니다.
 */
const TIMEOUT_MS = 2500;
function withTimeout(promise, ms = TIMEOUT_MS) {
  return new Promise((resolve, reject) => {
    let done = false;
    const t = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error('시간 초과'));
    }, ms);
    promise.then(
      (v) => { if (!done) { done = true; clearTimeout(t); resolve(v); } },
      (e) => { if (!done) { done = true; clearTimeout(t); reject(e); } },
    );
  });
}

/** 지금 브라우저 저장소에 있는 것을 통째로 모읍니다 */
function snapshot() {
  const data = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!keep(k)) continue;
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = v;
    }
  } catch { /* 저장소를 못 읽는 환경 */ }
  return data;
}

// ── 읽기·쓰기 (앱이든 브라우저든 이 세 개만 쓰세요) ────────────

export function getItem(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}

export function setItem(k, v) {
  try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ }
  mirrorSoon();
}

export function removeItem(k) {
  try { localStorage.removeItem(k); } catch { /* 무시 */ }
  mirrorSoon();
}

/** 여러 개를 한 번에 바꾼 뒤 딱 한 번만 적고 싶을 때 */
export function touch() {
  mirrorSoon();
}

// ── 앱 전용 저장 공간에 한 벌 더 ──────────────────────────────

function mirrorSoon() {
  if (!ready || !isCapacitor()) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; mirrorNow(); }, DEBOUNCE_MS);
}

async function mirrorNow() {
  if (!ready || !isCapacitor()) return;
  if (writing) { again = true; return; } // 쓰는 중이면 끝나고 한 번 더
  writing = true;
  try {
    const { Filesystem, Directory, Encoding } = await withTimeout(import('@capacitor/filesystem'));
    const pack = { app: 'ttiring', v: 1, at: new Date().toISOString(), data: snapshot() };
    await withTimeout(Filesystem.writeFile({
      path: FILE,
      data: JSON.stringify(pack),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    }));
  } catch { /* 못 적어도 앱은 그대로 돌아가야 해요 */ }
  writing = false;
  if (again) { again = false; mirrorNow(); }
}

/**
 * 앱을 열 때 한 번 — 브라우저 저장소가 비워졌으면 되살립니다.
 * 화면을 그리기 전에 끝내야 해서 main.jsx에서 기다렸다가 그려요.
 * @returns {Promise<{restored:number}>} 되살린 칸 수
 */
export async function restoreIfEmptied() {
  if (!isCapacitor()) { ready = true; return { restored: 0 }; }

  let restored = 0;
  try {
    const { Filesystem, Directory, Encoding } = await withTimeout(import('@capacitor/filesystem'));
    const read = await withTimeout(Filesystem.readFile({
      path: FILE, directory: Directory.Data, encoding: Encoding.UTF8,
    }));
    const pack = JSON.parse(read.data);
    if (pack?.app === 'ttiring' && pack.data && typeof pack.data === 'object') {
      for (const [k, v] of Object.entries(pack.data)) {
        if (!keep(k) || typeof v !== 'string') continue;
        // 지금 있는 값은 손대지 않아요 — 살아 있는 쪽이 늘 최신입니다
        if (localStorage.getItem(k) !== null) continue;
        try { localStorage.setItem(k, v); restored += 1; } catch { /* 무시 */ }
      }
    }
  } catch { /* 처음 켠 앱이라 파일이 없는 게 보통이에요 */ }

  ready = true;
  mirrorNow(); // 첫 실행이면 여기서 한 벌이 만들어집니다
  return { restored };
}

/**
 * 앱을 내리거나 화면을 덮을 때, 기다리던 쓰기를 바로 끝냅니다.
 * (예약만 해 두고 앱이 꺼지면 그 사이 바뀐 게 날아가니까요)
 */
export function flush() {
  if (timer) { clearTimeout(timer); timer = null; }
  mirrorNow();
}

/** 앱이 가려지거나 닫힐 때 바로 적도록 걸어 둡니다 */
export function watchLifecycle() {
  if (typeof document === 'undefined') return;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  window.addEventListener('pagehide', flush);
}
