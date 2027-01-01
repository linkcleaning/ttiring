// ─────────────────────────────────────────────────────────────
//  기록 백업·복원
//
//  왜 필요하냐면:
//  앱에 등록한 사람·관상 기록은 전부 이 기기 안에만 있어요.
//  그래서 ① 앱을 지웠다 다시 받거나 ② 폰을 바꾸면 사라집니다.
//  (아이폰은 앱을 지울 때 그 앱의 저장 공간을 통째로 지워요.)
//  게다가 저장 공간이 부족하거나 한동안 앱을 안 열면
//  iOS가 알아서 비워 버리는 경우도 있어요.
//
//  그래서 "백업 파일 하나로 통째로 들고 다니기"를 만들어 둡니다.
//  서버에 올리지 않아요 — 파일은 쓰는 사람 폰·클라우드에만 남습니다.
// ─────────────────────────────────────────────────────────────
import { isCapacitor } from './nativeBridge.js';
import { setItem } from './safeStore.js';

/** 백업에 담는 키 앞글자 */
const PREFIXES = ['ttiring.', 'paljja.'];

/**
 * 백업에서 빼는 키.
 * 알림 구독 주소는 그 기기에서만 쓸 수 있는 값이라,
 * 다른 폰에 옮겨 넣으면 알림이 엉뚱하게 꼬여요.
 */
const EXCLUDE = ['ttiring.push.endpoint', 'ttiring.push.tz', 'ttiring.notify.last'];

const FACE_PREFIX = 'ttiring.face.';

const two = (n) => String(n).padStart(2, '0');
const stamp = (d = new Date()) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}`;

/** 지금 기기에 저장된 것들을 모읍니다 */
function collect() {
  const data = {};
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (!PREFIXES.some((p) => k.startsWith(p))) continue;
      if (EXCLUDE.includes(k)) continue;
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = v;
    }
  } catch { /* 저장소를 못 읽는 환경 */ }
  return data;
}

/** 백업 안에 사람이 몇 명, 관상이 몇 건 들었는지 세어요 */
export function summarize(data) {
  let people = 0;
  try {
    const raw = data['ttiring.people.v1'];
    if (raw) people = JSON.parse(raw).length || 0;
  } catch { people = 0; }
  const faces = Object.keys(data).filter((k) => k.startsWith(FACE_PREFIX)).length;
  return { people, faces, keys: Object.keys(data).length };
}

/** 백업 꾸러미를 만듭니다 */
export function makeBackup() {
  const data = collect();
  return {
    app: 'ttiring',
    v: 1,
    at: new Date().toISOString(),
    counts: summarize(data),
    data,
  };
}

export const backupFileName = () => `saju-backup-${stamp()}.json`;

/**
 * 백업 파일을 내보냅니다.
 * 앱 안에서는 공유 창(카톡·파일에 저장·에어드롭)으로,
 * 브라우저에서는 그냥 다운로드로 떨어져요.
 * @returns {Promise<{ok: boolean, counts: object, how: string}>}
 */
export async function exportBackup() {
  const pack = makeBackup();
  const text = JSON.stringify(pack);
  const name = backupFileName();

  if (isCapacitor()) {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const saved = await Filesystem.writeFile({
      path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8,
    });
    await Share.share({
      title: '사주뽑기 백업',
      text: `사주뽑기 기록 백업 (${pack.counts.people}명)`,
      files: [saved.uri],
    });
    return { ok: true, counts: pack.counts, how: 'share' };
  }

  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return { ok: true, counts: pack.counts, how: 'download' };
}

/**
 * 고른 파일을 읽어서 백업이 맞는지 확인만 합니다. (아직 덮어쓰지 않아요)
 * @returns {Promise<{ok:boolean, reason?:string, pack?:object, counts?:object}>}
 */
export async function readBackupFile(file) {
  if (!file) return { ok: false, reason: '파일을 고르지 않았어요.' };
  let pack;
  try {
    pack = JSON.parse(await file.text());
  } catch {
    return { ok: false, reason: '백업 파일이 아니에요. (내용을 읽을 수 없어요)' };
  }
  if (!pack || pack.app !== 'ttiring' || typeof pack.data !== 'object' || !pack.data) {
    return { ok: false, reason: '사주뽑기 백업 파일이 아니에요.' };
  }
  const counts = summarize(pack.data);
  if (!counts.keys) return { ok: false, reason: '백업이 비어 있어요.' };
  return { ok: true, pack, counts };
}

/**
 * 백업을 기기에 되돌려 넣습니다.
 * 백업에 든 항목만 덮어쓰고, 백업에 없는 건 그대로 둬요.
 * @returns {number} 되살린 항목 수
 */
export function applyBackup(pack) {
  const data = pack?.data || {};
  let n = 0;
  Object.entries(data).forEach(([k, v]) => {
    if (!PREFIXES.some((p) => k.startsWith(p))) return; // 엉뚱한 키는 무시
    if (EXCLUDE.includes(k)) return;
    if (typeof v !== 'string') return;
    try { setItem(k, v); n += 1; } catch { /* 저장 불가 */ }
  });
  return n;
}

/** 백업 파일에 적힌 날짜를 사람이 읽는 말로 */
export function backupWhen(pack) {
  try {
    const d = new Date(pack.at);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  } catch { return ''; }
}
