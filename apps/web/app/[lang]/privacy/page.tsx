import Link from "next/link";
import type { ReactNode } from "react";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { Legal } from "@/app/legal";

export async function generateMetadata() {
  return { title: (await getT()).meta.privacy, alternates: langAlternates("/privacy", await getLang()) };
}

const to = (href: string, text: string) => (
  <Link href={href} className="text-fg underline">
    {text}
  </Link>
);
const code = (s: string) => <code className="font-mono text-[12px]">{s}</code>;

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <table>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// shortcut: draft that follows what the code stores today (db/schema.ts, lib/auth.ts, proxy.ts, lib/api-guard.ts) and the
// PIPC guideline's section order. Review it whenever a field, cookie or service is added.
const BODY: Record<"en" | "ko", { updated: string; body: ReactNode }> = {
  ko: {
    updated: "2026년 12월 13일",
    body: (
      <>
        <p>
          DuoM은 개인정보 보호법에 따라 이용자의 개인정보를 보호하고 관련 고충을 처리하기 위해 이 처리방침을 둬요.
          둘러보기, 검색, 설치에는 계정이 필요 없어요. 광고 추적기는 쓰지 않고, 방문 통계는 쿠키를 쓰지 않는 Cloudflare Web Analytics로만 봐요.
        </p>

        <h2>1. 처리 목적</h2>
        <Table
          head={["목적", "내용"]}
          rows={[
            ["회원 가입과 로그인", "본인 확인, 로그인 유지, 다른 기기의 로그인 확인과 로그아웃"],
            ["API 키", "키 발급과 확인, 키별 요청 한도 적용"],
            ["신고와 삭제 요청", "신고 내용 확인, 처리 결과 회신, 위험 항목 숨김"],
            ["제작자 대기 명단", "제작자 계정이 열릴 때 안내"],
            ["아이콘 업로드", "본인 서버 확인(GitHub 아이디), 아이콘 표시"],
            ["서비스 보호", "요청 한도 적용, 스팸과 남용 방지"],
          ]}
        />

        <h2>2. 처리하는 항목 (수집 경로별)</h2>
        <Table
          head={["경로", "항목", "필수/선택"]}
          rows={[
            ["이메일로 가입", "이메일, 비밀번호(복원할 수 없는 해시로만 저장), 이름", "이메일·비밀번호 필수, 이름 선택"],
            ["Google로 로그인", "이름, 이메일, 프로필 사진, Google 계정 식별자, Google이 발급한 로그인 토큰", "필수"],
            ["GitHub로 로그인", "이름, 이메일, 프로필 사진, GitHub 아이디, GitHub 숫자 id, GitHub가 발급한 로그인 토큰", "필수"],
            ["로그인할 때마다", "세션 토큰, IP 주소, 브라우저 정보(User-Agent), 만료 시각", "필수"],
            ["API 키 만들기", "키의 해시와 앞 몇 글자, 키 이름, 만든 날, 마지막 사용, 만료일", "필수 (키 이름은 비우면 날짜로 채워져요)"],
            ["신고 양식", "이메일, 사유, 항목, 내용", "이메일·사유·내용 필수, 항목 선택"],
            ["제작자 대기 명단", "이메일, 하는 일 소개", "이메일 필수, 소개 선택"],
            ["아이콘 업로드", "올린 이미지", "선택"],
            ["후기 쓰기", "별점, 후기 내용, 쓴 날짜 (이름이 함께 보여요)", "별점 필수, 내용 선택"],
            ["이용 제한", "정지 사유, 기간, 처리한 관리자", "운영자가 기록"],
            ["사이트 방문 (방문 통계)", "본 페이지 주소, 들어온 경로, 브라우저 종류, 국가, 페이지 로딩 속도. 쿠키 없이 모으고, 한 사람을 알아볼 수 있는 형태로 남기지 않아요", "자동 수집"],
          ]}
        />
        <p>
          Google·GitHub가 발급한 로그인 토큰은 그 계정으로 로그인하는 데 쓰고, 다른 곳에 쓰거나 다른 곳으로 보내지 않아요. 탈퇴하면 함께 지워져요.
          계정 없이 쓸 때 저장하는 개인정보는 없어요. IP 주소는 요청 한도와 스팸 방지를 위해 서버 메모리에서만 최대 1시간 동안 쓰고 저장하지 않아요.
        </p>

        <h2>3. 보유 기간과 파기</h2>
        <Table
          head={["항목", "보유 기간"]}
          rows={[
            ["계정, 로그인 연결 정보, API 키", "탈퇴할 때까지. 탈퇴하면 바로 삭제"],
            ["로그인 세션(IP, 브라우저 정보 포함)", "로그아웃하거나 만료될 때까지(최대 30일)."],
            ["신고", "처리가 끝날 때까지. 삭제를 요청하면 바로 지워요"],
            ["제작자 대기 명단", "제작자 계정이 열려 안내를 보낼 때까지, 또는 삭제를 요청할 때까지"],
            ["올린 아이콘", "아이콘을 되돌리거나 항목이 사라질 때까지"],
          ]}
        />
        <p>보유 기간이 끝나면 데이터베이스에서 지워 복구할 수 없게 해요.</p>

        <h2>4. 처리 위탁과 국외 이전</h2>
        <Table
          head={["받는 곳", "하는 일", "국가", "항목"]}
          rows={[
            ["Cloudflare, Inc.", "사이트 전송, 보안, 캐시, 방문 통계 (Web Analytics)", "미국", "IP 주소, 브라우저 정보, 요청한 주소, 방문 통계 항목"],
            ["Vercel Inc.", "사이트 운영 (서버는 싱가포르)", "미국 (서버: 싱가포르)", "2번 항목 전부"],
            ["Neon Inc.", "데이터베이스 운영 (서버는 싱가포르)", "미국 (서버: 싱가포르)", "2번 항목 전부"],
            ["Google LLC", "Google 로그인 (이 방식을 고를 때만)", "미국", "Google 로그인 과정에서 이용자가 Google에 직접 제공하는 정보"],
            ["GitHub, Inc.", "GitHub 로그인 (이 방식을 고를 때만)", "미국", "GitHub 로그인 과정에서 이용자가 GitHub에 직접 제공하는 정보"],
            ["Google LLC (Gmail) 또는 Resend", "계정 메일 발송 (이메일 확인 코드, 비밀번호 재설정 코드)", "미국", "이메일 주소, 메일 내용"],
          ]}
        />
        <p>
          국외 이전 시기와 방법: 로그인할 때 네트워크로 전송. 거부 방법: 이메일로 가입하면 Google·GitHub를 거치지 않아요. 사이트와 데이터베이스는 이용할 때마다 네트워크로 싱가포르 서버에 저장·처리되고, 위 3번의 보유 기간 동안 보관돼요. 계정 메일은 API 키를 처음 만들기 전 이메일 확인을 요청할 때와 비밀번호 재설정을 요청할 때만 보내요. DuoM은 GitHub, npm, PyPI에서 공개 저장소 정보와 다운로드 수를 가져오지만, 이때 이용자의 개인정보는 보내지 않아요.
        </p>

        <h2>5. 제3자 제공</h2>
        <p>이용자의 개인정보를 제3자에게 제공하지 않아요. 개인정보를 팔지 않아요.</p>

        <h2>6. 이용자의 권리와 행사 방법</h2>
        <ul>
          <li>열람·정정: {to("/account", "설정")}에서 이름을 바꾸고 로그인 기록을 볼 수 있어요.</li>
          <li>삭제(탈퇴): {to("/account", "설정")}에서 직접 계정을 삭제할 수 있어요.</li>
          <li>
            그 밖의 열람, 정정, 삭제, 처리 정지 요청: {to("/report", "신고 페이지")}에서 &quot;개인정보 요청&quot;을 골라
            보내 주세요. 10일 안에 답해요.
          </li>
          <li>법정대리인이나 위임받은 사람도 요청할 수 있어요.</li>
        </ul>

        <h2>7. 안전성 확보 조치</h2>
        <ul>
          <li>비밀번호는 복원할 수 없는 해시로만 저장해요.</li>
          <li>API 키는 SHA-256 해시와 앞 몇 글자만 저장하고, 키 자체는 만들 때 한 번만 보여 줘요.</li>
          <li>로그인 쿠키는 자바스크립트로 읽을 수 없게(HttpOnly) 설정하고, HTTPS에서는 Secure로 보내요.</li>
          <li>관리자 기능은 서버에서 매번 권한을 확인해요.</li>
          <li>요청 한도와 스팸 방지 장치를 둬요.</li>
        </ul>

        <h2>8. 쿠키와 브라우저 저장소</h2>
        <Table
          head={["이름", "종류", "목적", "기간"]}
          rows={[
            [code("better-auth.session_token"), "쿠키 (필수)", "로그인 유지", "30일 또는 로그아웃까지"],
            [code("better-auth.state"), "쿠키 (필수)", "Google·GitHub 로그인 과정의 위조 방지", "5분"],
            [code("lang"), "쿠키", "고른 언어 기억", "1년"],
            [code("theme"), "브라우저 저장소", "화면 테마 기억", "직접 지울 때까지"],
            [code("duom.client"), "브라우저 저장소", "설치할 도구 기억", "직접 지울 때까지"],
          ]}
        />
        <p>
          HTTPS에서는 로그인 쿠키 이름 앞에 {code("__Secure-")}가 붙어요. 분석·광고 쿠키는 쓰지 않아요. 브라우저 설정에서 쿠키를 막을 수 있지만, 그러면 로그인할 수
          없어요.
        </p>
        <p>
          문서의 소개 영상은 재생 버튼을 누를 때만 YouTube(youtube-nocookie.com)에서 불러와요. 누르기 전에는 YouTube로 아무것도 보내지 않고, 누른 뒤에는 Google의
          개인정보처리방침이 적용돼요.
        </p>

        <h2>9. 개인정보 보호책임자</h2>
        <p>DuoM 운영자가 개인정보 보호책임자를 맡아요. 개인정보와 관련한 문의, 불만, 피해 구제는 {to("/report", "신고 페이지")}에서 &quot;개인정보 요청&quot;을 골라 보내거나, studio.mcp.duom@gmail.com 으로 메일을 보내 주세요.</p>

        <h2>10. 권익 침해 구제 방법</h2>
        <ul>
          <li>개인정보분쟁조정위원회: 1833-6972, www.kopico.go.kr</li>
          <li>개인정보침해신고센터: 국번 없이 118, privacy.kisa.or.kr</li>
          <li>대검찰청: 국번 없이 1301, www.spo.go.kr</li>
          <li>경찰청: 국번 없이 182, ecrm.police.go.kr</li>
        </ul>

        <h2>11. CLI</h2>
        <p>
          {code("npx @duom/cli")}은 설치할 내용을 DuoM API에 묻고, 스킬 파일은 GitHub에서 받아요. 설치 기록과 백업은 내 컴퓨터의 {code("~/.duom")}에만 남고, 내 파일에
          대한 정보는 DuoM으로 보내지 않아요. 다만 무엇을 설치했는지는 "DuoM 설치 수" 숫자에만 더해지고, 누가 설치했는지는 남기지 않아요.
        </p>

        <h2>12. 시행일과 변경 이력</h2>
        <ul>
          <li>2026년 12월 5일: 시행</li>
          <li>2026년 12월 12일: 이미 쓰고 있던 Cloudflare(사이트 전송, 보안, 쿠키 없는 방문 통계)를 처리 위탁과 처리 항목에 추가</li>
          <li>바꿀 때는 시행 7일 전까지 이 페이지에 알려요. 중요한 변경은 30일 전까지 알려요.</li>
        </ul>
      </>
    ),
  },
  en: {
    updated: "December 13, 2026",
    body: (
      <>
        <p>
          DuoM keeps this policy to protect your personal data and handle complaints about it, following Korea&apos;s
          Personal Information Protection Act. Browsing, searching and installing need no account. We use no ad trackers; visit statistics come only from Cloudflare Web Analytics, which sets no cookies.
        </p>

        <h2>1. Why we process data</h2>
        <Table
          head={["Purpose", "What it covers"]}
          rows={[
            ["Accounts and sign-in", "Knowing it's you, keeping you signed in, showing and ending your other sessions"],
            ["API keys", "Issuing and checking keys, per-key rate limits"],
            ["Reports and takedowns", "Reviewing reports, replying, hiding dangerous items"],
            ["Maker waitlist", "Telling you when maker accounts open"],
            ["Icon uploads", "Checking the server is yours (GitHub username), showing the icon"],
            ["Protecting the service", "Rate limits, spam and abuse prevention"],
          ]}
        />

        <h2>2. What we process, by where it comes from</h2>
        <Table
          head={["Where", "Data", "Required?"]}
          rows={[
            ["Email sign-up", "Email, password (stored only as a one-way hash), name", "Email and password required, name optional"],
            ["Google sign-in", "Name, email, profile picture, Google account id, sign-in tokens issued by Google", "Required"],
            ["GitHub sign-in", "Name, email, profile picture, GitHub username, GitHub numeric id, sign-in tokens issued by GitHub", "Required"],
            ["Every sign-in", "Session token, IP address, browser (User-Agent), expiry", "Required"],
            ["Creating an API key", "Hash and first few characters of the key, key name, created, last used, expiry", "Required (an empty name becomes the date)"],
            ["Report form", "Email, reason, item, message", "Email, reason and message required, item optional"],
            ["Writing a review", "Rating, review text, date (shown with your name)", "Rating required, text optional"],
            ["Suspensions", "Reason, period, the admin who acted", "Recorded by the operator"],
            ["Visiting the site (visit statistics)", "Page address, where you came from, browser type, country, page load speed. Collected without cookies and not kept in a form that identifies a person", "Collected automatically"],
            ["Maker waitlist", "Email, what you make", "Email required, note optional"],
            ["Icon upload", "The image", "Optional"],
          ]}
        />
        <p>
          Sign-in tokens issued by Google or GitHub are used only to sign you in with that account, and are not used for or sent anywhere else. They are
          deleted with your account. Without an account we store no personal data. Your IP address is used in server memory only, for at most an hour, for rate limits, spam
          prevention and counting each install once, and is not stored.
        </p>

        <h2>3. How long we keep it, and deletion</h2>
        <Table
          head={["Data", "Kept"]}
          rows={[
            ["Account, sign-in links, API keys", "Until you delete your account; then removed at once"],
            ["Sessions (with IP and browser)", "Until you sign out or they expire (30 days at most)."],
            ["Reports", "Until handled; deleted at once if you ask"],
            ["Maker waitlist", "Until maker accounts open and we tell you, or until you ask us to delete it"],
            ["Uploaded icons", "Until you reset the icon or the item is gone"],
          ]}
        />
        <p>When the period ends we delete it from the database so it can&apos;t be restored.</p>

        <h2>4. Processors and transfers abroad</h2>
        <Table
          head={["Who", "What for", "Country", "Data"]}
          rows={[
            ["Cloudflare, Inc.", "Delivering the site, security, caching, visit statistics (Web Analytics)", "USA", "IP address, browser, requested address, visit statistics"],
            ["Vercel Inc.", "Running the site (servers in Singapore)", "USA (servers: Singapore)", "Everything in section 2"],
            ["Neon Inc.", "Running the database (servers in Singapore)", "USA (servers: Singapore)", "Everything in section 2"],
            ["Google LLC", "Google sign-in (only if you choose it)", "USA", "What you give Google directly while signing in"],
            ["GitHub, Inc.", "GitHub sign-in (only if you choose it)", "USA", "What you give GitHub directly while signing in"],
            ["Google LLC (Gmail) or Resend", "Sending account emails (email check code, password reset code)", "USA", "Email address, the email's content"],
          ]}
        />
        <p>
          When and how: sent over the network when you sign in. To avoid it, sign up with email; Google and GitHub are then not involved. The site and database store and process data on servers in Singapore, sent over the network whenever you use DuoM, and keep it for the periods in section 3. Account emails are sent only when you ask to confirm your email before your first API key, and when you ask for a password reset. DuoM fetches public repository data and download counts from GitHub, npm and PyPI, but
          sends none of your personal data there.
        </p>

        <h2>5. Sharing with third parties</h2>
        <p>We don&apos;t give your personal data to third parties, and we don&apos;t sell it.</p>

        <h2>6. Your rights</h2>
        <ul>
          <li>See and correct: change your name and see your sessions in {to("/account", "Settings")}.</li>
          <li>Delete: delete your account yourself in {to("/account", "Settings")}.</li>
          <li>
            Anything else (a copy, corrections, deletion, stopping processing): choose &quot;Personal data request&quot; on the {to("/report", "report page")} We reply within 10 days.
          </li>
          <li>A legal representative or someone you authorize may also ask.</li>
        </ul>

        <h2>7. Security measures</h2>
        <ul>
          <li>Passwords are stored only as one-way hashes.</li>
          <li>API keys are stored only as a SHA-256 hash plus the first few characters; the key itself is shown once, when created.</li>
          <li>The sign-in cookie can&apos;t be read by JavaScript (HttpOnly) and is sent Secure over HTTPS.</li>
          <li>Admin features check permissions on the server on every action.</li>
          <li>Rate limits and spam protection.</li>
        </ul>

        <h2>8. Cookies and browser storage</h2>
        <Table
          head={["Name", "Kind", "Purpose", "Lasts"]}
          rows={[
            [code("better-auth.session_token"), "Cookie (required)", "Keeps you signed in", "30 days or until you sign out"],
            [code("better-auth.state"), "Cookie (required)", "Prevents forgery during Google and GitHub sign-in", "5 minutes"],
            [code("lang"), "Cookie", "Remembers your language", "1 year"],
            [code("theme"), "Browser storage", "Remembers your theme", "Until you clear it"],
            [code("duom.client"), "Browser storage", "Remembers the tool you install into", "Until you clear it"],
          ]}
        />
        <p>
          Over HTTPS the sign-in cookies are prefixed {code("__Secure-")}. We use no analytics or ad cookies. You can block cookies in your browser, but then
          you can&apos;t sign in.
        </p>
        <p>
          The introduction video in the docs loads from YouTube (youtube-nocookie.com) only when you press play. Nothing is sent to YouTube before that; after
          it, Google&apos;s privacy policy applies.
        </p>

        <h2>9. Privacy officer</h2>
        <p>The DuoM operator is the privacy officer. Send questions, complaints or requests about personal data by choosing &quot;Personal data request&quot; on the {to("/report", "report page")}, or email studio.mcp.duom@gmail.com.</p>

        <h2>10. Where to get help</h2>
        <ul>
          <li>Personal Information Dispute Mediation Committee: +82 1833-6972, www.kopico.go.kr</li>
          <li>Personal Information Infringement Report Center: 118 (in Korea), privacy.kisa.or.kr</li>
          <li>Supreme Prosecutors&apos; Office: 1301 (in Korea), www.spo.go.kr</li>
          <li>Korean National Police Agency: 182 (in Korea), ecrm.police.go.kr</li>
        </ul>

        <h2>11. The CLI</h2>
        <p>
          {code("npx @duom/cli")} asks the DuoM API what to install and downloads skill files from GitHub. Its install history and backups stay on your computer in{" "}
          {code("~/.duom")}; nothing about your files is sent to us. Each install adds one to the item's public "DuoM installs" count; who installed it is not kept.
        </p>

        <h2>12. Effective date and history</h2>
        <ul>
          <li>December 5, 2026: in effect</li>
          <li>December 12, 2026: added Cloudflare (site delivery, security, cookie-free visit statistics), already in use, to processors and data processed</li>
          <li>We announce changes on this page at least 7 days before they take effect, 30 days for significant ones.</li>
        </ul>
      </>
    ),
  },
};

export default async function PrivacyPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const b = BODY[lang === "ko" ? "ko" : "en"];
  return (
    <Legal title={t.meta.privacy} updated={b.updated} path="/privacy">
      {b.body}
    </Legal>
  );
}
