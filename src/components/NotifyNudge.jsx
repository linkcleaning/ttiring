import { useState } from 'react';
import { Bell, X } from 'lucide-react';
import { enableNotify, loadNotify, notifyBlockedReason, registerPeriodicSync, saveNotify, syncConfigToSW } from '../lib/notify.js';
import { inNativeApp } from '../lib/nativeBridge.js';

// 첫 운세를 본 뒤 한 번만 "내일 아침에도 알려 드릴까요?" 묻는 카드.
// 알림이 이미 켜져 있거나, '괜찮아요'를 눌렀으면 다시 나오지 않아요.
const SEEN = 'ttiring.nudge.notify';
const seen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return true; } };
const markSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* 저장 불가 */ } };

export default function NotifyNudge({ toast }) {
  const [show, setShow] = useState(() => !seen() && !loadNotify().on);
  const [busy, setBusy] = useState(false);
  const [tip, setTip] = useState('');
  if (!show) return null;

  const close = () => { markSeen(); setShow(false); };
  const turnOn = async () => {
    if (busy) return;
    if (!inNativeApp() && notifyBlockedReason() === 'ios-not-installed') {
      setTip('아이폰은 공유 버튼 → "홈 화면에 추가"로 사주뽑기를 설치한 뒤에 알림을 받을 수 있어요.');
      return;
    }
    setBusy(true);
    const cfg = { ...loadNotify(), hour: 8, minute: 0 };
    const r = await enableNotify(cfg);
    setBusy(false);
    if (r === 'denied' || r === 'unsupported') {
      setTip('알림이 꺼져 있어요. 휴대폰 설정에서 사주뽑기 알림을 허용하면 받을 수 있어요.');
      return;
    }
    saveNotify({ ...cfg, on: true });
    syncConfigToSW();
    registerPeriodicSync();
    toast?.('내일 아침 8시에 띠링! 알려 드릴게요. 시각은 설정에서 바꿀 수 있어요');
    close();
  };

  return (
    <section className="reveal relative rounded-[22px] bg-[#FFF6DC] p-5">
      <button type="button" onClick={close} aria-label="닫기" className="absolute right-3 top-3 p-1 text-faint"><X size={18} /></button>
      <div className="flex items-center gap-3 pr-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#B5432F] text-[#FBE9B7]"><Bell size={20} /></span>
        <div className="min-w-0">
          <p className="text-[16px] font-bold">내일 아침에도 띠링! 알려 드릴까요?</p>
          <p className="mt-0.5 text-[13px] text-sub">매일 아침 8시, 내 띠 운세가 도착하면 알림으로 알려 드려요.</p>
        </div>
      </div>
      {tip && <p className="mt-3 text-[13px] leading-[1.6] text-[#8a4b12]">{tip}</p>}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={turnOn} className="flex-1 rounded-2xl bg-ink py-3 text-[15px] font-bold text-white">{busy ? '켜는 중…' : '알림 받기'}</button>
        <button type="button" onClick={close} className="rounded-2xl border border-line bg-card px-5 py-3 text-[15px] text-sub">괜찮아요</button>
      </div>
    </section>
  );
}
