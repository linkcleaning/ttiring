// ─────────────────────────────────────────────────────────────
//  한국 음력표 (1900~2069)
//
//  왜 표를 들고 다니냐면:
//  브라우저가 주는 음력에는 한국 음력(dangi)과 중국 음력(chinese)이 있는데,
//  두 음력은 1950~2050년 사이 3.69퍼센트의 날이 서로 다릅니다.
//  초하루는 합삭(달이 해와 같은 쪽에 서는 순간)이 든 날인데,
//  한국은 한국 시각으로, 중국은 중국 시각으로 따지기 때문이에요.
//  (예: 2028년 설날 — 한국 1월 27일, 중국 1월 26일)
//
//  브라우저가 한국 음력을 모르면 조용히 중국 음력으로 넘어가서
//  손 없는 날이 틀리게 나올 수 있었어요. 그래서 표를 직접 들고 다닙니다.
//  표는 한국천문연구원 음양력과 대조해 확인했습니다.
//
//  한 해 = 16진수 7자리
//    앞 2자리 : 설날이 그해 양력 몇 번째 날인지 (1월 1일 = 1)
//    가운데 1자리 : 윤달 번호 (0이면 윤달 없음)
//    뒤 4자리 : 달마다 30일이면 1, 29일이면 0 (13비트, 첫 달이 맨 아래 비트)
// ─────────────────────────────────────────────────────────────

export const LUNAR_FROM = 1900;
export const LUNAR_TO = 2069;

const T = '1f816d232007522700ea51d5164a2f0064b2300a9b19415562c0056a2100b59162175229007521e61b253100b252500a4b1a5129b2d00aad230056a1720b692a00ba92071b52'
  +   '3300d922700d251c51a4d2f0095624002b518415ad2c006d42100da91721d922900e921e60d2630005272500a571a512b62d00ada23006d41830ea92a007491f716933200a93'
  +   '270052b1b60a5b2e0096d2400b6a1a41b542c00ba42100b491621a932900a951d7152b300052d2500aad1b5156a2d00db22300da41831d492b00d4a1f81a953200a962700556'
  +   '1c60ab52e00ad524006d21940ea52c00ea52100e4a1630c962800a9b1e71556300056a2500b591b517522e007522200725174164b2a00a4b1f812ab31002ad260056b1c60b69'
  +   '2f00da92400d921941b252c00d2521a1a4d3300a5628002b61d615ad31006d42500da91b51d922e00e922300d261730a562900a571f812b63200b5a27006d41c50ec92f00749'
  +   '240069318415272b0052b2000a5b162155a280036a1d71b553100ba42600b491a51a932d00a95220052d1730a5d2900aad1f915aa32005d22700da51c51d492f00d4a2400a95'
  +   '194152d2b005562000ab516215aa29006d21d60ea53000ea52600e4a1b50c962c00c9b220055a1730ad52a00b691fb175232007522700b251c6164b2e00a4b23004ab185055b'
  +   '2b0056d2000b691621b522900d921e71d253000d252500a4d1a514ad2d002b621005b51730da92a00dc92081d923200e922700d261c60a562e00a5723004d618406b52b006d5'
  +   '2100ec91630e9228006931d7152b300052b2400a5b1a5155a2d0056a2200b551741749';

const DAY = 86400000;
const dayNum = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAY);

const cache = new Map();
/** 그해 음력 정보 { nyDay(설날 일련번호), leap(윤달 번호), lens(달 길이 배열) } */
function yearInfo(ly) {
  if (ly < LUNAR_FROM || ly > LUNAR_TO) return null;
  if (cache.has(ly)) return cache.get(ly);
  const s = T.slice((ly - LUNAR_FROM) * 7, (ly - LUNAR_FROM) * 7 + 7);
  const nyDoy = parseInt(s.slice(0, 2), 16);
  const leap = parseInt(s[2], 16);
  const bits = parseInt(s.slice(3), 16);
  const count = leap ? 13 : 12;
  const lens = [];
  for (let i = 0; i < count; i += 1) lens.push(bits & (1 << i) ? 30 : 29);
  const info = { nyDay: dayNum(ly, 1, 1) + nyDoy - 1, leap, lens };
  cache.set(ly, info);
  return info;
}

/** 그해 달 차례 → [달 번호, 윤달인가] */
function monthAt(info, i) {
  if (!info.leap) return [i + 1, false];
  if (i < info.leap) return [i + 1, false];
  if (i === info.leap) return [info.leap, true];
  return [i, false];
}

/** [달 번호, 윤달인가] → 그해 달 차례. 없으면 -1 */
function indexOfMonth(info, m, leap) {
  if (m < 1 || m > 12) return -1;
  if (!info.leap) return leap ? -1 : m - 1;
  if (leap) return m === info.leap ? info.leap : -1;
  return m <= info.leap ? m - 1 : m;
}

/** 양력 → 음력. 표 밖이면 null */
export function tableSolarToLunar(y, m, d) {
  const t = dayNum(y, m, d);
  let ly = y;
  let info = yearInfo(ly);
  if (!info) return null;
  if (t < info.nyDay) { ly = y - 1; info = yearInfo(ly); if (!info) return null; }
  let off = t - info.nyDay;
  for (let i = 0; i < info.lens.length; i += 1) {
    if (off < info.lens[i]) {
      const [month, leap] = monthAt(info, i);
      return { year: ly, month, day: off + 1, leap };
    }
    off -= info.lens[i];
  }
  return null; // 표 끝을 넘어감
}

/** 음력 → 양력. 없는 날짜거나 표 밖이면 null */
export function tableLunarToSolar(ly, lm, ld, leap = false) {
  const info = yearInfo(ly);
  if (!info) return null;
  const i = indexOfMonth(info, lm, leap);
  if (i < 0 || i >= info.lens.length) return null;
  if (!(ld >= 1 && ld <= info.lens[i])) return null;
  let t = info.nyDay;
  for (let k = 0; k < i; k += 1) t += info.lens[k];
  t += ld - 1;
  const dt = new Date(t * DAY);
  return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() + 1, day: dt.getUTCDate() };
}

/** 그해에 윤달이 몇 월인지 (없으면 0) */
export function leapMonthOf(ly) {
  return yearInfo(ly)?.leap ?? 0;
}
