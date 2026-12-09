import type { Metadata } from 'next';
import { CONSENT_VERSION } from '@/lib/consent';

export const metadata: Metadata = { title: '개인정보 처리방침 | 누리 고객 포털' };

// 문안을 바꾸면 lib/consent.ts 의 CONSENT_VERSION 과 아래 시행일을 함께 바꾸세요. 고객에게 다시 동의를 받습니다.
export default function PrivacyPage() {
  return (
    <article className="doc">
      <h1>개인정보 처리방침</h1>
      <p className="version">시행일 2026년 12월 10일 · 문서 버전 {CONSENT_VERSION}</p>
      <p>
        누리기업진단(이하 &lsquo;회사&rsquo;)은 「개인정보 보호법」에 따라 고객의 개인정보를 보호하고 관련 고충을 신속하게 처리하기 위해 다음과 같이 처리방침을 둡니다.
      </p>

      <h2 id="collect">1. 처리하는 개인정보와 목적, 보유 기간</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>구분</th>
              <th>항목</th>
              <th>목적</th>
              <th>보유 기간</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>필수</td>
              <td>이름(닉네임), 이메일, 카카오 회원번호</td>
              <td>회원 식별, 로그인, 업무 안내</td>
              <td>회원 탈퇴 시까지</td>
            </tr>
            <tr>
              <td>필수</td>
              <td>회사명, 사업자등록번호, 대표자명, 보유 면허</td>
              <td>건설업·전기공사업·정보통신공사업 등 면허 관리와 기업진단</td>
              <td>계약 종료 후 5년</td>
            </tr>
            <tr>
              <td>필수</td>
              <td>제출 서류(재무제표, 예금잔액증명 등)</td>
              <td>실질자본 진단, 신고 대행</td>
              <td>계약 종료 후 5년</td>
            </tr>
            <tr>
              <td>선택</td>
              <td>프로필 사진</td>
              <td>화면 표시</td>
              <td>회원 탈퇴 시까지</td>
            </tr>
            <tr>
              <td>자동</td>
              <td>접속 기록, IP 주소</td>
              <td>보안, 부정 이용 방지</td>
              <td>1년</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>법령에서 따로 보관하도록 정한 자료는 그 기간 동안 보관합니다.</p>

      <h2 id="outsource">2. 처리 위탁</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>받는 곳</th>
              <th>맡기는 일</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Supabase Inc.</td>
              <td>회원 인증, 자료·파일 저장 (저장 위치: 대한민국 서울)</td>
            </tr>
            <tr>
              <td>Vercel Inc.</td>
              <td>웹 서비스 운영 (처리 서버: 대한민국 서울)</td>
            </tr>
            <tr>
              <td>Plus Five Five, Inc. (서비스명 Resend)</td>
              <td>로그인·안내 메일 발송 (발송 서버: 일본 도쿄)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2 id="overseas">3. 국외 이전</h2>
      <div className="scroll">
        <table>
          <tbody>
            <tr>
              <th>이전받는 자</th>
              <td>Plus Five Five, Inc. (서비스명 Resend, 연락처 support@resend.com)</td>
            </tr>
            <tr>
              <th>이전 국가</th>
              <td>일본(메일 발송 서버, 도쿄), 미국(회사 소재지)</td>
            </tr>
            <tr>
              <th>이전 시기·방법</th>
              <td>로그인·안내 메일을 보낼 때 네트워크로 전송</td>
            </tr>
            <tr>
              <th>이전 항목</th>
              <td>이메일 주소</td>
            </tr>
            <tr>
              <th>목적</th>
              <td>메일 발송</td>
            </tr>
            <tr>
              <th>보유 기간</th>
              <td>발송 후 30일 (발송 기록 보관 기간)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>국외 이전을 거부하면 이메일 로그인과 메일 안내를 받을 수 없습니다. 카카오 로그인은 계속 이용할 수 있습니다.</p>

      <h2>4. 제3자 제공</h2>
      <p>회사는 고객의 동의나 법령의 근거 없이 개인정보를 제3자에게 제공하지 않습니다. 면허 신고 대행을 위해 관할 기관과 협회에 제출하는 경우는 그 업무 계약에 따릅니다.</p>

      <h2>5. 파기</h2>
      <p>보유 기간이 끝나거나 목적을 이룬 개인정보는 지체 없이 파기합니다. 전자 파일은 복구할 수 없게 삭제하고, 종이 문서는 분쇄합니다.</p>

      <h2>6. 고객의 권리와 행사 방법</h2>
      <p>고객은 언제든지 개인정보 열람, 정정, 삭제, 처리 정지와 동의 철회를 요청할 수 있습니다. 포털의 문의하기나 아래 보호책임자에게 요청하면 지체 없이 처리합니다.</p>

      <h2>7. 안전성 확보 조치</h2>
      <p>접근 권한 관리(고객은 자기 회사 자료만 조회), 전송 구간 암호화(HTTPS), 저장 파일 비공개 처리, 접속 기록 보관을 시행합니다.</p>

      <h2>8. 개인정보 보호책임자</h2>
      <p>
        성명: 제충호 · 직책: 대표 · 연락처: 010-8695-0537
      </p>
      <p>개인정보 침해 신고: 개인정보침해신고센터(국번 없이 118), 개인정보분쟁조정위원회(1833-6972)</p>

      <h2>9. 시행일</h2>
      <p>이 처리방침은 2026년 12월 10일부터 시행합니다.</p>
    </article>
  );
}
