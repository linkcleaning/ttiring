// ─────────────────────────────────────────────────────────────
//  열두 띠 운세 (신년 이벤트)
//
//  · 생일을 몰라도 띠 하나로 보는, 설 무렵에만 잠깐 여는 코너예요.
//    개인 신년운세([[sinnyeon.js]])가 사주 여덟 글자로 보는 거라면
//    이쪽은 '그해 지지 vs 내 띠' 한 겹만 봅니다. 그래서 가볍고,
//    화면에도 '띠 하나로만 본 거예요'라고 적어 둬요.
//
//  · 지어낸 말이 아니라 앱이 쓰는 그 표에서 뽑아요.
//    육합·삼합·충·원진·해는 saju.js의 branchRelation,
//    삼재는 sinnyeon.js의 samjae를 그대로 씁니다.
//    그래서 개인 신년운세와 말이 어긋나지 않아요.
//
//  · 해를 가리지 않고 돌아가요. 2028년이 되면 무신년 기준으로
//    저절로 다시 계산됩니다 (글도 관계에서 뽑아 쓰니까요).
// ─────────────────────────────────────────────────────────────
import {
  ANIMALS, BRANCHES_KO, ELEMENTS_KO, HIDDEN_STEMS, STEMS_KO, STEM_EL,
  branchRelation, mod, twelveStage,
} from './saju.js';
import { monthPillar, samjae, yearPillar } from './sinnyeon.js';
import { tableLunarToSolar } from './lunarTable.js';
import { eun } from './josa.js';

const mainEl = (b) => STEM_EL[HIDDEN_STEMS[b].at(-1)];
const inPairs = (ps, a, b) => ps.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// branchRelation이 안 보는 두 가지를 여기서 봅니다
const HYEONG = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]]; // 삼형·자묘형
const PA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];             // 파
const BANGHAP = [[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 0, 1]];            // 봄·여름·가을·겨울

const STAGE_W = { 장생: 4, 목욕: 0, 관대: 3, 건록: 5, 제왕: 4, 쇠: 0, 병: -3, 사: -4, 묘: -2, 절: -4, 태: 0, 양: 1 };
const SAMJAE_W = { 들삼재: -10, 눌삼재: -6, 날삼재: -2 };

// 오행 방위·숫자·빛깔 (목 화 토 금 수)
const EL_COLOR = ['초록', '빨강', '노랑', '하양', '검정'];
const EL_DIR = ['동쪽', '남쪽', '가운데', '서쪽', '북쪽'];
const EL_NUM = [[3, 8], [2, 7], [5, 10], [4, 9], [1, 6]];

/** 그해 지지가 내 띠에 어떤 자리인지 — 가장 센 것 하나 */
function relationOf(zodiac, yb) {
  const base = branchRelation(zodiac, yb);          // 동기·삼합·육합·충·원진·해
  if (base.includes('육합')) return '육합';
  if (base.includes('충')) return '충';
  if (inPairs(HYEONG, zodiac, yb)) return '형';
  if (base.includes('원진')) return '원진';
  if (base.includes('해')) return '해';
  if (inPairs(PA, zodiac, yb)) return '파';
  if (base.includes('삼합')) return '삼합';
  if (base.includes('동기')) return '복음';
  if (BANGHAP.some((g) => g.includes(zodiac) && g.includes(yb))) return '방합';
  return '무관';
}

// 등급은 지지 관계가 정합니다. 천간·12운성은 같은 등급 안에서 점수만 움직여요.
// (충을 '나쁨'이 아니라 '변동'으로 두는 건 옛 책의 뜻 그대로예요 —
//  충은 가만히 못 있는 해지, 망하는 해가 아니거든요)
const REL_GRADE = {
  육합: { label: '최고', tone: 'top', base: 88 },
  삼합: { label: '좋음', tone: 'good', base: 78 },
  방합: { label: '좋음', tone: 'good', base: 72 },
  복음: { label: '무난', tone: 'mid', base: 62 },
  무관: { label: '무난', tone: 'mid', base: 62 },
  충: { label: '변동', tone: 'move', base: 48 },
  파: { label: '조심', tone: 'care', base: 50 },
  해: { label: '조심', tone: 'care', base: 50 },
  원진: { label: '조심', tone: 'care', base: 50 },
  형: { label: '조심', tone: 'care', base: 46 },
};
// 달 흐름을 매길 때만 쓰는 상대 점수
const REL_W = { 육합: 18, 삼합: 15, 방합: 8, 무관: 0, 복음: -4, 파: -6, 해: -7, 원진: -7, 형: -13, 충: -18 };

/** 그해 천간이 내 띠에게 어떤 노릇을 하는지 */
function stemRole(yearStemEl, zodiacEl) {
  if (yearStemEl === zodiacEl) return 'same';                 // 같은 기운
  if (mod(yearStemEl + 1, 5) === zodiacEl) return 'feed';     // 올해가 나를 생함
  if (mod(zodiacEl + 1, 5) === yearStemEl) return 'drain';    // 내가 올해를 생함
  if (mod(yearStemEl + 2, 5) === zodiacEl) return 'press';    // 올해가 나를 극함
  return 'lead';                                              // 내가 올해를 극함
}
const ROLE_W = { feed: 5, same: 3, lead: 2, drain: 2, press: -5 };

// ── 글감 ──────────────────────────────────────────────────────
const REL_TEXT = {
  육합: {
    head: '손을 맞잡는 해',
    flow: (a, y) => `${y}의 기운과 ${a}띠가 서로 손을 잡는 자리예요. 열두 띠 가운데 올해와 가장 사이가 좋은 자리라, 혼자 애쓰던 일에 사람이 붙습니다.`,
    good: '사람을 통해 풀리는 해예요. 미뤄 둔 연락, 소개받는 자리, 같이 하자는 제안을 마다하지 마세요.',
    careful: '좋다고 다 받으면 그릇이 넘쳐요. 올해는 고르는 눈이 복을 지킵니다.',
  },
  삼합: {
    head: '같은 편으로 묶이는 해',
    flow: (a, y) => `${a}띠는 ${y}과 한 묶음(삼합)으로 도는 자리예요. 혼자 끌던 일이 여럿의 일이 되면서 속도가 붙습니다.`,
    good: '모임·동업·팀 일이 잘 맞아요. 이름을 걸고 같이 하는 일에서 성과가 납니다.',
    careful: '사람이 모이면 돈 이야기가 따라와요. 금액과 몫은 입이 아니라 종이에 적어 두세요.',
  },
  방합: {
    head: '결이 맞는 해',
    flow: (a, y) => `${a}띠는 ${y}과 같은 계절에 서 있어요. 크게 출렁이진 않아도, 하던 일이 제 결대로 흘러갑니다.`,
    good: '새로 벌이기보다 하던 걸 키우기 좋아요. 쌓아 온 쪽에서 열매가 납니다.',
    careful: '무난한 해일수록 미루기 쉬워요. 올해 안 한 일은 내년에도 안 합니다.',
  },
  복음: {
    head: '제 해를 만난 자리',
    flow: (a, y) => `${y}은 ${a}띠의 해예요. 눈에 띄고 불려 다니지만, 제 해를 그대로 밟는 자리(복음)라 옛 책은 되레 몸을 낮추라고 일러요.`,
    good: '이름이 알려지는 해예요. 내보일 것이 있으면 올해 내보이세요.',
    careful: '주목받는 만큼 탈도 눈에 띕니다. 과속·과음·과한 약속, 이 셋만 줄이면 됩니다.',
  },
  충: {
    head: '크게 움직이는 해',
    flow: (a, y) => `${a}띠는 ${y}과 정면으로 맞서는 자리(충)예요. 열두 띠 중 가장 많이 흔들리는 해입니다. 다만 충은 '나쁜 해'가 아니라 '가만히 못 있는 해'예요.`,
    good: '이사·이직·정리처럼 스스로 움직이면 그 기운을 써 버립니다. 내가 먼저 움직이는 게 상책이에요.',
    careful: '가만히 있으면 밖에서 흔들어요. 보증·큰 투자·급한 결정은 올해만 피하세요.',
  },
  형: {
    head: '서로 밀치는 해',
    flow: (a, y) => `${a}띠는 ${y}과 서로 밀치는 자리(형)예요. 큰 사고보다는 시비·서류·몸처럼 잔 데서 걸립니다.`,
    good: '미뤄 둔 검진, 안 보던 계약서, 흐지부지한 관계를 올해 정리하면 깔끔해져요.',
    careful: '말로 지는 게 이기는 해예요. 다툼은 길어지면 반드시 문서로 갑니다.',
  },
  파: {
    head: '금이 가기 쉬운 해',
    flow: (a, y) => `${a}띠는 ${y}과 살짝 어긋나는 자리(파)예요. 크게 깨지진 않아도, 오래 두고 쓰던 것에 금이 갑니다.`,
    good: '고치고 바꾸기 좋은 해예요. 낡은 것을 먼저 손보면 사고로 안 옵니다.',
    careful: '약속과 물건, 둘 다 조심. 특히 빌려주고 빌리는 일은 올해 미루세요.',
  },
  해: {
    head: '괜히 엇갈리는 해',
    flow: (a, y) => `${a}띠는 ${y}과 은근히 어긋나는 자리(해)예요. 큰일은 없는데 사람 때문에 피곤한 일이 잦습니다.`,
    good: '설명을 아끼지 마세요. 올해는 말을 한 번 더 한 쪽이 이깁니다.',
    careful: '중간에서 전해 듣는 말은 반쯤만 믿으세요. 오해가 오해를 부르는 해예요.',
  },
  원진: {
    head: '까닭 없이 서먹한 해',
    flow: (a, y) => `${a}띠는 ${y}과 원진(怨嗔)으로 마주 봐요. 이유를 딱 집기 어려운데 자꾸 어긋나는, 그런 해입니다.`,
    good: '사람을 바꾸려 들지 말고 거리를 조절하세요. 멀어지면 멀쩡해집니다.',
    careful: '마음 상한 일을 담아 두면 몸으로 와요. 올해는 푸는 자리를 꼭 만드세요.',
  },
  무관: {
    // 얽히는 데가 없는 띠가 넷씩 나오는 해도 있어서, 제목도 천간 노릇으로 갈라요
    head: {
      feed: '받쳐 주는 손이 있는 해',
      same: '내 힘으로 가는 해',
      drain: '바쁘게 쓰이는 해',
      press: '규칙이 센 해',
      lead: '내가 쥐고 가는 해',
    },
    flow: (a, y) => `${a}띠는 ${y}과 특별히 얽히는 데가 없어요. 밀어주지도 막지도 않는, 온전히 내 몫대로 가는 해입니다.`,
    // 얽히는 데가 없는 띠끼리 똑같은 말이 나오면 안 되니,
    // 그해 천간이 맡은 노릇으로 갈라서 씁니다.
    good: {
      feed: '윗사람·어른 쪽에서 길이 열려요. 먼저 찾아가 묻는 쪽이 이깁니다.',
      same: '내 힘으로 가는 해라, 혼자 끝낼 수 있는 일에서 성과가 납니다.',
      drain: '쓰임이 많은 해라 내보일 자리가 늘어요. 실력을 보여 주기 좋습니다.',
      press: '규칙이 센 쪽에서 되레 유리해요. 서류·자격·기한을 먼저 챙기세요.',
      lead: '내가 쥐고 가는 해예요. 미뤄 둔 결정을 올해 내리세요.',
    },
    careful: {
      feed: '받는 게 많으면 갚을 것도 생겨요. 호의와 거래를 섞지 마세요.',
      same: '비슷한 사람이 늘어요. 같은 자리를 두고 겨루면 속도로 가르세요.',
      drain: '다 받으면 몸이 먼저 지쳐요. 올해는 거절하는 것도 일입니다.',
      press: '윗선과 부딪히면 길어집니다. 한 번 접고 가는 쪽이 빨라요.',
      lead: '밀어붙이면 되긴 되는데 사람이 상해요. 속도를 반만 내세요.',
    },
  },
};

// 그 띠의 기운이 올해 자리에서 어느 단계인지 (12운성)
const STAGE_TEXT = {
  장생: '기운이 막 돋는 단계(장생)라, 새로 배우고 시작하는 일이 잘 붙어요.',
  목욕: '아직 다듬어지기 전(목욕)이라 마음이 자주 바뀝니다. 한 가지만 붙드세요.',
  관대: '옷을 갖춰 입는 단계(관대)라, 맡는 자리나 역할이 한 뼘 올라가요.',
  건록: '제 힘이 가장 실리는 단계(건록)라, 벌인 만큼 그대로 돌아옵니다.',
  제왕: '기운이 꼭대기에 닿는 단계(제왕)예요. 밀어붙일 수 있지만 꺾이기도 쉬운 자리입니다.',
  쇠: '한풀 꺾이는 단계(쇠)라, 벌이기보다 지키고 다듬는 쪽이 맞아요.',
  병: '기운이 눕는 단계(병)예요. 몸과 일정에 여유를 두세요.',
  사: '기운이 멎는 단계(사)라, 새 결과보다 묵은 정리에 어울리는 해입니다.',
  묘: '기운을 갈무리하는 단계(묘)예요. 드러내기보다 모아 두는 해로 쓰면 아깝지 않아요.',
  절: '끊겼다 이어지는 단계(절)라, 끝과 시작이 한 해에 같이 옵니다.',
  태: '새로 배는 단계(태)예요. 올해 품은 것이 내년에 모양을 갖춥니다.',
  양: '길러지는 단계(양)라, 당장보다 내년을 보고 쌓는 해예요.',
};

const ROLE_TEXT = {
  feed: (y) => `${y} 하늘 기운이 위에서 받쳐 주는 해라, 도와주는 손이 한 번은 나타나요.`,
  same: (y) => `${y} 하늘 기운이 나와 같은 결이라 힘은 붙는데, 같은 걸 노리는 사람도 늘어요.`,
  drain: (y) => `${y} 하늘 기운에 내가 내주는 자리라, 쓰임이 많아 바쁩니다. 바쁜 만큼 이름이 남아요.`,
  press: (y) => `${y} 하늘 기운이 나를 누르는 자리라, 윗사람·규정·기한 쪽에서 압박이 옵니다.`,
  lead: (y) => `${y} 하늘 기운을 내가 다루는 자리라, 끌려가기보다 쥐고 가는 해예요.`,
};

const SAMJAE_LINE = {
  들삼재: '삼재가 들어오는 첫해예요. 새로 벌이기보다 가진 것을 단단히 묶는 해로 쓰세요.',
  눌삼재: '삼재가 머무는 가운데 해예요. 크게 늘리지만 않으면 걱정할 건 없습니다.',
  날삼재: '삼재가 나가는 마지막 해예요. 상반기에 묵은 것을 털면 하반기부터 풀립니다.',
};

/** 달마다 그 띠에게 어떤지 — 좋은 달·조심할 달 뽑기 */
function monthFlow(zodiac, year) {
  const zEl = mainEl(zodiac);
  return Array.from({ length: 12 }, (_, k) => {
    const m = k + 1;
    const mp = monthPillar(year, m);
    const rel = relationOf(zodiac, mp.branch);
    const v = REL_W[rel] * 0.55 + ROLE_W[stemRole(STEM_EL[mp.stem], zEl)] * 0.5;
    return { m, v: Math.round(v * 10) / 10, rel };
  });
}

/**
 * 띠 하나의 그해 운세.
 * @param {number} zodiac 띠 지지 (0=쥐 … 11=돼지)
 * @param {number} year 양력 연도 (입춘 기준 간지)
 */
export function zodiacYear(zodiac, year) {
  const yp = yearPillar(year);
  const yearName = `${STEMS_KO[yp.stem]}${BRANCHES_KO[yp.branch]}년`;
  const animal = ANIMALS[zodiac];
  const zEl = mainEl(zodiac);
  const rel = relationOf(zodiac, yp.branch);
  const role = stemRole(STEM_EL[yp.stem], zEl);
  const sj = samjae(zodiac, yp.branch);
  // 그 띠의 본기가 올해 자리에서 어느 단계인지 (12운성)
  const stage = twelveStage(HIDDEN_STEMS[zodiac].at(-1), yp.branch);

  const g = REL_GRADE[rel];
  const raw = ROLE_W[role] + STAGE_W[stage] * 0.6 + (sj ? SAMJAE_W[sj] : 0);
  const score = Math.round(Math.min(96, Math.max(30, g.base + raw)));

  const months = monthFlow(zodiac, year);
  const sorted = [...months].sort((a, b) => b.v - a.v);
  const best = sorted.slice(0, 2).map((x) => x.m).sort((a, b) => a - b);
  const worst = [sorted[sorted.length - 1].m];

  // 나를 받쳐 주는 오행 (인성)
  const helpEl = mod(zEl - 1, 5);
  const t = REL_TEXT[rel];
  const headline = typeof t.head === 'string' ? t.head : t.head[role];

  return {
    zodiac, animal, year, yearName,
    yearAnimal: ANIMALS[yp.branch],
    branch: BRANCHES_KO[zodiac],
    element: ELEMENTS_KO[zEl],
    score, grade: g.label, tone: g.tone,
    relation: rel, role, stage, samjae: sj,
    headline,
    flow: t.flow(animal, yearName),
    roleLine: ROLE_TEXT[role](yearName),
    samjaeLine: sj ? SAMJAE_LINE[sj] : null,
    stageLine: STAGE_TEXT[stage],
    good: typeof t.good === 'string' ? t.good : t.good[role],
    careful: typeof t.careful === 'string' ? t.careful : t.careful[role],
    best, worst,
    lucky: {
      element: ELEMENTS_KO[helpEl],
      color: EL_COLOR[helpEl],
      direction: EL_DIR[helpEl],
      numbers: EL_NUM[helpEl],
    },
    // 한 줄 요약 (공유·목록용)
    oneLine: `${yearName}, ${eun(`${animal}띠`)} ${headline}`,
  };
}

/** 열두 띠 전부 — 점수 높은 차례 */
export function zodiacYearAll(year) {
  return Array.from({ length: 12 }, (_, z) => zodiacYear(z, year))
    .sort((a, b) => b.score - a.score || a.zodiac - b.zodiac);
}

/** 생년으로 띠 구하기 — 입춘 전은 전해 띠 */
export function zodiacOf(profileOrYear, natalBranch = null) {
  if (natalBranch !== null) return natalBranch;
  return mod(profileOrYear - 4, 12);
}

// ── 이벤트 기간 ───────────────────────────────────────────────
// 신년운세는 설 무렵에만 보는 거라, 12월 1일에 열고
// 정월대보름(음력 1월 15일)이 지나면 저절로 닫혀요.
/** 그 해(신년) 이벤트가 열려 있는 기간 */
export function eventWindow(year) {
  const from = new Date(year - 1, 11, 1);
  const d = tableLunarToSolar(year, 1, 15, false);
  // 음력표 밖이면 설 무렵 어림(2월 20일)으로
  const to = d ? new Date(d.year, d.month - 1, d.day + 1) : new Date(year, 1, 21);
  return { from, to };
}

/** 지금 열어 둘 신년 — 없으면 null */
export function openEventYear(today = new Date()) {
  for (const y of [today.getFullYear(), today.getFullYear() + 1]) {
    const w = eventWindow(y);
    if (today >= w.from && today < w.to) return y;
  }
  return null;
}

/** 설날까지 며칠 (지났으면 null) */
export function daysToSeollal(year, today = new Date()) {
  const d = tableLunarToSolar(year, 1, 1, false);
  if (!d) return null;
  const target = Date.UTC(d.year, d.month - 1, d.day);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const diff = Math.round((target - now) / 86400000);
  return diff >= 0 ? diff : null;
}

/** 공유용 글 */
export function shareText(r, url) {
  const parts = [
    `🧧 ${r.year} ${r.yearName} 열두 띠 운세`,
    '',
    `${r.animal}띠 — ${r.headline} (${r.grade})`,
    r.flow,
    '',
    `✔ ${r.good}`,
    `✖ ${r.careful}`,
    '',
    `좋은 달 ${r.best.join('월·')}월 · 조심할 달 ${r.worst[0]}월`,
    `행운의 빛깔 ${r.lucky.color} · ${r.lucky.direction}`,
  ];
  if (url) parts.push('', `내 띠 운세 보기 👉 ${url}`);
  return parts.join('\n');
}
