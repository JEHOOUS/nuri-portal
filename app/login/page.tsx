'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

// 지금 접속한 주소로 돌아옵니다. 로그인 시작과 끝이 같은 주소여야 로그인 쿠키가 이어집니다.
// (vercel.app 주소와 portal.nuriworld.kr 어느 쪽으로 들어와도 동작)
const site = () => window.location.origin;

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'link') {
      setState('error');
      setMsg('로그인 링크가 만료되었거나 이미 사용되었습니다. 새 링크를 받아 주세요.');
    }
  }, []);

  async function kakao() {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'kakao', options: { redirectTo: `${site()}/auth/callback` } });
    if (error) {
      setState('error');
      setMsg('카카오 로그인을 시작하지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  }

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    setState('sending');
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${site()}/auth/callback` } });
    if (error) {
      setState('error');
      setMsg(
        error.status === 429
          ? '잠시 동안 보낼 수 있는 메일 수를 넘었습니다. 이미 받은 메일이 있으면 그 링크를 눌러 주세요. 없으면 잠시 후 다시 시도해 주세요.'
          : '메일을 보내지 못했습니다. 주소를 확인하고 다시 시도해 주세요.',
      );
    } else setState('sent');
  }

  return (
    <section className="login">
      <div className="lg">
        <div className="mark">
          <i />
          누리기업진단
        </div>
        <h1>
          내 면허,
          <br />한 화면에서 관리
        </h1>
        <p>신고 기한, 제출 서류, 진단 결과를 담당 컨설턴트와 함께 확인하세요.</p>
        <form className="card" onSubmit={sendLink}>
          <button type="button" className="btn kakao" onClick={kakao}>
            카카오로 시작하기
          </button>
          <div className="or">또는</div>
          <label className="f" htmlFor="email">
            이메일
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.co.kr" autoComplete="email" />
          </label>
          <button className="btn pri" type="submit" disabled={state === 'sending'}>
            {state === 'sending' ? '보내는 중…' : '로그인 링크 받기'}
          </button>
          {state === 'sent' && <p className="notice" role="status">{email}로 로그인 링크를 보냈습니다. 메일의 링크를 누르면 포털로 들어갑니다.</p>}
          {state === 'error' && <p className="error" role="alert">{msg}</p>}
        </form>
        <p className="legal">
          <a href="/terms">이용약관</a>
          <a href="/privacy">
            <b>개인정보 처리방침</b>
          </a>
        </p>
      </div>
    </section>
  );
}
