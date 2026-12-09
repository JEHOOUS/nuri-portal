import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

// 이메일 로그인 링크가 돌아오는 주소.
// 메일의 token_hash 를 서버에서 바로 확인하므로, 링크를 요청한 브라우저가 아닌 곳(휴대폰 메일 앱 등)에서 열어도 로그인됩니다.
// Supabase 메일 템플릿의 링크: {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = (searchParams.get('type') || 'email') as EmailOtpType;
  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(`${origin}/portal`);
  }
  return NextResponse.redirect(`${origin}/login?error=link`);
}
