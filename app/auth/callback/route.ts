import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// 카카오·이메일 로그인 후 돌아오는 주소. 받은 코드를 세션으로 바꾼 뒤 포털로 보냅니다.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/portal`);
    console.error('[auth/callback] exchange failed:', error.code ?? '', error.message);
  } else {
    // 코드 대신 오류가 왔을 때 (예: 사용자가 동의를 취소함)
    console.error('[auth/callback] no code:', searchParams.get('error') ?? '', searchParams.get('error_description') ?? '');
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
