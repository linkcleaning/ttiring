import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import './index.css';
import { restoreIfEmptied, watchLifecycle } from './lib/safeStore.js';

const root = createRoot(document.getElementById('root'));
let drawn = false;
const draw = () => {
  if (drawn) return;
  drawn = true;
  root.render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
};

// ─────────────────────────────────────────────────────────────
//  화면 그리기는 무슨 일이 있어도 막히면 안 됩니다.
//
//  앱을 열 때 휴대폰 저장 공간을 한 번 살펴보고 시작하면 좋지만,
//  그걸 기다리다가 답이 안 오면 흰 화면만 남습니다.
//  (실제로 그런 일이 있었어요 — 옛 앱에는 그 기능이 없어서 답이 영영 안 왔습니다.)
//
//  그래서 아주 짧게만 기다리고, 늦으면 먼저 그립니다.
//  늦게 온 답에 되살릴 게 있었으면 그때 한 번 새로 고쳐요.
// ─────────────────────────────────────────────────────────────
const WAIT_MS = 900;

watchLifecycle();
const late = setTimeout(draw, WAIT_MS); // 늦으면 그냥 그려요

restoreIfEmptied()
  .catch(() => ({ restored: 0 }))
  .then((r) => {
    clearTimeout(late);
    if (drawn && r && r.restored > 0) {
      // 이미 그린 뒤에 기록이 되살아났으면 한 번만 새로 고칩니다
      window.location.reload();
      return;
    }
    draw();
  });

// 서비스 워커 등록 (빌드된 배포본에서만)
// 스토어 앱(Capacitor) 안에서는 서비스 워커가 필요 없어요 (파일이 이미 앱 안에 있음)
const inApp = !!window.Capacitor?.isNativePlatform?.();
if ('serviceWorker' in navigator && import.meta.env.PROD && !inApp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('SW 등록 실패', e));
  });
}
