import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { restoreIfEmptied, watchLifecycle } from './lib/safeStore.js';

const root = createRoot(document.getElementById('root'));
const draw = () => root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// 앱 안에서는 그리기 전에 한 번 살펴봅니다.
// iOS가 저장소를 비워 버렸으면 앱 전용 저장 공간에서 조용히 되살려 놓고 시작해요.
// (화면을 그린 뒤에 되살리면 "기록이 없네?" 하는 빈 화면이 한 번 스쳐 지나갑니다)
restoreIfEmptied()
  .catch(() => ({ restored: 0 }))
  .then(() => { watchLifecycle(); draw(); });

// 서비스 워커 등록 (빌드된 배포본에서만)
// 스토어 앱(Capacitor) 안에서는 서비스 워커가 필요 없어요 (파일이 이미 앱 안에 있음)
const inApp = !!window.Capacitor?.isNativePlatform?.();
if ('serviceWorker' in navigator && import.meta.env.PROD && !inApp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('SW 등록 실패', e));
  });
}
