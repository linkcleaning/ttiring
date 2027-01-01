import { Component } from 'react';

/**
 * 화면을 그리다 터졌을 때, 흰 화면 대신 무슨 일인지 보여 줍니다.
 *
 * 리액트는 그리는 도중 오류가 나면 화면을 통째로 비워 버려요.
 * 그게 바로 '흰 화면'입니다. 여기서 받아 내면 적어도
 * 무엇이 잘못됐는지 보이고, 다시 불러올 수도 있습니다.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { err: null, where: '' };
  }

  static getDerivedStateFromError(err) {
    return { err };
  }

  componentDidCatch(err, info) {
    // 어느 화면에서 터졌는지 적어 둬요
    const where = (info && info.componentStack ? info.componentStack : '')
      .split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 4).join(' ← ');
    this.setState({ where });
    try {
      // 다음에 열었을 때 설정 화면에서 꺼내 볼 수 있게 남겨 둡니다
      localStorage.setItem('ttiring.lastError', JSON.stringify({
        at: new Date().toISOString(),
        msg: String(err && err.message ? err.message : err).slice(0, 300),
        where: where.slice(0, 300),
      }));
    } catch { /* 저장 못 해도 넘어가요 */ }
  }

  render() {
    const { err, where } = this.state;
    if (!err) return this.props.children;

    const msg = String(err && err.message ? err.message : err);
    return (
      <div className="mx-auto max-w-[440px] px-5 py-8 text-ink">
        <p className="text-[18px] font-extrabold">화면을 그리다 멈췄어요</p>
        <p className="mt-2 text-[14px] leading-[1.7] text-sub">
          기록은 그대로 있어요. 아래 버튼을 눌러 보시고, 또 멈추면 이 화면을 찍어서 보내 주세요.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 w-full rounded-2xl bg-ink py-4 text-[16px] font-bold text-white"
        >
          다시 불러오기
        </button>
        <button
          type="button"
          onClick={() => { try { window.location.href = '/?view=settings'; } catch { /* 무시 */ } }}
          className="mt-2 w-full rounded-2xl bg-bg py-3.5 text-[15px] font-semibold"
        >
          설정으로 가기 (기록 백업하기)
        </button>

        <p className="mt-7 text-[12px] text-faint">무엇이 잘못됐는지</p>
        <pre className="mt-1 whitespace-pre-wrap break-all rounded-xl bg-bg p-3 text-[11px] leading-[1.6] text-sub">
          {msg}
          {where ? `\n\n${where}` : ''}
        </pre>
      </div>
    );
  }
}
