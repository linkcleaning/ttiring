// ─────────────────────────────────────────────────────────────
//  오늘 드는 귀인 (일간 기준 길신)
//
//  "오늘 귀인을 만난다", "계약이 성사된다" 같은 사건을 다루되,
//  지어낸 확률을 붙이지 않습니다. 대신 전통 규칙이 그대로 말해 주는
//  사실만 씁니다 — 오늘 일진의 지지가 내 귀인 자리에 해당하는가.
//
//  ■ 천을귀인(天乙貴人) — 일간마다 지지 두 자리. 사람의 도움, 위기 모면.
//    갑·무·경 → 축·미 / 을·기 → 자·신 / 병·정 → 해·유
//    신 → 인·오 / 임·계 → 묘·사
//    진(辰)·술(戌)은 천라지망이라 귀인이 임하지 않습니다.
//    → 쓰이는 지지가 축미자신해유인오묘사 열 자뿐이고 진술만 빠지는 것이
//      이 표가 제대로 옮겨졌다는 확인이 됩니다.
//
//  ■ 문창귀인(文昌貴人) — 일간마다 지지 한 자리. 문서·시험·계약.
//    갑→사 을→오 병→신 정→유 무→신 기→유 경→해 신→자 임→인 계→묘
//    규칙으로 되짚으면: 양간(갑병무경임)은 일간의 12운성 병지(病地),
//    음간(을정기신계)은 장생지(長生地)에 떨어집니다. 표와 일치해요.
//
//  확률(%)을 쓰지 않는 이유는 아래 주석에 적어 두었습니다.
// ─────────────────────────────────────────────────────────────
import { ANIMALS, BRANCHES, BRANCHES_KO, STEMS, STEMS_KO, fourPillars } from './saju.js';

/** 천을귀인: 일간 index(갑0~계9) → 지지 index 배열 (자0~해11) */
const CHEONEUL = [
  [1, 7],   // 갑 → 축 미
  [0, 8],   // 을 → 자 신
  [11, 9],  // 병 → 해 유
  [11, 9],  // 정 → 해 유
  [1, 7],   // 무 → 축 미
  [0, 8],   // 기 → 자 신
  [1, 7],   // 경 → 축 미
  [2, 6],   // 신 → 인 오
  [3, 5],   // 임 → 묘 사
  [3, 5],   // 계 → 묘 사
];

/** 문창귀인: 일간 index → 지지 index */
const MUNCHANG = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
//               갑사 을오 병신 정유 무신 기유 경해 신자 임인 계묘

export const GWIIN = {
  천을: {
    key: '천을', name: '귀인', hanja: '天乙貴人', icon: '🌟',
    short: '귀인이 드는 날',
    desc: '옛 책이 신살 가운데 가장 좋은 별로 꼽은 자리예요. 혼자 애쓰던 일에 사람이 붙는 날입니다.',
    use: '먼저 연락해 보세요. 부탁하기 좋은 날이고, 거절당해도 손해가 적어요.',
  },
  문창: {
    key: '문창', name: '문서', hanja: '文昌貴人', icon: '📄',
    short: '문서가 풀리는 날',
    desc: '글·시험·계약 문서를 맡는 자리예요. 머리가 맑고 말이 정리되어 나옵니다.',
    use: '계약서·제안서·신청서처럼 글자로 남는 일을 오늘로 당겨 보세요.',
  },
};

/** 그날의 일진 (일주만) */
function dayOf(y, m, d) {
  return fourPillars(y, m, d, null, Date.UTC(y, m - 1, d, 3)).day;
}

const ymd = (dt) => [dt.getFullYear(), dt.getMonth() + 1, dt.getDate()];

/**
 * 오늘 내게 드는 귀인
 * @param dayStem 내 일간 index
 * @param date    날짜
 */
export function gwiinOfDay(dayStem, date = new Date()) {
  const [y, m, d] = ymd(date);
  const t = dayOf(y, m, d);
  const out = [];
  if (CHEONEUL[dayStem].includes(t.branch)) out.push(GWIIN.천을);
  if (MUNCHANG[dayStem] === t.branch) out.push(GWIIN.문창);
  return {
    list: out,
    branch: t.branch,
    branchKo: `${BRANCHES_KO[t.branch]}(${ANIMALS[t.branch]})`,
    gz: `${STEMS_KO[t.stem]}${BRANCHES_KO[t.branch]}`,
    gzHanja: `${STEMS[t.stem]}${BRANCHES[t.branch]}`,
  };
}

/**
 * 다음에 그 귀인이 드는 날 (안 뜬 날에도 돌아올 이유를 만들어 줍니다)
 * @returns { date, inDays } | null
 */
export function nextGwiin(dayStem, key, from = new Date(), limit = 40) {
  const want = key === '천을' ? CHEONEUL[dayStem] : [MUNCHANG[dayStem]];
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let k = 1; k <= limit; k += 1) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k);
    const [y, m, d] = ymd(dt);
    if (want.includes(dayOf(y, m, d).branch)) return { date: dt, inDays: k };
  }
  return null;
}

/** 내 귀인 지지가 어느 글자인지 (설명용) */
export function myGwiinBranches(dayStem) {
  return {
    천을: CHEONEUL[dayStem].map((b) => `${BRANCHES_KO[b]}(${ANIMALS[b]})`),
    문창: `${BRANCHES_KO[MUNCHANG[dayStem]]}(${ANIMALS[MUNCHANG[dayStem]]})`,
  };
}

// ── 표가 제대로 들어갔는지 스스로 확인 ────────────────────────
// 앱이 켜질 때마다 돌리기엔 아까우니, 검증 스크립트에서만 불러 씁니다.
export function selfCheck() {
  const errs = [];

  // 1) 천을귀인에 진(4)·술(10)이 끼면 안 됩니다
  CHEONEUL.forEach((bs, s) => {
    bs.forEach((b) => {
      if (b === 4 || b === 10) errs.push(`천을: ${STEMS_KO[s]}에 ${BRANCHES_KO[b]}(천라지망)이 들어감`);
    });
  });

  // 2) 천을귀인이 쓰는 지지는 정확히 열 자(진·술 제외)여야 합니다
  const used = new Set(CHEONEUL.flat());
  if (used.size !== 10) errs.push(`천을: 쓰이는 지지가 ${used.size}자 (10자여야 함)`);

  // 3) 문창귀인을 12운성으로 되짚어 확인
  //    양간은 병지, 음간은 장생지. 12운성은 양간 순행·음간 역행으로 돕니다.
  const JANGSAENG = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // 갑해 을오 병인 정유 무인 기유 경사 신자 임신 계묘
  MUNCHANG.forEach((b, s) => {
    const yang = s % 2 === 0;
    // 장생에서 병(病)까지는 양간 +6, 음간 -6
    const expect = yang ? (JANGSAENG[s] + 6) % 12 : JANGSAENG[s];
    if (b !== expect) {
      errs.push(`문창: ${STEMS_KO[s]} → 표는 ${BRANCHES_KO[b]}, ${yang ? '병지' : '장생지'} 계산은 ${BRANCHES_KO[expect]}`);
    }
  });

  return errs;
}
