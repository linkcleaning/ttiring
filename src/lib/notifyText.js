// ─────────────────────────────────────────────────────────────
//  아침 알림 문구
//
//  규칙 하나: 점수를 미리 말하지 않습니다.
//  이 앱은 '뽑는 재미'로 보는 앱인데 알림이 "오늘 72점"이라고
//  먼저 말해 버리면 뽑을 이유도, 들어와서 읽을 이유도 없어져요.
//
//  대신 그날 진짜로 있는 일(귀인이 드는 날·손 없는 날·설 연휴)을
//  미끼로 걸어요. 지어낸 말이 아니라 앱이 계산한 그대로라,
//  열어 보면 알림이 말한 게 그 자리에 있습니다.
// ─────────────────────────────────────────────────────────────
import { ANIMALS, BRANCHES_KO, STEMS_KO, dayGanzhi, natalChart } from './saju.js';
import { gwiinOfDay } from './sinsal.js';
import { isSonEobtNeun } from './taegil.js';
import { daysToSeollal, openEventYear } from './ttibyeol.js';

/** 특별할 것 없는 날에 돌려 쓰는 문구 — 날마다 다른 게 걸리게 */
const PLAIN = [
  (gz) => ({ title: '오늘의 운세가 도착했어요', body: `오늘은 ${gz}일이에요. 내 사주와 어떻게 만나는지 뽑아 볼까요?` }),
  (gz, an) => ({ title: '오늘의 운세가 도착했어요', body: `${an}의 날이에요. 오늘 내 운은 어떨지 뽑아 보세요.` }),
  (gz) => ({ title: '오늘 뽑기가 기다리고 있어요', body: `일진은 ${gz}. 내 점수는 뽑아 봐야 알아요.` }),
  () => ({ title: '오늘의 운세가 도착했어요', body: '오늘 뽑기를 아직 안 돌리셨어요. 한 번 돌려 볼까요?' }),
  (gz, an) => ({ title: '오늘의 운세가 도착했어요', body: `${gz}일 — ${an}이 가져온 오늘 운을 확인해 보세요.` }),
];

// 귀인도 손 없는 날도 이틀 연달아 드는 일이 흔해요.
// 같은 문구가 이틀 내리 뜨면 바로 식상해지니 번갈아 씁니다.
// (일진 간지는 날마다 1씩 올라가서, 이웃한 날끼리는 늘 다른 게 걸려요)
const CHEONEUL_BODY = [
  '혼자 애쓰던 일에 사람이 붙는 자리예요. 어떤 자리인지 보러 올래요?',
  '먼저 연락하기 좋은 날이에요. 오늘 누구에게 말을 걸면 좋을지 보고 가세요.',
  '옛 책이 가장 좋은 별로 꼽은 자리가 오늘 들어요. 어디에 쓸지 정해 볼까요?',
];
const MUNCHANG_BODY = [
  '계약서·제안서처럼 글자로 남는 일을 당기기 좋은 날이에요.',
  '머리가 맑고 말이 정리되어 나오는 자리예요. 미뤄 둔 서류 있으세요?',
];
const SON_BODY = [
  '이사·수리처럼 미뤄 둔 일, 오늘 해도 되는지 보고 가세요.',
  '귀신도 쉬어 간다는 날이에요. 오늘 내 운까지 맞는지 볼까요?',
];
const SEOL_BODY = [
  '올해 내 띠 운세가 열려 있어요. 열두 띠 가운데 내 자리를 보고 가세요.',
  '정초에만 여는 열두 띠 운세, 아직 안 보셨죠? 가족 띠도 같이 볼 수 있어요.',
];

/** 그 하루치 알림 한 줄 */
export function notifyLineFor(me, date) {
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const gi = dayGanzhi(y, m, d);
  const gz = `${STEMS_KO[gi % 10]}${BRANCHES_KO[gi % 12]}`;
  const animal = ANIMALS[gi % 12];

  // 1) 귀인이 드는 날 — 가장 센 미끼예요
  try {
    const dayStem = natalChart(me).pillars.day.stem;
    const g = gwiinOfDay(dayStem, date);
    const cheoneul = g.list.find((x) => x.key === '천을');
    const munchang = g.list.find((x) => x.key === '문창');
    if (cheoneul) {
      return { title: '🌟 오늘 귀인이 드는 날이에요', body: CHEONEUL_BODY[gi % CHEONEUL_BODY.length] };
    }
    if (munchang) {
      return { title: '📄 오늘 문서가 풀리는 날이에요', body: MUNCHANG_BODY[gi % MUNCHANG_BODY.length] };
    }
  } catch { /* 사주를 못 읽으면 아래로 */ }

  // 2) 설 무렵이면 띠 운세 쪽으로
  try {
    const evYear = openEventYear(date);
    if (evYear) {
      const dd = daysToSeollal(evYear, date);
      if (dd !== null && dd <= 10) {
        return {
          title: dd === 0 ? '🧧 오늘이 설날이에요' : `🧧 설날까지 ${dd}일`,
          body: SEOL_BODY[gi % SEOL_BODY.length],
        };
      }
    }
  } catch { /* 지나감 */ }

  // 3) 손 없는 날
  try {
    if (isSonEobtNeun(y, m, d)) {
      return { title: '오늘은 손 없는 날이에요', body: SON_BODY[gi % SON_BODY.length] };
    }
  } catch { /* 지나감 */ }

  // 4) 그 밖의 날 — 날짜로 돌려 가며
  const pick = PLAIN[(gi + d) % PLAIN.length];
  return pick(gz, animal);
}

/** 여러 날치를 한꺼번에 (앱이 2주치를 미리 예약해 둘 때 씁니다) */
export function notifyLines(me, days) {
  if (!me) {
    return days.map(() => ({
      title: '오늘의 운세가 도착했어요',
      body: '오늘 뽑기가 기다리고 있어요. 한 번 돌려 볼까요?',
    }));
  }
  return days.map((d) => {
    try { return notifyLineFor(me, d); } catch {
      return { title: '오늘의 운세가 도착했어요', body: '오늘 뽑기가 기다리고 있어요. 한 번 돌려 볼까요?' };
    }
  });
}
