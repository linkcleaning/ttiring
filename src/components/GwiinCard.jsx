import { useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { gwiinOfDay, myGwiinBranches, nextGwiin } from '../lib/sinsal.js';
import { Card, Term } from './ui.jsx';

const WD = ['일', '월', '화', '수', '목', '금', '토'];

export default function GwiinCard({ dayStem, date, delay = 0 }) {
  const info = useMemo(() => {
    if (typeof dayStem !== 'number') return null;
    try {
      const g = gwiinOfDay(dayStem, date);
      const mine = myGwiinBranches(dayStem);
      const next = g.list.length ? null : nextGwiin(dayStem, '천을', date);
      return { ...g, mine, next };
    } catch { return null; }
  }, [dayStem, date]);

  if (!info) return null;

  // 안 뜬 날 — 한 줄만. 매일 떠 있으면 떴을 때의 값이 사라집니다.
  if (info.list.length === 0) {
    if (!info.next) return null;
    const d = info.next.date;
    return (
      <div className="px-1 text-[13px] leading-[1.7] text-faint" style={{ animationDelay: `${delay}ms` }}>
        오늘은 귀인이 들지 않는 날이에요. 다음 귀인날은{' '}
        <b className="text-sub">{d.getMonth() + 1}월 {d.getDate()}일({WD[d.getDay()]})</b>
        {' '}— {info.next.inDays}일 뒤입니다.
      </div>
    );
  }

  const both = info.list.length > 1;

  return (
    <Card
      title={both ? '오늘, 귀인과 문서가 함께 들어요' : `오늘, ${info.list[0].short}`}
      right={<span className="text-[12px] text-sub">{info.gz}일</span>}
      delay={delay}
    >
      <div className="rounded-2xl bg-[#FDF6E3] px-4 py-4">
        <div className="flex items-center gap-2">
          <Sparkles size={17} className="text-[#B7791F]" aria-hidden="true" />
          <p className="text-[14.5px] font-bold text-[#8C5A10]">
            {info.list.map((x) => x.icon + ' ' + x.name).join('  ·  ')}
          </p>
        </div>
        <p className="mt-2.5 text-[15px] leading-[1.8] text-[#3a3a42]">
          오늘 일진의 지지가 <b>{info.branchKo}</b>인데, 이게 바로 내{' '}
          {info.list.map((x, n) => (
            <span key={x.key}>
              {n > 0 && ' · '}
              <Term name={x.key === '천을' ? '천을귀인' : '문창귀인'}>{x.hanja}</Term>
            </span>
          ))}{' '}
          자리예요.
        </p>
      </div>

      <div className="mt-3.5 space-y-3">
        {info.list.map((x) => (
          <div key={x.key} className="rounded-2xl bg-bg px-4 py-3">
            <p className="text-[13.5px] font-bold">{x.icon} {x.short}</p>
            <p className="mt-1 text-[14px] leading-[1.75] text-sub">{x.desc}</p>
            <p className="mt-1.5 text-[14px] leading-[1.75] text-[#3a3a42]">{x.use}</p>
          </div>
        ))}
      </div>

      <p className="mt-3.5 text-[12px] leading-relaxed text-faint">
        내 일간 기준 귀인 자리 — 천을 {info.mine.천을.join('·')}, 문창 {info.mine.문창}.
        오늘 일진이 그 글자와 맞아떨어진 날이라는 뜻이지, 좋은 일이 일어난다고 정해 둔 건 아니에요.
      </p>
    </Card>
  );
}
