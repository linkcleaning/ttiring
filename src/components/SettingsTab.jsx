import { useEffect, useRef, useState } from 'react';
import { PUBLIC_URL, inNativeApp, isCapacitor, onNativeMessage } from '../lib/nativeBridge.js';

/** 바깥 주소 열기 (앱 안에서는 인앱 브라우저로) */
const openLink = async (url) => {
  if (isCapacitor()) {
    try { const { Browser } = await import('@capacitor/browser'); await Browser.open({ url }); return; } catch { /* 아래로 */ }
  }
  window.open(url, '_blank', 'noopener');
};
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { ANIMALS, HOURS, natalChart } from '../lib/saju.js';
import { STEM_COLOR } from '../lib/fortune.js';
import { GLOSSARY } from '../lib/glossary.js';
import { birthLabel, personLabel, personYear } from '../lib/people.js';
import ZodiacAvatar from './ZodiacAvatar.jsx';
import { FunNotice, Sheet } from './ui.jsx';
import { clearAllFaces, countFaces } from '../lib/faceStore.js';
import { disableNotify, enableNotify, isIOS, isStandalone, loadNotify, notifyBlockedReason, notifyPermission, registerPeriodicSync, saveNotify, showNotification, syncConfigToSW } from '../lib/notify.js';
import { applyBackup, backupWhen, exportBackup, readBackupFile } from '../lib/backup.js';

const pad = (n) => String(n).padStart(2, '0');
const GROUPS = [
  ['기본', ['본원', '천간', '지지', '지장간', '공망', '대운', '오행', '진태양시', '균시차', '야자시']],
  ['균형', ['신강', '신약', '용신', '희신', '기신', '조후', '천간합']],
  ['십성', ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인']],
  ['12운성', ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양']],
  ['12신살', ['겁살', '재살', '천살', '지살', '연살', '월살', '망신', '장성', '반안', '역마', '육해', '화개']],
];

function Row({ label, value, onClick, danger }) {
  return (
    <button type="button" onClick={onClick}
      className="flex w-full items-center justify-between border-b border-line px-5 py-[17px] text-left last:border-b-0">
      <span className={`text-[16px] ${danger ? 'text-[#E0455A]' : ''}`}>{label}</span>
      <span className="flex items-center gap-1 text-[15px] text-sub">{value}<ChevronRight size={18} className="text-faint" /></span>
    </button>
  );
}
function Toggle({ label, on, onChange }) {
  return (
    <label className="flex w-full cursor-pointer items-center justify-between border-b border-line px-5 py-[15px] last:border-b-0">
      <span className="text-[16px]">{label}</span>
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className={`relative h-[30px] w-[50px] rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ink ${on ? 'bg-ink' : 'bg-line'}`}>
        <span className={`absolute top-[3px] h-6 w-6 rounded-full bg-white shadow transition-[left] ${on ? 'left-[23px]' : 'left-[3px]'}`} />
      </span>
    </label>
  );
}
const Group = ({ title, children }) => (
  <section>
    {title && <p className="mb-2 mt-5 px-1 text-[13px] text-sub">{title}</p>}
    <div className="overflow-hidden rounded-[20px] bg-card">{children}</div>
  </section>
);

export default function SettingsTab({ profile, settings, setSettings, onEdit, onReset, openTerm, onUpdateProfile,
  people = [], activeId, onSelectPerson, onAddPerson, onDeletePerson, onClearedFaces }) {
  const [faceCount, setFaceCount] = useState(() => countFaces());
  const [sheet, setSheet] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [notify, setNotify] = useState(loadNotify);
  const [perm, setPerm] = useState(notifyPermission);
  // 백업·복원
  const fileRef = useRef(null);
  const [saved, setSaved] = useState(null); // 내보내기 결과 안내
  const [found, setFound] = useState(null); // 고른 백업 파일 { pack, counts } 또는 { error }
  const [done, setDone] = useState(0); // 되살린 항목 수

  const doExport = async () => {
    try {
      const r = await exportBackup();
      setSaved(r.how);
    } catch {
      setSaved('fail');
    }
  };

  const onPickFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 같은 파일을 다시 골라도 반응하게
    if (!file) return;
    const r = await readBackupFile(file);
    setFound(r.ok ? { pack: r.pack, counts: r.counts } : { error: r.reason });
    setSheet('restore');
  };

  const doRestore = () => {
    if (!found?.pack) return;
    const n = applyBackup(found.pack);
    setDone(n);
    setSheet('restored');
  };
  // 아이폰/안드로이드 앱 안에서는 웹 알림 권한이 'granted'가 되지 않아요.
  // 껍데기 앱이 보내 주는 답으로 판단합니다.
  const native = inNativeApp();
  const [nativeOk, setNativeOk] = useState(() => native && loadNotify().on);
  const granted = native ? nativeOk : perm === 'granted';
  const [mode, setMode] = useState(null); // 'push' 서버가 보내 줌 | 'local' 앱 열 때만
  const [busy, setBusy] = useState(false);
  useEffect(() => { saveNotify(notify); syncConfigToSW(); }, [notify]);

  useEffect(() => {
    if (!native) return undefined;
    return onNativeMessage((m) => {
      if (m.type === 'notify:permission') { setNativeOk(!!m.ok); return; }
      if (m.type !== 'notify:result') return;
      if (m.off) { setNativeOk(false); return; }
      setNativeOk(!!m.ok);
      if (!m.ok) { setNotify((n) => ({ ...n, on: false })); setSheet('noNotify'); }
    });
  }, [native]);

  const toggleNotify = async (on) => {
    if (busy) return;
    if (!on) {
      setNotify({ ...notify, on: false });
      setMode(null);
      disableNotify();
      return;
    }
    if (!inNativeApp() && notifyBlockedReason() === 'ios-not-installed') { setSheet('iosInstall'); return; }
    setBusy(true);
    const r = await enableNotify({ hour: notify.hour, minute: notify.minute });
    setBusy(false);
    setPerm(notifyPermission());
    if (r === 'denied' || r === 'unsupported') { setSheet('noNotify'); return; }
    setNotify({ ...notify, on: true });
    setMode(r);
    registerPeriodicSync();
    if (r !== 'native') {
      showNotification(r === 'push'
        ? '이렇게 알려 드릴게요. 내일 아침에 만나요!'
        : '이렇게 생겼어요. 다만 지금은 앱을 열 때만 떠요.');
    }
    if (r === 'local') setSheet('localOnly');
  };

  /** 시각을 바꾸면 서버에도 다시 알려요 */
  const changeTime = async (hour, minute) => {
    setNotify({ ...notify, hour, minute });
    if (notify.on) {
      const r = await enableNotify({ hour, minute });
      setMode(r === 'denied' || r === 'unsupported' ? null : r);
    }
  };
  const me = people.find((x) => x.id === 'me') || profile;
  const y = personYear(me);
  let meHour = null;
  try { meHour = natalChart(me).hour; } catch { meHour = null; }

  return (
    <div className="pb-8 pt-1">
      <button type="button" onClick={() => onEdit(me)} className="flex w-full items-center gap-4 rounded-[20px] bg-card p-5 text-left">
        <ZodiacAvatar branch={y.branch} stem={y.stem} size={60} mood={4} title={`${ANIMALS[y.branch]}띠`} />
        <div className="min-w-0 flex-1">
          <p className="text-[18px] font-bold">{me.name || `${STEM_COLOR[y.stem]} ${ANIMALS[y.branch]}띠님`}</p>
          <p className="mt-0.5 text-[14px] text-sub">
            {me.year}.{pad(me.month)}.{pad(me.day)} ({me.calendar === 'lunar' ? '음력' : '양력'})
            {meHour !== null && meHour !== undefined ? `, ${HOURS[meHour].label}` : ', 시간 모름'}{me.city ? `, ${me.city}` : ''}
          </p>
        </div>
        <ChevronRight size={20} className="text-faint" />
      </button>

      <Group title="운세를 보는 사람">
        {people.map((p) => {
          const py = personYear(p);
          const on = p.id === activeId;
          return (
            <div key={p.id} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
              <button type="button" onClick={() => onSelectPerson(p.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <ZodiacAvatar branch={py.branch} stem={py.stem} size={40} mood={on ? 4 : 3} title={personLabel(p)} />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5">
                    <b className="truncate text-[15.5px]">{personLabel(p)}</b>
                    <span className="shrink-0 rounded-full bg-bg px-2 py-0.5 text-[11px] text-sub">{p.relation || '나'}</span>
                    {on && <span className="shrink-0 rounded-full bg-ink px-2 py-0.5 text-[11px] text-white">보는 중</span>}
                  </span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-sub">{birthLabel(p)}</span>
                </span>
              </button>
              <button type="button" onClick={() => onEdit(p)} aria-label={`${personLabel(p)} 수정`} className="rounded-lg p-2 text-sub">
                <ChevronRight size={18} />
              </button>
              {p.id !== 'me' && (
                <button type="button" onClick={() => setToDelete(p)} aria-label={`${personLabel(p)} 삭제`} className="rounded-lg p-2 text-faint">
                  <Trash2 size={17} />
                </button>
              )}
            </div>
          );
        })}
        <button type="button" onClick={onAddPerson}
          className="flex w-full items-center justify-center gap-1.5 border-t border-line py-4 text-[15px] font-semibold text-ink">
          <Plus size={17} strokeWidth={3} /> 가족·친구 추가
        </button>
      </Group>

      <Group title="내 사주">
        <Row label="내 정보 수정" onClick={() => onEdit(me)} />
        <Row label="최근 고민" value={(me.concerns || []).join(', ') || '없음'} onClick={() => onEdit(me)} />
        <Toggle label="야자시 적용 (밤 11시대 출생)" on={!!me.yajasi} onChange={(v) => onUpdateProfile({ ...me, yajasi: v })} />
      </Group>

      <Group title="알림">
        <Toggle label={busy ? '알림 켜는 중…' : '매일 아침 운세 알림'} on={notify.on && granted} onChange={toggleNotify} />
        {notify.on && granted && (
          <label className="flex w-full items-center justify-between border-b border-line px-5 py-[15px] last:border-b-0">
            <span className="text-[16px]">알림 시각</span>
            <input type="time" value={`${String(notify.hour).padStart(2, '0')}:${String(notify.minute).padStart(2, '0')}`}
              onChange={(e) => {
                const [h, m] = e.target.value.split(':').map(Number);
                changeTime(h, m);
              }}
              className="rounded-lg bg-bg px-3 py-2 text-[16px] focus:outline-none focus:ring-2 focus:ring-ink" />
          </label>
        )}
        <p className="px-5 py-3 text-[12.5px] leading-relaxed text-sub">
          {notify.on && mode === 'native'
            ? '앱을 닫아 두어도 정한 시각에 알림이 와요.'
            : notify.on && mode === 'push'
            ? '앱을 닫아 두어도 정한 시각에 알림이 와요. 최대 15분까지 늦을 수 있어요.'
            : notify.on && mode === 'local'
              ? '지금은 앱을 열었을 때만 떠요. 알림 서버가 아직 준비되지 않았어요.'
              : isIOS() && !isStandalone()
                ? '아이폰은 홈 화면에 추가한 뒤에야 알림을 받을 수 있어요. 사파리 공유 버튼 → 홈 화면에 추가.'
                : '정한 시각에 알림을 보내 드려요. 최대 15분까지 늦을 수 있어요.'}
        </p>
      </Group>

      <Group title="앱 설정">
        <Toggle label="소리 효과" on={settings.sound} onChange={(v) => setSettings({ ...settings, sound: v })} />
        <Toggle label="진동" on={settings.vibrate} onChange={(v) => setSettings({ ...settings, vibrate: v })} />
        <Toggle label="큰 글씨" on={settings.bigText} onChange={(v) => setSettings({ ...settings, bigText: v })} />
      </Group>

      <Group title="기록 지키기">
        <Row label="기록 백업하기" value="파일로 저장" onClick={() => { setSaved(null); setSheet('backup'); }} />
        <Row label="백업 불러오기" onClick={() => fileRef.current?.click()} />
      </Group>
      <p className="mt-1.5 px-2 text-[12.5px] leading-[1.6] text-faint">
        등록한 사람과 관상 기록은 이 기기 안에만 있어요. 앱을 지우거나 폰을 바꾸면 사라지니,
        가끔 백업 파일을 저장해 두면 그대로 되살릴 수 있어요.
      </p>
      <input ref={fileRef} type="file" accept="application/json,.json" onChange={onPickFile} className="hidden" />

      <Group title="지원">
        <Row label="사주 기초 용어 보기" onClick={() => setSheet('terms')} />
        <Row label="운세는 어떻게 계산하나요?" onClick={() => setSheet('how')} />
        <Row label="운세를 볼 때 기억해 주세요" onClick={() => setSheet('fun')} />
        <Row label="앱 정보" value="v1.3.0" onClick={() => setSheet('about')} />
        <Row label="개인정보처리방침" onClick={() => openLink(`${PUBLIC_URL}/privacy.html`)} />
      </Group>

      <Group>
        <Row label="관상 기록 지우기" value={faceCount ? `${faceCount}명` : '없음'}
          onClick={() => faceCount && setSheet('face')} />
        <Row label="모든 정보 지우고 처음부터" danger onClick={() => setSheet('reset')} />
      </Group>

      <p className="pt-2 text-center text-[9px] text-faint/60" aria-hidden="true">v17</p>

      <Sheet open={!!toDelete} onClose={() => setToDelete(null)} label="사람 삭제">
        {toDelete && (
          <>
            <h2 className="text-[19px] font-bold">{personLabel(toDelete)}님을 목록에서 지울까요?</h2>
            <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">저장된 생일 정보가 사라져요. 언제든 다시 추가할 수 있어요.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setToDelete(null)} className="rounded-2xl bg-bg py-4 text-[16px] font-semibold">취소</button>
              <button type="button" onClick={() => { onDeletePerson(toDelete.id); setToDelete(null); }}
                className="rounded-2xl bg-[#E0455A] py-4 text-[16px] font-semibold text-white">지우기</button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={sheet === 'iosInstall'} onClose={() => setSheet(null)} label="홈 화면에 추가해 주세요">
        <h2 className="text-[19px] font-bold">홈 화면에 추가해 주세요</h2>
        <p className="mt-2 text-[14.5px] leading-[1.75] text-sub">
          아이폰은 사파리에서 그냥 열어 둔 상태로는 알림을 받을 수 없어요. 애플이 정한 규칙이라
          앱에서 바꿀 수 없어요. 홈 화면에 추가해서 그 아이콘으로 열면 알림을 받을 수 있어요.
        </p>
        <ol className="mt-4 space-y-2 text-[14.5px] leading-[1.7]">
          <li>1. 사파리 아래쪽 <b>공유 버튼</b>(네모에 위 화살표)을 누르세요</li>
          <li>2. <b>홈 화면에 추가</b>를 고르고 <b>추가</b></li>
          <li>3. 홈 화면에 생긴 <b>사주뽑기</b> 아이콘으로 다시 들어오세요</li>
          <li>4. 설정에서 알림을 켜면 돼요</li>
        </ol>
        <button type="button" onClick={() => setSheet(null)} className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">알겠어요</button>
      </Sheet>

      <Sheet open={sheet === 'localOnly'} onClose={() => setSheet(null)} label="지금은 앱을 열 때만 떠요">
        <h2 className="text-[19px] font-bold">지금은 앱을 열 때만 떠요</h2>
        <p className="mt-2 text-[14.5px] leading-[1.75] text-sub">
          알림을 켜 두었지만, 알림을 보내 주는 서버가 아직 준비되지 않았어요.
          그래서 정한 시각이 지난 뒤 <b>앱을 열 때</b> 그날의 알림이 떠요.
          서버가 준비되면 앱을 닫아 두어도 제시간에 옵니다.
        </p>
        <button type="button" onClick={() => setSheet(null)} className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">알겠어요</button>
      </Sheet>

      <Sheet open={sheet === 'noNotify'} onClose={() => setSheet(null)} label="알림을 켤 수 없어요">
        <h2 className="text-[19px] font-bold">알림을 켤 수 없어요</h2>
        <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">
          휴대폰이 이 앱의 알림을 막아 두었어요. 브라우저나 휴대폰 설정에서 사주뽑기의 알림을 허용한 뒤 다시 켜 주세요.
          아이폰은 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요.
        </p>
        <button type="button" onClick={() => setSheet(null)} className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">알겠어요</button>
      </Sheet>

      <Sheet open={sheet === 'terms'} onClose={() => setSheet(null)} label="사주 기초 용어">
        <h2 className="text-[19px] font-bold">사주 기초 용어</h2>
        {GROUPS.map(([g, terms]) => (
          <div key={g} className="mt-4">
            <p className="mb-2 text-[13px] font-semibold text-sub">{g}</p>
            <div className="flex flex-wrap gap-2">
              {terms.map((t) => (
                <button key={t} type="button" onClick={() => { setSheet(null); openTerm(t); }}
                  className="rounded-full border border-line px-3.5 py-2 text-[14px]">
                  {t} <span className="text-faint">{GLOSSARY[t].hanja}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </Sheet>

      <Sheet open={sheet === 'how'} onClose={() => setSheet(null)} label="계산 방법">
        <h2 className="text-[19px] font-bold">운세는 이렇게 계산해요</h2>
        <ul className="mt-3 space-y-3 text-[14.5px] leading-[1.7] text-[#3a3a42]">
          <li><b>정확한 여덟 글자</b>: 연주·월주는 천문 계산(VSOP87)으로 구한 실제 절입 시각으로 가르고, 시주는 태어난 도시의 경도·당시 표준시·서머타임에 균시차까지 더한 진태양시로 정해요. 서머타임은 1948~1951·1955~1960·1987~1988년을 모두 반영합니다.</li>
          <li><b>명리 70%</b>: 여덟 글자의 힘을 재서 신강·신약을 판단하고, 균형에 필요한 오행(용신)과 부담되는 오행(기신)을 정해요. 그날의 일진·이번 달·올해 기운이 용신인지 기신인지, 내 지지와 합·충·형·원진을 이루는지, 12운성·공망·천간합까지 따져 점수를 내요.</li>
          <li><b>당사주 15%, 주역 15%</b>: 오늘의 별과 오늘의 괘를 보조 지표로 더해요.</li>
          <li><b>관상</b>: 사진에서 얼굴 좌표 468개를 잡아 삼정·오악·부위 비율을 실제로 재요. 한 장만 쓰면 좌표가 미세하게 떨려서, 앱 안 카메라로 찍으면 여러 장을 재서 가운뎃값을 씁니다. 그래도 각도·빛이 달라지면 세부 부위 유형은 한두 개 바뀔 수 있어요.</li>
          <li><b>이름 풀이</b>: 첫소리 자음의 발음 위치로 오행을 매기고(훈민정음 기준), 이웃한 소리의 상생·상극, 한글 자모 획수의 음양을 봐요. 한자 획수를 넣으면 원형이정 4격과 81수리까지 봅니다. 성명학은 유파에 따라 기준이 갈려서, 갈리는 대목은 화면에 적어 뒀어요.</li>
          <li>무작위 요소는 없어요. 같은 사람, 같은 날이면 언제 봐도 같은 결과예요.</li>
          <li>다만 계산이 정확하다고 해서 운세가 맞는다는 뜻은 아니에요. 재미로만 봐 주세요.</li>
        </ul>
      </Sheet>

      <Sheet open={sheet === 'fun'} onClose={() => setSheet(null)} label="운세 이용 안내">
        <h2 className="text-[19px] font-bold">운세를 볼 때 기억해 주세요</h2>
        <ul className="mt-3 space-y-2.5 text-[14.5px] leading-[1.7] text-[#3a3a42]">
          <li>운세는 옛 계산법을 바탕으로 한 재미있는 이야기예요. 과학적으로 증명된 예측이 아니에요.</li>
          <li>점수가 낮은 날도 실제로 나쁜 일이 생긴다는 뜻이 아니에요. 조금 더 차분하게 보내자는 정도로 받아들여 주세요.</li>
          <li>건강, 돈, 진로, 관계처럼 중요한 결정은 운세 대신 전문가 상담과 내 판단으로 내려 주세요.</li>
          <li>운세 때문에 마음이 무겁다면 잠시 앱을 쉬어도 괜찮아요. 내 하루는 내가 만들어 가는 거니까요.</li>
        </ul>
        <button type="button" onClick={() => setSheet(null)} className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">알겠어요</button>
      </Sheet>

      <Sheet open={sheet === 'about'} onClose={() => setSheet(null)} label="앱 정보">
        <h2 className="text-[19px] font-bold">사주뽑기</h2>
        <p className="mt-1 text-[14px] text-sub">내 사주 여덟 글자로 뽑는 오늘의 운세</p>
        <div className="mt-2 space-y-2 text-[14.5px] leading-[1.7] text-sub">
          <p>
            등록한 사람들의 생년월일·이름·고민, 관상 수치는 <b className="text-ink">이 기기 안에만</b> 저장돼요.
            운세·관상·이름 풀이는 전부 기기 안에서 계산하고, 서버로 보내지 않아요.
          </p>
          <p>
            관상 사진은 얼굴 좌표를 재는 즉시 버리고 <b className="text-ink">저장하지도, 올리지도 않아요.</b>{' '}
            남는 건 비율 수치뿐이에요.
          </p>
          <p>
            딱 하나, <b className="text-ink">아침 알림을 켤 때만</b> 알림을 받을 주소(브라우저가 만들어 주는 값)와
            알림 시각이 알림 서버에 저장돼요. 이름·생년월일·운세 내용은 보내지 않고, 알림을 끄면 바로 지워져요.
          </p>
        </div>
        <div className="mt-4"><FunNotice /></div>
      </Sheet>

      <Sheet open={sheet === 'face'} onClose={() => setSheet(null)} label="관상 기록 지우기">
        <h2 className="text-[19px] font-bold">관상 기록을 모두 지울까요?</h2>
        <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">
          등록한 {faceCount}명의 얼굴 수치와 풀이가 사라져요. 사진은 원래 저장하지 않으니 따로 지울 게 없어요.
          생일·운세 기록은 그대로 남아요.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSheet(null)} className="rounded-2xl bg-bg py-4 text-[16px] font-semibold">취소</button>
          <button type="button" onClick={() => { const n = clearAllFaces(); setFaceCount(0); setSheet(null); onClearedFaces?.(n); }}
            className="rounded-2xl bg-[#E0455A] py-4 text-[16px] font-semibold text-white">지우기</button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'reset'} onClose={() => setSheet(null)} label="정보 지우기">
        <h2 className="text-[19px] font-bold">모든 정보를 지울까요?</h2>
        <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">등록한 사람 전부와 설정, 관상 기록이 모두 지워지고 처음 화면으로 돌아가요.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => setSheet(null)} className="rounded-2xl bg-bg py-4 text-[16px] font-semibold">취소</button>
          <button type="button" onClick={onReset} className="rounded-2xl bg-[#E0455A] py-4 text-[16px] font-semibold text-white">지우기</button>
        </div>
      </Sheet>

      <Sheet open={sheet === 'backup'} onClose={() => setSheet(null)} label="기록 백업하기">
        <h2 className="text-[19px] font-bold">기록을 파일로 저장해요</h2>
        <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">
          등록한 사람 {people.length}명과 관상 기록 {faceCount}건, 설정이 파일 하나에 담겨요.{' '}
          <b className="text-ink">서버로 보내지 않아요</b> — 파일은 직접 고른 곳에만 저장돼요.
        </p>
        <p className="mt-2 text-[13.5px] leading-[1.6] text-faint">
          {isCapacitor()
            ? '공유 창이 열리면 "파일에 저장"을 고르면 아이클라우드에 안전하게 남아요. 나중에 폰을 바꿔도 그대로 불러올 수 있어요.'
            : '파일이 다운로드 폴더에 저장돼요. 잃어버리지 않게 메일이나 클라우드에 한 번 올려 두시면 좋아요.'}
        </p>
        {saved && (
          <p className={`mt-3 rounded-2xl px-4 py-3 text-[14px] leading-[1.6] ${saved === 'fail' ? 'bg-[#FDEDEF] text-[#B2283C]' : 'bg-bg text-ink'}`}>
            {saved === 'fail' ? '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.'
              : saved === 'share' ? '공유 창에서 저장할 곳을 골라 주세요.'
                : '백업 파일을 내려받았어요.'}
          </p>
        )}
        <button type="button" onClick={doExport}
          className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">백업 파일 만들기</button>
      </Sheet>

      <Sheet open={sheet === 'restore'} onClose={() => setSheet(null)} label="백업 불러오기">
        {found?.error ? (
          <>
            <h2 className="text-[19px] font-bold">불러올 수 없어요</h2>
            <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">{found.error}</p>
            <button type="button" onClick={() => setSheet(null)}
              className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">알겠어요</button>
          </>
        ) : (
          <>
            <h2 className="text-[19px] font-bold">이 백업을 되살릴까요?</h2>
            <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">
              {backupWhen(found?.pack || {}) && <>{backupWhen(found.pack)}에 저장한 백업이에요.<br /></>}
              사람 {found?.counts?.people ?? 0}명, 관상 기록 {found?.counts?.faces ?? 0}건이 들어 있어요.
            </p>
            <p className="mt-2 text-[13.5px] leading-[1.6] text-faint">
              지금 이 기기에 있는 같은 항목은 백업 내용으로 바뀌어요. 알림 설정은 이 기기 것을 그대로 씁니다.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setSheet(null)} className="rounded-2xl bg-bg py-4 text-[16px] font-semibold">취소</button>
              <button type="button" onClick={doRestore} className="rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">되살리기</button>
            </div>
          </>
        )}
      </Sheet>

      <Sheet open={sheet === 'restored'} onClose={() => window.location.reload()} label="복원 완료">
        <h2 className="text-[19px] font-bold">되살렸어요</h2>
        <p className="mt-2 text-[14.5px] leading-[1.7] text-sub">
          {done}개 항목을 돌려놨어요. 화면을 새로 열면 바로 보여요.
        </p>
        <button type="button" onClick={() => window.location.reload()}
          className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-semibold text-white">새로 열기</button>
      </Sheet>
    </div>
  );
}
