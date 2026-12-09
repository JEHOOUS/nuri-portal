# 누리 고객 포털

누리기업진단 고객사가 로그인해 면허 기한, 제출 서류, 실질자본 진단 결과를 확인하는 웹서비스입니다. 컨설턴트는 같은 서비스의 `/staff` 화면에서 서류를 검토하고 문의에 답합니다.

- 화면: Next.js 15 (App Router)
- 로그인·DB·파일 저장: Supabase (카카오 로그인, 이메일 링크 로그인, Postgres, Storage)
- 배포: Vercel 권장

## 무엇이 들어 있나

| 경로 | 누가 | 하는 일 |
| --- | --- | --- |
| `/login` | 모두 | 카카오 또는 이메일 링크로 로그인 |
| `/join` | 고객 | 처음 로그인 후 8자리 초대 코드로 회사 연결 |
| `/portal` | 고객 | 다음 기한 D-day, 보유 면허, 최근 진단, 할 일, 담당 컨설턴트 문의 |
| `/portal/documents` | 고객 | 요청된 서류 확인과 파일 올리기, 반려 사유 확인 |
| `/portal/diagnosis` | 고객 | 컨설턴트가 공개한 실질자본 진단 이력 |
| `/portal/plan` | 고객 | 연간 관리 플랜 신청 |
| `/staff` | 컨설턴트 | 30일 이내 기한, 제출 서류 승인·반려, 문의 답변, 플랜 신청, 고객사 추가(담당 자동 배정), 서류 요청 |

접근 제어는 데이터베이스(RLS)에서 합니다. 고객은 자기 회사 데이터와 파일만, 컨설턴트는 전체를 봅니다. 진단 결과는 컨설턴트가 `published`를 켠 것만 고객에게 보입니다.

## 처음 설정 (약 30분)

1. **Supabase 프로젝트 만들기**: supabase.com에서 새 프로젝트를 만듭니다. 지역은 Seoul(ap-northeast-2)을 고릅니다. (현재 프로젝트: 누리기업진단-서울)
2. **데이터베이스 만들기**: SQL Editor에서 `supabase/migrations/` 의 파일을 번호 순서대로(`0001_init.sql`, `0002_consents.sql`) 붙여 넣고 실행합니다.
3. **로그인 설정**: Authentication > Providers
   - Email: 켜기 (이메일 링크 로그인)
   - Kakao: 카카오 개발자 콘솔(developers.kakao.com)에서 앱을 만들고 REST API 키와 Client Secret을 넣습니다. 카카오 앱의 Redirect URI에는 Supabase가 보여 주는 콜백 주소를 넣습니다.
   - URL Configuration: Site URL에 배포 주소, Redirect URLs에 `https://배포주소/auth/callback`과 `http://localhost:3000/auth/callback`을 넣습니다.
4. **환경 변수**: `.env.example`을 `.env.local`로 복사하고 Supabase 프로젝트의 URL과 anon key를 넣습니다.
5. **실행**
   ```powershell
   npm install
   npm run dev
   ```
   http://localhost:3000 에서 확인합니다.
6. **컨설턴트 계정 지정**: 컨설턴트가 한 번 로그인한 뒤, SQL Editor에서 역할과 코드를 지정합니다.
   ```sql
   update profiles set role = 'staff', consultant_code = '누리03', display_name = '홍길동'
   where id = (select id from auth.users where email = '컨설턴트이메일');
   ```
   이후 새 고객사는 담당 고객이 가장 적은 컨설턴트에게 자동 배정됩니다.
7. **고객 초대**: `/staff`에서 고객사를 추가하면 초대 코드가 나옵니다. 고객은 로그인 후 그 코드를 입력합니다.
8. **배포**: Vercel에서 이 폴더를 가져오고 환경 변수 3개를 넣은 뒤 도메인(예: portal.누리도메인)을 연결합니다.

9. **메일 발송(SMTP)과 메일 템플릿**: Supabase 기본 메일은 시간당 몇 통만 보내고 Supabase 팀 멤버 주소로만 갑니다. 고객을 받기 전에 Authentication > Emails > SMTP Settings에서 회사 메일 발송 서비스(예: Resend, 네이버 웍스)를 연결하세요. 연결하면 템플릿을 고칠 수 있으니 **Magic link** 와 **Confirm sign up** 템플릿의 링크를 아래로 바꿉니다. 그러면 휴대폰 메일 앱처럼 다른 브라우저에서 링크를 열어도 로그인됩니다.
   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">로그인</a>
   ```
   바꾸기 전에는 로그인 링크를 **로그인을 요청한 그 브라우저**에서 열어야 합니다.

## 확인과 테스트

```powershell
npm test
npm run build
```

`npm test`는 기한 계산과 자본금 기준 계산(`lib/licenses.ts`)을 검사합니다.

## 운영 전에 꼭 할 일

- **면허 기준과 기한 확정**: `lib/licenses.ts`의 자본금·기술인 수와 시공능력평가·주기적 신고 기한은 기획용 근사치입니다. 최신 법령과 고시로 확인해 고치세요.
- **개인정보**: 재무자료와 연락처를 다루므로 개인정보 처리방침, 수집·이용 동의, 위탁 고지(Supabase·Vercel)를 사이트에 올리고 로그인 화면에 동의 절차를 넣어야 합니다.
- **진단 결과 입력**: 지금은 컨설턴트가 Supabase 표(diagnoses)에 직접 넣습니다. 컨설턴트 콘솔의 진단 엔진과 연결하는 화면은 다음 작업입니다.
- **알림 발송**: 카카오 알림톡 자동 발송은 비즈니스 채널과 발송 대행사 계약이 필요해 아직 넣지 않았습니다.
