import { useMemo, useState } from 'react';
import { ChevronDown, Share2 } from 'lucide-react';
import { natalChart } from '../lib/saju.js';
import {
  daysToSeollal, openEventYear, shareText, zodiacYearAll,
} from '../lib/ttibyeol.js';
import { isCapacitor, nativeShareText, shareUrl } from '../lib/nativeBridge.js';
import ZodiacAvatar, { moodOf } from './ZodiacAvatar.jsx';
import { Card, Sheet } from './ui.jsx';

const TONE = {
  top: { fg: '#B23A48', bg: '#FDE8E6', chip: '#FFF3F2' },
  good: { fg: '#2563EB', bg: '#E7EFFE', chip: '#F3F7FF' },
  mid: { fg: '#6B6B75', bg: '#EFEFF2', chip: '#F7F7F9' },
  move: { fg: '#7C4DBF', bg: '#F0E9FB', chip: '#F8F4FF' },
  care: { fg: '#B7791F', bg: '#FDF1DE', chip: '#FFF9EF' },
};

/** 띠 한 줄 — 눌러서 펼치기 */
function Row({ r, mine, open, onToggle }) {
  const t = TONE[r.tone];
  return (
    <div className={`overflow-hidden rounded-2xl border ${mine ? 'border-ink' : 'border-line'}`}>
      <button type="button" onClick={onToggle} className="flex w-full items-center gap-3 p-3 text-left">
        <ZodiacAvatar branch={r.zodiac} size={40} mood={moodOf(r.score)} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[15px] font-bold">
            {r.animal}띠
            {mine && <span className="rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">내 띠</span>}
          </p>
          <p className="truncate text-[13px] text-sub">{r.headline}</p>
        </div>
        <span className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: t.bg, color: t.fg }}>
          {r.grade}
        </span>
        <ChevronDown size={16} className={`shrink-0 text-faint transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-line px-3 pb-3 pt-2.5 text-[13.5px] leading-[1.75] text-sub">
          <p>{r.flow}</p>
          <p className="mt-1.5">{r.roleLine}</p>
          <p className="mt-1.5">{r.stageLine}</p>
          {r.samjaeLine && <p className="mt-1.5 text-[#B7791F]">{r.samjaeLine}</p>}
          <p className="mt-2"><b className="text-ink">이렇게</b> {r.good}</p>
          <p className="mt-1"><b className="text-ink">이것만</b> {r.careful}</p>
          <p className="mt-2 text-[12.5px] text-faint">
            힘 붙는 달 {r.best.join('월·')}월 · 숨 고를 달 {r.worst[0]}월 · 행운의 빛깔 {r.lucky.color}({r.lucky.direction})
          </p>
        </div>
      )}
    </div>
  );
}

/**
 * 열두 띠 운세 — 설 무렵에만 잠깐 열리는 코너.
 * 기간이 아니면 아무것도 그리지 않아요.
 */
export default function TtiCard({ profile, delay = 0 }) {
  const year = openEventYear();
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState(null);
  const [copied, setCopied] = useState(false);

  const data = useMemo(() => {
    if (!year) return null;
    try {
      const all = zodiacYearAll(year);
      const myBranch = natalChart(profile).pillars.year.branch;
      return { all, mine: all.find((x) => x.zodiac === myBranch) || null };
    } catch { return null; }
  }, [year, profile]);

  if (!year || !data?.mine) return null;
  const { all, mine } = data;
  const t = TONE[mine.tone];
  const dday = daysToSeollal(year);
  const top3 = all.slice(0, 3);

  const onShare = async () => {
    const text = shareText(mine, shareUrl());
    try {
      if (isCapacitor()) { await nativeShareText(text); return; }
      if (navigator.share) { await navigator.share({ title: '사주뽑기', text }); return; }
      await navigator.clipboard.writeText(text);
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* 사용자가 닫음 */ }
  };

  return (
    <>
      <Card title={`${year} 열두 띠 운세`} delay={delay}
        right={(
          <span className="rounded-full bg-[#FDE8E6] px-2.5 py-1 text-[11.5px] font-bold text-[#B23A48]">
            {dday === null ? '설 연휴 한정' : dday === 0 ? '오늘이 설날' : `설날까지 ${dday}일`}
          </span>
        )}>
        <button type="button" onClick={() => { setPick(mine.zodiac); setOpen(true); }}
          className="flex w-full items-center gap-4 text-left">
          <ZodiacAvatar branch={mine.zodiac} size={62} mood={moodOf(mine.score)} />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-sub">{mine.yearName} · {mine.animal}띠</p>
            <p className="mt-0.5 text-[17px] font-bold leading-snug">{mine.headline}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className="rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: t.bg, color: t.fg }}>
                {mine.grade}
              </span>
              {mine.samjae && (
                <span className="rounded-full bg-[#FDF1DE] px-2.5 py-1 text-[12px] font-semibold text-[#B7791F]">{mine.samjae}</span>
              )}
            </div>
          </div>
        </button>
        <p className="mt-3 line-clamp-2 text-[13.5px] leading-[1.7] text-sub">{mine.flow}</p>
        <button type="button" onClick={() => { setPick(mine.zodiac); setOpen(true); }}
          className="mt-3 w-full rounded-2xl bg-bg py-3 text-[14.5px] font-semibold">
          열두 띠 모두 보기
        </button>
      </Card>

      <Sheet open={open} onClose={() => setOpen(false)} label={`${year} 열두 띠 운세`}>
        <h2 className="text-[20px] font-bold">{year} 열두 띠 운세</h2>
        <p className="mt-1 text-[13.5px] text-sub">
          {mine.yearName} · {mine.yearAnimal}의 해 — 설 지나 정월대보름까지만 열어 두는 코너예요.
        </p>

        <div className="mt-4 rounded-2xl p-4" style={{ background: t.chip }}>
          <div className="flex items-center gap-3">
            <ZodiacAvatar branch={mine.zodiac} size={54} mood={moodOf(mine.score)} />
            <div className="min-w-0">
              <p className="text-[12.5px] text-sub">내 띠 · {mine.animal}띠</p>
              <p className="text-[18px] font-bold leading-snug">{mine.headline}</p>
            </div>
            <div className="ml-auto shrink-0 text-right">
              <p className="text-[26px] font-extrabold leading-none tabular-nums" style={{ color: t.fg }}>{mine.score}</p>
              <p className="mt-1 text-[12px] font-bold" style={{ color: t.fg }}>{mine.grade}</p>
            </div>
          </div>
          <p className="mt-3 text-[14px] leading-[1.75]">{mine.flow}</p>
          <p className="mt-1.5 text-[14px] leading-[1.75] text-sub">{mine.roleLine}</p>
          <p className="mt-1.5 text-[14px] leading-[1.75] text-sub">{mine.stageLine}</p>
          {mine.samjaeLine && <p className="mt-1.5 text-[14px] leading-[1.75] text-[#B7791F]">{mine.samjaeLine}</p>}
          <div className="mt-3 space-y-1 text-[14px] leading-[1.75]">
            <p><b>이렇게</b> {mine.good}</p>
            <p><b>이것만</b> {mine.careful}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 text-[12px]">
            <span className="rounded-full bg-card px-2.5 py-1 font-semibold">힘 붙는 달 {mine.best.join('월·')}월</span>
            <span className="rounded-full bg-card px-2.5 py-1 font-semibold">숨 고를 달 {mine.worst[0]}월</span>
            <span className="rounded-full bg-card px-2.5 py-1 font-semibold">{mine.lucky.color} · {mine.lucky.direction}</span>
            <span className="rounded-full bg-card px-2.5 py-1 font-semibold">{mine.lucky.numbers.join('·')}</span>
          </div>
          <button type="button" onClick={onShare}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-ink py-3.5 text-[15px] font-bold text-white">
            <Share2 size={17} /> {copied ? '복사했어요' : '내 띠 운세 보내기'}
          </button>
        </div>

        <h3 className="mt-5 text-[15px] font-bold">올해 기운이 좋은 띠</h3>
        <div className="mt-2 flex gap-2">
          {top3.map((r, idx) => (
            <div key={r.zodiac} className="flex-1 rounded-2xl border border-line p-2.5 text-center">
              <p className="text-[11.5px] font-bold text-faint">{idx + 1}위</p>
              <ZodiacAvatar branch={r.zodiac} size={40} mood={moodOf(r.score)} className="mx-auto my-1" />
              <p className="text-[13px] font-bold">{r.animal}띠</p>
            </div>
          ))}
        </div>

        <h3 className="mt-5 text-[15px] font-bold">열두 띠 한눈에</h3>
        <div className="mt-2 space-y-2">
          {all.map((r) => (
            <Row key={r.zodiac} r={r} mine={r.zodiac === mine.zodiac}
              open={pick === r.zodiac} onToggle={() => setPick(pick === r.zodiac ? null : r.zodiac)} />
          ))}
        </div>

        <p className="mt-4 rounded-2xl bg-bg px-4 py-3 text-[12.5px] leading-[1.7] text-faint">
          띠 하나로만 본 가벼운 운세예요. 같은 띠라도 태어난 달·날·시가 다르면 사주가 다릅니다.
          생년월일로 제대로 본 건 홈 화면의 <b className="text-sub">{year} 신년운세</b>를 봐 주세요.
        </p>
      </Sheet>
    </>
  );
}
