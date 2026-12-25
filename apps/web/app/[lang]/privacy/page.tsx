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
    updated: "2027년 1월 2일",
    body: (
      <>
        <p>
          DuoM은 개인정보 보호법에 따라 이용자의 개인정보를 보호하고 관련 고충을 처리하기 위해 이 처리방침을 둬요.
          둘러보기, 검색, 설치에는 계정이 필요 없어요. 광고 추적기는 쓰지 않아요. 방문 통계는 쿠키를 쓰지 않는 Cloudflare Web Analytics로 봐요.
        </p>

        <h2>2027년 1월 8일부터 추가되는 내용</h2>
        <p>2026년 12월 31일에 알렸어요.</p>
        <p>
          글이 있는 후기를 50개 이상 쓴 사람은 후기와 답글의 이름 옆에 뱃지가 함께 보여요. 뱃지를 붙이려고 후기 수를 세지만 그 수를 따로 저장하지는 않아요.
        </p>
        <p>
          설정에서 프로필 사진을 직접 올릴 수 있어요(선택). 올린 사진은 작은 정사각형으로 다시 그려서 저장하고, 원본과 촬영 위치 같은 사진 속 정보는 저장하지 않아요. 바꾸거나 지우거나 탈퇴하면 전에 올린 사진은 지워요.
        </p>

        <h2>2027년 1월 6일부터 추가되는 내용</h2>
        <p>2026년 12월 28일에 알렸어요.</p>
        <p>
          제작자에게 이미 알린 취약점의 위험 등급이 나중에 높음으로 올라가면 메일로 한 번 더 알려요. 그래서 알린 취약점마다 그때의 등급도 저장해요. 1월 6일 전에 알린 취약점에는 그날의 등급을 적어요.
        </p>
        <p>먼저 가입한 50명은 후기와 답글의 이름 옆에 베타 유저 마크가 함께 보여요. 가입한 날짜 자체는 공개하지 않아요.</p>

        <h2>2027년 1월 5일부터 추가되는 내용</h2>
        <p>2026년 12월 28일에 알렸어요.</p>
        <p>
          MCP 서버 중에는 미리 설치해 둔 프로그램(예: {code("npm install -g")}, {code("uv tool")})으로 실행하는 것도 있어요. CLI의 {code("duom audit")}, {code("duom fix")}, {code("duom watch")}가 이런 서버도 검사해요. 그래서 그 프로그램의 npm·PyPI 패키지 이름과 버전을 설치 폴더에서 읽어
          DuoM으로 보내요. 파일 내용과 위치는 보내지 않고, 보낸 이름은 저장하지 않아요. CLI 1.4.17부터예요.
        </p>
        <p>
          지켜보는 서버의 연결 주소가 공개 목록에서 바뀌어도 메일로 알려요. 그래서 주소로만 연결하는 서버도 지켜볼 수 있어요. 새로 저장하는 항목은 없고, 마지막으로 알린 상태에 공개 목록에 적힌 주소가 들어가요. 설정에 적은 주소는 저장하지 않아요.
        </p>

        <h2>2027년 1월 4일부터 바뀌는 내용</h2>
        <p>2026년 12월 27일에 알렸어요.</p>
        <p>
          설치 명령이나 설정, 서버 주소를 복사한 횟수, 검사를 시작한 횟수, 결과가 화면에 나온 횟수를 하루 단위로 합산해요. 이 합계에는 IP 주소, 브라우저 정보, 서버 이름이 남지 않아요. 전에는 세지 않던 숫자예요.
        </p>
        <p>
          접속 기록으로도 방문자 수와 어느 사이트에서 몇 명이 왔는지 집계해요. 접속 기록은 최대 30일이 지나면 자동으로 삭제돼요. 2026년 12월에도 이렇게 셌지만 이 문서에는 Cloudflare만 쓴다고 적었어요.
        </p>

        <h2>2027년 1월 2일부터 추가되는 내용</h2>
        <p>
          서버 지켜보기에 두 가지를 더해요. 검사 화면에서 지켜보기를 누르면, 붙여 넣은 설정에 고정된 그 서버의 버전도 저장해서 그 버전을 기준으로 알려요.
          새 버전의 코드에 전에 없던 동작이나 주소가 생겼을 때도 메일을 보내요. 메일은 그대로 하루 한 통까지예요. 설정 파일은 저장하지 않아요.
        </p>
        <p>
          1월 3일부터는 제작자에게 알림 메일도 보내요. GitHub로 확인한 내 서버의 취약한 버전이 레지스트리에 올라가 있고 고친 버전이 나왔으면, 가입한 이메일로 버전마다 한 번 알려요. 그 버전에 새 취약점이 나왔을 때만 다시 알려요.
          이때 알린 서버와 버전과 취약점, 메일을 그만 받기로 했는지를 저장해요.
        </p>
        <p>Resend로 메일을 보내지 못할 때는 우리 Gmail로 대신 보내요. 새로 저장하는 정보는 없어요.</p>

        <h2>2026년 12월 26일부터 추가되는 내용</h2>
        <p>
          서버 지켜보기(선택)를 추가해요. 지켜보기를 누른 사람만 지켜보는 서버 이름, 메일 언어, 마지막으로 알린 상태와 날짜를 저장하고, 그 서버에 새 보안 권고나 새 주 버전이 생기면 하루 한 통까지 메일을 보내요.
          설정 파일은 저장하지 않아요. 아래 표의 해당 줄은 12월 26일부터 적용돼요.
        </p>

        <h2>2026년 12월 22일부터 바뀌는 내용</h2>
        <p>
          아래 전문은 2026년 12월 22일부터 적용돼요(카탈로그 데이터베이스 항목은 12월 24일부터). 서버와 데이터베이스는 이미 옮겼는데 이 페이지에 늦게 적었어요. 새로 모으는 항목이 생긴 것이 아니라, 실제로 하고 있는
          일을 빠짐없이 적은 변경이에요. 그 전까지 적용되는 내용은 <a href="https://github.com/studodoum-sys/DuoM/blob/5a45422/apps/web/app/%5Blang%5D/privacy/page.tsx" className="text-fg underline">이전 처리방침(GitHub)</a>에서 볼 수 있어요.
        </p>
        <Table
          head={["바뀌는 곳", "이전 내용", "새 내용"]}
          rows={[
            ["사이트 서버", "Vercel", "Google Cloud (2026년 12월 13일부터 사용). Vercel은 CLI용 API와 이전 주소만 맡아요"],
            ["계정 데이터베이스", "Neon (싱가포르)", "Supabase (일본, 2026년 12월 8일부터 사용)"],
            ["카탈로그 데이터베이스", "Neon (싱가포르)", "Supabase (싱가포르, 2026년 12월 17일부터 사용). 서버를 먼저 옮기고 늦게 적었어요. 이 항목은 12월 24일부터 적용돼요"],
            ["접속 기록", "IP 주소를 저장하지 않는다고 적음", "서버 운영사의 접속 기록에 IP 주소, 브라우저 정보, 요청한 주소가 최대 30일 남아요"],
            ["설정 검사", "적지 않음", "검사할 때 DuoM으로 보내는 항목과 OSV에 묻는 항목을 적었어요"],
            ["신고와 대기 명단", "운영자에게 가는 알림 메일을 적지 않음", "운영자의 Gmail로 알림 메일이 가고 사본이 남아요"],
            ["그 밖의 항목", "적지 않음", "MCP 서버 등록, 제작자 답변, 후기 답글, 제품 소식 메일 동의, 공개되는 이름과 사진을 적었어요"],
          ]}
        />

        <h2>1. 처리 목적</h2>
        <Table
          head={["목적", "내용"]}
          rows={[
            ["회원 가입과 로그인", "본인 확인, 로그인 유지, 다른 기기의 로그인 확인과 로그아웃"],
            ["API 키", "키 발급과 확인, 키별 요청 한도 적용"],
            ["후기와 답글", "항목 페이지에 이름, 프로필 사진과 함께 공개. 먼저 가입한 50명이면 베타 유저 마크도 함께 공개 (1월 6일부터). 후기를 50개 이상 썼으면 뱃지도 함께 공개 (1월 8일부터)"],
            ["MCP 서버 등록과 제작자 답변", "본인 저장소 확인(GitHub 아이디), 서버 페이지에 공개"],
            ["설정 검사", "설정에 있는 MCP 서버의 위험 신호와 알려진 취약점 찾기"],
            ["제품 소식 메일", "동의한 사람에게만 소식 안내"],
            ["지켜보기 메일", "지켜보는 서버에 새 보안 권고나 새 주 버전이 생기면 하루 한 통까지 알림 (12월 26일부터). 새 버전의 코드에 전에 없던 동작이 생겨도 알림 (1월 2일부터). 공개 목록에 적힌 연결 주소가 바뀌어도 알림 (1월 5일부터). 30일 동안 보낸 메일이 없으면 지금 상태를 한 번 알림 (1월 25일부터)"],
            ["제작자 알림 메일", "내 서버의 취약한 버전이 레지스트리에 올라가 있고 고친 버전이 나왔을 때 버전마다 한 번, 그 버전에 새 취약점이 나오면 다시 알림 (1월 3일부터). 이미 알린 취약점의 등급이 높음으로 올라가도 알림 (1월 6일부터)"],
            ["신고와 삭제 요청", "신고 내용 확인, 처리 결과 회신, 위험 항목 숨김"],
            ["제작자 대기 명단", "제작자 계정이 열릴 때 안내"],
            ["아이콘 업로드", "본인 서버 확인(GitHub 아이디), 아이콘 표시"],
            ["프로필 사진 올리기 (1월 8일부터)", "후기와 답글의 이름 옆에 공개, 내 계정 메뉴와 설정에 표시"],
            ["이용 통계", "접속 기록으로 방문자 수와 유입 사이트별 인원 집계, 설치 정보 복사·검사 시작·결과 표시 횟수를 하루 단위로 집계 (1월 4일부터)"],
            ["서비스 보호", "요청 한도 적용, 스팸과 남용 방지, 장애와 공격 확인"],
          ]}
        />

        <h2>2. 처리하는 항목 (수집 경로별)</h2>
        <Table
          head={["경로", "항목", "필수/선택"]}
          rows={[
            ["이메일로 가입", "이메일, 비밀번호(복원할 수 없는 해시로만 저장), 이름(설정에서 직접 입력), 제품 소식 메일 동의 여부", "이메일·비밀번호 필수, 이름과 제품 소식 동의 선택"],
            ["Google로 로그인", "이름, 이메일, 프로필 사진, Google 계정 식별자, Google이 발급한 로그인 토큰", "필수"],
            ["GitHub로 로그인", "이름, 이메일, 프로필 사진, GitHub 아이디, GitHub 숫자 id, GitHub가 발급한 로그인 토큰", "필수"],
            ["로그인할 때마다", "세션 토큰, IP 주소, 브라우저 정보(User-Agent), 만료 시각", "필수"],
            ["API 키 만들기", "키의 해시와 앞 몇 글자, 키 이름, 만든 날, 마지막 사용, 만료일", "필수 (키 이름은 비우면 날짜로 채워져요)"],
            ["신고 양식", "이메일, 사유, 항목, 내용", "이메일·사유·내용 필수, 항목 선택"],
            ["제작자 대기 명단", "이메일, 하는 일 소개", "이메일 필수, 소개 선택"],
            ["아이콘 업로드", "올린 이미지", "선택"],
            ["프로필 사진 올리기 (1월 8일부터)", "올린 사진을 줄인 이미지", "선택"],
            ["후기와 답글 쓰기", "별점, 내용, 쓴 날짜 (이름과 프로필 사진이 함께 공개돼요)", "후기는 별점 필수, 내용 선택. 답글은 내용 필수"],
            ["서버 지켜보기 (12월 26일부터)", "지켜보는 서버 이름, 메일 언어, 마지막으로 알린 상태와 날짜. 설정에 고정된 버전 (1월 2일부터). 30일 소식 메일을 마지막으로 보낸 날짜와 그만 받기 여부 (1월 25일부터)", "선택"],
            ["제작자 알림 메일 (1월 3일부터)", "이메일, GitHub 아이디, 알린 서버 이름과 버전과 취약점, 그만 받기 여부. 알린 취약점의 등급 (1월 6일부터)", "GitHub를 연결한 제작자만. 언제든 그만 받을 수 있어요"],
            ["MCP 서버 등록, 제작자 답변", "GitHub 아이디, 서버 이름, 설명, 패키지나 서버 주소, 위험 신호에 대한 답변 (모두 공개돼요)", "등록할 때 필수, 답변은 선택"],
            ["설정 검사 (사이트, CLI, GitHub Action, Claude·Codex 연결)", "MCP 서버의 패키지 이름, 버전, 서버 주소. CLI는 미리 설치된 프로그램으로 실행하는 서버의 패키지 이름과 버전도 (1월 5일부터). 검사 결과를 만드는 데만 쓰고 저장하지 않으며, 하루 검사 횟수만 세요", "검사할 때만 (CLI의 자동 확인을 직접 켜면 폴더마다 하루 한 번)"],
            ["사이트와 API 접속 (접속 기록)", "IP 주소, 브라우저 정보(User-Agent), 요청한 주소(검색어가 들어갈 수 있어요), 시각", "자동 수집"],
            ["이용 제한", "정지 사유, 기간, 처리한 관리자", "운영자가 기록"],
            ["사이트 방문 (방문 통계)", "본 페이지 주소, 들어온 경로, 브라우저 종류, 국가, 페이지 로딩 속도. 쿠키 없이 모으고, 한 사람을 알아볼 수 있는 형태로 남기지 않아요", "자동 수집"],
          ]}
        />
        <p>
          Google·GitHub가 발급한 로그인 토큰은 그 계정으로 로그인하는 데 쓰고, 다른 곳에 쓰거나 다른 곳으로 보내지 않아요. 탈퇴하면 함께 지워져요.
          계정 없이 쓰면 위 접속 기록과 직접 보낸 신고·대기 명단 말고는 저장하는 개인정보가 없어요. DuoM은 요청 한도와 스팸 방지에 IP 주소를 서버 메모리에서만 최대 1시간 동안 쓰고, 데이터베이스에는 로그인 기록에만 저장해요.
          설정 검사에서 비밀번호, 토큰, 환경 변수 값은 받지 않아요.
        </p>

        <h2>3. 보유 기간과 파기</h2>
        <Table
          head={["항목", "보유 기간"]}
          rows={[
            ["계정, 로그인 연결 정보, API 키", "탈퇴할 때까지. 탈퇴하면 바로 삭제"],
            ["로그인 세션(IP, 브라우저 정보 포함)", "로그아웃하거나 만료될 때까지(최대 30일)."],
            ["접속 기록", "최대 30일. 기간이 지나면 자동으로 삭제"],
            ["후기와 답글", "직접 지우거나 탈퇴할 때까지"],
            ["등록한 MCP 서버, 제작자 답변", "직접 지우거나 탈퇴할 때까지"],
            ["신고", "처리가 끝날 때까지. 삭제를 요청하면 알림 메일 사본과 함께 바로 지워요"],
            ["제작자 대기 명단", "제작자 계정이 열려 안내를 보낼 때까지, 또는 삭제를 요청할 때까지"],
            ["올린 아이콘", "아이콘을 되돌리거나 항목이 사라질 때까지"],
            ["올린 프로필 사진", "바꾸거나 지우거나 탈퇴할 때까지"],
            ["지켜보는 서버", "설정에서 빼거나, 메일의 '메일 그만 받기'를 누르거나, 탈퇴할 때까지"],
            ["제작자 알림 기록", "탈퇴할 때까지"],
          ]}
        />
        <p>보유 기간이 끝나면 데이터베이스에서 지워 복구할 수 없게 해요.</p>

        <h2>4. 처리 위탁과 국외 이전</h2>
        <Table
          head={["받는 곳", "하는 일", "국가", "항목"]}
          rows={[
            ["Google LLC (Google Cloud)", "사이트 운영, 접속 기록 보관", "미국 (서버: 싱가포르)", "2번 항목 전부 (저장하는 것은 접속 기록)"],
            ["Supabase, Inc.", "계정 데이터베이스 운영", "미국 (서버: 일본)", "계정, 로그인 세션, API 키 해시, 후기와 답글, 신고, 대기 명단, 이용 제한"],
            ["Supabase, Inc.", "카탈로그 데이터베이스 운영", "미국 (서버: 싱가포르)", "등록한 MCP 서버 정보(GitHub 아이디 포함), 제작자 답변"],
            ["Vercel Inc.", "CLI용 API와 이전 주소(duo-m.vercel.app) 운영", "미국 (서버: 싱가포르)", "접속 기록, 설정 검사 항목. 이전 주소로 로그인하면 2번 항목 전부"],
            ["Cloudflare, Inc.", "도메인 연결(DNS), 방문 통계(Web Analytics), 가입할 때 사람 확인(Turnstile), 아이콘과 프로필 사진 보관", "미국", "IP 주소, 브라우저 정보, 방문 통계 항목, 올린 아이콘, 올린 프로필 사진 (1월 8일부터)"],
            ["Google LLC", "Google 로그인 (이 방식을 고를 때만)", "미국", "Google 로그인 과정에서 이용자가 Google에 직접 제공하는 정보"],
            ["GitHub, Inc.", "GitHub 로그인 (이 방식을 고를 때만)", "미국", "GitHub 로그인 과정에서 이용자가 GitHub에 직접 제공하는 정보"],
            ["Resend", "메일 발송 (이메일 확인 코드, 비밀번호 재설정 코드, 지켜보기 메일과 제작자 알림 메일, 운영자에게 가는 신고·대기 명단 알림)", "미국", "이메일 주소, 메일 내용"],
            ["Google LLC (Gmail)", "운영자 메일함 (신고·대기 명단 알림과 문의 메일 받기). 1월 2일부터 Resend로 보내지 못한 메일 대신 발송", "미국", "이메일 주소, 신고·문의 내용, 대신 보낸 메일 내용"],
          ]}
        />
        <p>
          국외 이전 시기와 방법: 로그인할 때 네트워크로 전송. 거부 방법: 이메일로 가입하면 Google·GitHub를 거치지 않아요. 사이트를 이용할 때마다 네트워크로 싱가포르 서버에 보내 처리하고, 계정 정보는 일본 서버에, 카탈로그는 싱가포르 서버에 저장해요. 보관 기간은 위 3번과 같아요. 계정을 만들지 않으면 계정 정보는 옮겨지지 않아요. 계정 메일은 이메일 확인과 비밀번호 재설정에만 보내요.
        </p>
        <p>
          DuoM은 GitHub, npm, PyPI에서 공개 저장소 정보와 다운로드 수를 가져오고, 설정 검사에서는 패키지 이름을 npm과 PyPI에(최신 버전, 지원 종료 여부), 패키지 이름과 버전을 취약점 데이터베이스 OSV(api.osv.dev, Google 운영)에 물어요. 이때 이용자의 IP 주소나 계정 정보는 보내지 않아요.
          후기에 보이는 프로필 사진은 DuoM에 직접 올린 것이 아니면 Google이나 GitHub 서버에서 바로 불러오기 때문에, 그 페이지를 열면 해당 회사가 IP 주소와 브라우저 정보를 받을 수 있어요.
        </p>

        <h2>5. 제3자 제공</h2>
        <p>이용자의 개인정보를 제3자에게 제공하지 않아요. 개인정보를 팔지 않아요. 후기, 답글, 등록한 MCP 서버처럼 직접 공개한 내용은 누구나 볼 수 있어요.</p>

        <h2>6. 이용자의 권리와 행사 방법</h2>
        <ul>
          <li>열람·정정: {to("/account", "설정")}에서 이름과 프로필 사진을 바꾸고 로그인 기록을 볼 수 있어요.</li>
          <li>삭제(탈퇴): {to("/account", "설정")}에서 직접 계정을 삭제할 수 있어요.</li>
          <li>제품 소식 메일 동의 철회: {to("/account", "설정")}에서 바로 끌 수 있어요.</li>
          <li>지켜보기 메일 그만 받기: {to("/account", "설정")}에서 서버를 빼거나, 메일 아래의 &quot;메일 그만 받기&quot;로 모두 끌 수 있어요.</li>
          <li>제작자 알림 메일 그만 받기: 메일 아래의 &quot;Stop these emails&quot;를 누르면 돼요.</li>
          <li>
            그 밖의 열람, 정정, 삭제, 처리 정지 요청: {to("/report", "신고 페이지")}에서 &quot;개인정보 요청&quot;을 골라
            보내거나, 계정 없이 studio.mcp.duom@gmail.com 으로 메일을 보내 주세요. 10일 안에 답해요.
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
            [code("duom.bundle"), "브라우저 저장소", "함께 설치하려고 담은 항목 기억", "직접 지울 때까지"],
            [code("duom.hint.bundle"), "브라우저 저장소", "담기 안내를 이미 봤는지 기억", "직접 지울 때까지"],
            [code("duom.notices-seen"), "브라우저 저장소", "알림을 마지막으로 연 시각 기억", "직접 지울 때까지"],
            [code("duom.code.*"), "브라우저 저장소 (탭)", "확인 코드를 보낸 시각 기억. 이름에 입력한 이메일이 들어가요", "탭을 닫을 때까지"],
            [code("duom.report"), "브라우저 저장소 (탭)", "로그인하는 동안 쓰던 신고 내용 보관", "보내거나 탭을 닫을 때까지"],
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

        <h2>11. CLI와 설정 검사</h2>
        <p>
          {code("npx @duom/cli")}은 설치할 내용을 DuoM API에 묻고, 스킬 파일은 GitHub에서 받아요. 설치 기록과 백업은 내 컴퓨터의 {code("~/.duom")}에만 남아요. 다만 무엇을 설치했는지는 &quot;DuoM 설치 수&quot; 숫자에만 더해지고, 누가 설치했는지는 남기지 않아요.
        </p>

        <p>
          설정 검사({code("duom audit")}, {code("duom fix")}, {code("duom check")}, {code("duom watch")}, GitHub Action, 사이트의 {to("/check", "설정 검사")}, Claude·Codex에서 부르는 DuoM)는 MCP 설정에서 패키지 이름, 버전, 서버 주소만 골라 DuoM으로 보내요. 설정 파일 전체, 환경 변수,
          토큰은 보내지 않아요. {to("/compare", "버전 비교")}와 {code("duom diff")}는 비교할 패키지 이름과 버전을 보내요. DuoM은 공개 패키지에서 읽은 내용을 다시 읽지 않으려고 보관하지만, 누가 비교했는지는 저장하지 않아요. Claude나 Codex에서 쓰면 검색어와 검사할 서버 이름이 그 도구를 거쳐 DuoM으로 오고, 대화 내용은 각 회사의 처리방침을 따라요.
        </p>

        <h2>12. 시행일과 변경 이력</h2>
        <ul>
          <li>2026년 12월 5일: 시행</li>
          <li>2026년 12월 12일: 이미 쓰고 있던 Cloudflare(사이트 전송, 보안, 쿠키 없는 방문 통계)를 처리 위탁과 처리 항목에 추가</li>
          <li>2026년 12월 22일: Google Cloud(12월 13일부터 사용)와 Supabase(12월 8일부터 사용)를 처리 위탁에 추가, 접속 기록과 설정 검사 등 빠진 항목 추가 (12월 15일 공지)</li>
          <li>2026년 12월 22일: 설정 검사가 패키지 이름을 npm과 PyPI에도 묻는다는 내용과 CLI의 자동 확인(직접 켤 때만) 추가. 새로 저장하는 정보는 없어요</li>
          <li>2026년 12월 22일: 버전 비교가 패키지 이름과 버전을 보낸다는 내용 추가. 새로 저장하는 개인정보는 없어요</li>
          <li>2026년 12월 24일: 카탈로그 데이터베이스 운영을 Neon에서 Supabase(12월 17일부터 사용)로 변경 (12월 17일 공지)</li>
          <li>2027년 1월 25일: 30일 동안 보낸 메일이 없을 때 지금 상태를 알리는 메일과 그 날짜 기록 추가 (2027년 1월 2일 공지)</li>
          <li>2027년 1월 2일: Resend로 보내지 못한 메일을 Gmail로 대신 발송 (2026년 12월 25일 공지)</li>
          <li>2027년 1월 2일: 지켜보는 서버의 설정에 고정된 버전 저장, 새 동작 알림 추가 (2026년 12월 23일 공지)</li>
          <li>2027년 1월 3일: 제작자 알림 메일과 그 기록 추가 (2026년 12월 24일 공지). 시작일을 1월 2일에서 옮기고, 알린 취약점도 함께 기록 (2026년 12월 27일 공지)</li>
          <li>2027년 1월 4일: 설치와 검사 횟수 집계, 접속 기록을 이용한 방문 통계 추가 (2026년 12월 27일 공지)</li>
          <li>2027년 1월 5일: CLI가 미리 설치된 프로그램으로 실행하는 MCP 서버의 패키지 이름과 버전도 검사하도록 추가 (2026년 12월 28일 공지)</li>
          <li>2027년 1월 5일: 지켜보는 서버의 연결 주소가 바뀌었을 때의 메일 추가, 주소로만 연결하는 서버도 지켜보기 (2026년 12월 28일 공지)</li>
          <li>2027년 1월 6일: 제작자에게 알린 취약점의 등급 저장, 등급이 높음으로 올라갔을 때의 메일 추가 (2026년 12월 28일 공지)</li>
          <li>2027년 1월 6일: 후기와 답글에 먼저 가입한 50명인지 표시 추가 (2026년 12월 28일 공지)</li>
          <li>2027년 1월 8일: 후기와 답글에 후기를 50개 이상 쓴 사람인지 표시 추가 (2026년 12월 31일 공지)</li>
          <li>2027년 1월 8일: 프로필 사진 올리기(선택) 추가 (2026년 12월 31일 공지)</li>
          <li>2026년 12월 26일: 서버 지켜보기(선택)와 지켜보기 메일 추가 (12월 19일 공지)</li>
          <li>바꿀 때는 시행 7일 전까지 이 페이지에 알려요. 중요한 변경은 30일 전까지 알려요.</li>
        </ul>
      </>
    ),
  },
  en: {
    updated: "January 2, 2027",
    body: (
      <>
        <p>
          DuoM keeps this policy to protect your personal data and handle complaints about it, following Korea&apos;s
          Personal Information Protection Act. Browsing, searching and installing need no account. We use no ad trackers. We use Cloudflare Web Analytics for visit statistics. It sets no cookies.
        </p>

        <h2>What we add from January 8, 2027</h2>
        <p>Announced December 31, 2026.</p>
        <p>
          Reviews and replies by people who wrote 50 or more reviews with text show a badge next to the name. We count your reviews to show it, and do not store the number.
        </p>
        <p>
          You can upload your own profile picture in Settings (optional). We redraw it as a small square and store only that, not the original or what the camera wrote into it, such as where it was taken. When you change or delete it, or delete your account, we delete the picture you uploaded before.
        </p>

        <h2>What we add from January 6, 2027</h2>
        <p>Announced December 28, 2026.</p>
        <p>
          When a vulnerability we already told a maker about is later rated high, we email the maker once more. For that, we also store how each vulnerability was rated when we told them. Those we told them about before January 6 get the rating of that day.
        </p>
        <p>Reviews and replies by the first 50 people who signed up show a beta user mark next to the name. The sign-up date itself is not shown.</p>

        <h2>What we add from January 5, 2027</h2>
        <p>Announced December 28, 2026.</p>
        <p>
          Some MCP servers run from a program you installed before, for example with {code("npm install -g")} or {code("uv tool")}. {code("duom audit")}, {code("duom fix")} and {code("duom watch")} in the CLI will check these too. For that, the CLI reads the program&apos;s npm or PyPI package name and version
          from its install folder and sends them to DuoM. It does not send what is in the files or where they are, and we do not store the names. This starts with CLI 1.4.17.
        </p>
        <p>
          We also email you when the address of a server you watch changes in the public list. So servers that connect by address only can be watched too. Nothing new is stored: the state we last told you about then holds the address in the public list. We do not store the address in your config.
        </p>

        <h2>What changes on January 4, 2027</h2>
        <p>Announced December 27, 2026.</p>
        <p>
          We keep daily totals for copies of install commands, configs or server addresses, checks started and results shown. These totals include no IP address, browser information or server name. We did not count these before.
        </p>
        <p>
          We also use access logs to count total visitors and visitors by referring site. The logs are automatically deleted after at most 30 days. We already did this in December 2026, though this page listed only Cloudflare.
        </p>

        <h2>What we add from January 2, 2027</h2>
        <p>
          Watching servers gets two additions. When you press Watch on the check page, we also store the version of that server pinned in the config you pasted, and tell you about that version.
          We also email you when the code of a new release does something, or names an address, that it did not before. Still at most one email a day. We do not store your config file.
        </p>
        <p>
          From January 3 we also email makers. If the registry lists a vulnerable version of a server we know is yours through GitHub, and a fixed one is out, we tell you once per version at your account&apos;s email address, and again only when a new vulnerability is reported in that version.
          We store which servers, versions and vulnerabilities we told you about, and whether you stopped these emails.
        </p>
        <p>When Resend cannot send an email, our Gmail account sends it instead. Nothing new is stored.</p>

        <h2>What is added on December 26, 2026</h2>
        <p>
          We add watching servers (optional). Only if you press Watch, we store the names of the servers you watch, the language for the email, and the state and date we last told you about, and email you at most once a day when one gets a new security advisory or a new major version.
          We do not store your config file. The rows marked below apply from December 26.
        </p>

        <h2>What changes on December 22, 2026</h2>
        <p>
          The full text below applies from December 22, 2026 (the catalog database item from December 24). We had already moved our server and database, and wrote it here late. We are not collecting anything
          new: this change writes down everything we actually do. The text that applies until then is the{" "}
          <a href="https://github.com/studodoum-sys/DuoM/blob/5a45422/apps/web/app/%5Blang%5D/privacy/page.tsx" className="text-fg underline">previous policy (GitHub)</a>.
        </p>
        <Table
          head={["What", "Before", "Now"]}
          rows={[
            ["Site server", "Vercel", "Google Cloud (in use since December 13, 2026). Vercel runs only the API for the CLI and the old address"],
            ["Account database", "Neon (Singapore)", "Supabase (Japan, in use since December 8, 2026)"],
            ["Catalog database", "Neon (Singapore)", "Supabase (Singapore, in use since December 17, 2026). We moved it first and wrote it here late. This item applies from December 24"],
            ["Access logs", "Said IP addresses are not stored", "Our hosts' access logs keep the IP address, browser and requested address for up to 30 days"],
            ["Config checks", "Not described", "Lists what a check sends to DuoM and what we ask OSV"],
            ["Reports and waitlist", "The notice email to the operator was not described", "A notice goes to the operator's Gmail, which keeps a copy"],
            ["Other items", "Not described", "Adding an MCP server, maker answers, review replies, the product news opt-in, and the name and picture shown publicly"],
          ]}
        />

        <h2>1. Why we process data</h2>
        <Table
          head={["Purpose", "What it covers"]}
          rows={[
            ["Accounts and sign-in", "Knowing it's you, keeping you signed in, showing and ending your other sessions"],
            ["API keys", "Issuing and checking keys, per-key rate limits"],
            ["Reviews and replies", "Shown publicly on the item's page with your name and profile picture, and a beta user mark if you are one of the first 50 people who signed up (from January 6), and a badge if you wrote 50 or more reviews (from January 8)"],
            ["Adding MCP servers, maker answers", "Checking the repository is yours (GitHub username), showing them on the server's page"],
            ["Config checks", "Finding risk signals and known vulnerabilities in the MCP servers you set up"],
            ["Product news emails", "Sent only to people who opted in"],
            ["Watch emails", "At most one email a day when a server you watch gets a new security advisory or a new major version (from December 26), or when a new release's code does something it did not do before (from January 2). Also when its address in the public list changes (from January 5). If no email went out for 30 days, one that says how they stand (from January 25)"],
            ["Maker emails", "Once per version, when the registry lists a vulnerable version of your server and a fixed one is out, and again when a new vulnerability is reported in that version (from January 3) or one we told you about is now rated high (from January 6)"],
            ["Reports and takedowns", "Reviewing reports, replying, hiding dangerous items"],
            ["Maker waitlist", "Telling you when maker accounts open"],
            ["Icon uploads", "Checking the server is yours (GitHub username), showing the icon"],
            ["Profile picture uploads (from January 8)", "Shown publicly next to your name on reviews and replies, and to you in your account menu and Settings"],
            ["Usage statistics", "Total visitors and visitors by referring site from access logs, and daily totals for install instructions copied, checks started and results shown (from January 4)"],
            ["Protecting the service", "Rate limits, spam and abuse prevention, looking into outages and attacks"],
          ]}
        />

        <h2>2. What we process, by where it comes from</h2>
        <Table
          head={["Where", "Data", "Required?"]}
          rows={[
            ["Email sign-up", "Email, password (stored only as a one-way hash), name (if you enter one in Settings), whether you want product news", "Email and password required, name and product news optional"],
            ["Watching servers (from December 26)", "Names of the servers you watch, email language, the state and date we last told you about. The version pinned in your config (from January 2). The date of the last 30-day email and whether you turned it off (from January 25)", "Optional"],
            ["Maker emails (from January 3)", "Email, GitHub username, the servers, versions and vulnerabilities we told you about, whether you stopped the emails. How each vulnerability was rated (from January 6)", "Only makers who connected GitHub. You can stop them any time"],
            ["Google sign-in", "Name, email, profile picture, Google account id, sign-in tokens issued by Google", "Required"],
            ["GitHub sign-in", "Name, email, profile picture, GitHub username, GitHub numeric id, sign-in tokens issued by GitHub", "Required"],
            ["Every sign-in", "Session token, IP address, browser (User-Agent), expiry", "Required"],
            ["Creating an API key", "Hash and first few characters of the key, key name, created, last used, expiry", "Required (an empty name becomes the date)"],
            ["Report form", "Email, reason, item, message", "Email, reason and message required, item optional"],
            ["Writing a review or reply", "Rating, text, date (shown publicly with your name and profile picture)", "Reviews: rating required, text optional. Replies: text required"],
            ["Adding an MCP server, maker answers", "GitHub username, server name, description, package or server address, your answer to risk signals (all public)", "Required to add a server; answers optional"],
            ["Config checks (site, CLI, GitHub Action, Claude and Codex)", "Package names, versions and addresses of the MCP servers. From the CLI also the package name and version of servers that run from a program you installed before (from January 5). Used only to produce the result and not stored; we count only the number of checks per day", "Only when you run a check (once a day per folder if you turn on the CLI's daily check)"],
            ["Using the site or API (access logs)", "IP address, browser (User-Agent), requested address (may include a search term), time", "Collected automatically"],
            ["Suspensions", "Reason, period, the admin who acted", "Recorded by the operator"],
            ["Visiting the site (visit statistics)", "Page address, where you came from, browser type, country, page load speed. Collected without cookies and not kept in a form that identifies a person", "Collected automatically"],
            ["Maker waitlist", "Email, what you make", "Email required, note optional"],
            ["Icon upload", "The image", "Optional"],
            ["Profile picture upload (from January 8)", "A smaller version of the picture you upload", "Optional"],
          ]}
        />
        <p>
          Sign-in tokens issued by Google or GitHub are used only to sign you in with that account, and are not used for or sent anywhere else. They are
          deleted with your account. Without an account, we store no personal data except the access logs above and any report or waitlist entry you send. For rate limits, spam
          prevention and counting each install once, DuoM uses your IP address in server memory only, for at most an hour; in the database it is stored only with sign-ins.
          Config checks never take passwords, tokens or environment variable values.
        </p>

        <h2>3. How long we keep it, and deletion</h2>
        <Table
          head={["Data", "Kept"]}
          rows={[
            ["Account, sign-in links, API keys", "Until you delete your account; then removed at once"],
            ["Sessions (with IP and browser)", "Until you sign out or they expire (30 days at most)."],
            ["Access logs", "Up to 30 days, then deleted automatically"],
            ["Reviews and replies", "Until you delete them or your account"],
            ["MCP servers you added, maker answers", "Until you delete them or your account"],
            ["Reports", "Until handled; deleted at once if you ask, with the copy in our mailbox"],
            ["Maker waitlist", "Until maker accounts open and we tell you, or until you ask us to delete it"],
            ["Uploaded icons", "Until you reset the icon or the item is gone"],
            ["Uploaded profile pictures", "Until you change or delete it, or delete your account"],
            ["Watched servers", "Until you remove them in Settings, press 'Stop these emails' in an email, or delete your account"],
            ["Record of maker emails", "Until you delete your account"],
          ]}
        />
        <p>When the period ends we delete it from the database so it can&apos;t be restored.</p>

        <h2>4. Processors and transfers abroad</h2>
        <Table
          head={["Who", "What for", "Country", "Data"]}
          rows={[
            ["Google LLC (Google Cloud)", "Running the site, keeping access logs", "USA (servers: Singapore)", "Everything in section 2 (it stores the access logs)"],
            ["Supabase, Inc.", "Running the account database", "USA (servers: Japan)", "Accounts, sessions, API key hashes, reviews and replies, reports, waitlist, suspensions"],
            ["Supabase, Inc.", "Running the catalog database", "USA (servers: Singapore)", "MCP servers you added (with your GitHub username), maker answers"],
            ["Vercel Inc.", "Running the API for the CLI and the old address (duo-m.vercel.app)", "USA (servers: Singapore)", "Access logs, config check data. Everything in section 2 if you sign in at the old address"],
            ["Cloudflare, Inc.", "Domain name service (DNS), visit statistics (Web Analytics), the human check at sign-up (Turnstile), storing icons and profile pictures", "USA", "IP address, browser, visit statistics, uploaded icons, uploaded profile pictures (from January 8)"],
            ["Google LLC", "Google sign-in (only if you choose it)", "USA", "What you give Google directly while signing in"],
            ["GitHub, Inc.", "GitHub sign-in (only if you choose it)", "USA", "What you give GitHub directly while signing in"],
            ["Resend", "Sending email (email check code, password reset code, watch and maker emails, report and waitlist notices to the operator)", "USA", "Email address, the email's content"],
            ["Google LLC (Gmail)", "The operator's mailbox (report and waitlist notices, your emails to us). From January 2, sending emails Resend could not send", "USA", "Email address, what you wrote, the content of those emails"],
          ]}
        />
        <p>
          When and how: sent over the network when you sign in. To avoid it, sign up with email; Google and GitHub are then not involved. Whenever you use DuoM, data goes over the network to servers in Singapore; account data is stored in Japan and the catalog in Singapore, for the periods in section 3. If you don&apos;t create an account, no account data is transferred. Account emails are sent only to confirm your email and to reset your password.
        </p>
        <p>
          DuoM fetches public repository data and download counts from GitHub, npm and PyPI, and config checks ask npm and PyPI about package names (newest version, whether it is still supported) and the OSV vulnerability database (api.osv.dev, run by Google) about package names and versions. We don&apos;t send your IP address or account data there.
          Profile pictures next to reviews load straight from Google or GitHub unless they were uploaded to DuoM, so opening such a page can give that company your IP address and browser.
        </p>

        <h2>5. Sharing with third parties</h2>
        <p>We don&apos;t give your personal data to third parties, and we don&apos;t sell it. Anyone can see what you publish yourself: reviews, replies and MCP servers you add.</p>

        <h2>6. Your rights</h2>
        <ul>
          <li>See and correct: change your name and profile picture and see your sessions in {to("/account", "Settings")}.</li>
          <li>Delete: delete your account yourself in {to("/account", "Settings")}.</li>
          <li>Stop product news emails: turn them off in {to("/account", "Settings")}.</li>
          <li>Stop watch emails: remove servers in {to("/account", "Settings")}, or stop them all with &quot;Stop these emails&quot; at the bottom of an email.</li>
          <li>Stop maker emails: press &quot;Stop these emails&quot; at the bottom of one.</li>
          <li>
            Anything else (a copy, corrections, deletion, stopping processing): choose &quot;Personal data request&quot; on the {to("/report", "report page")}, or email studio.mcp.duom@gmail.com without an account. We reply within 10 days.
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
            [code("duom.bundle"), "Browser storage", "Remembers items you picked to install together", "Until you clear it"],
            [code("duom.hint.bundle"), "Browser storage", "Remembers that you saw the hint about picking items", "Until you clear it"],
            [code("duom.notices-seen"), "Browser storage", "Remembers when you last opened your notifications", "Until you clear it"],
            [code("duom.code.*"), "Browser storage (tab)", "Remembers when a code was sent. Its name includes the email you typed", "Until you close the tab"],
            [code("duom.report"), "Browser storage (tab)", "Keeps the report you wrote while you sign in", "Until you send it or close the tab"],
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

        <h2>11. The CLI and config checks</h2>
        <p>
          {code("npx @duom/cli")} asks the DuoM API what to install and downloads skill files from GitHub. Its install history and backups stay on your computer in{" "}
          {code("~/.duom")}. Each install adds one to the item&apos;s public &quot;DuoM installs&quot; count; who installed it is not kept.
        </p>

        <p>
          Config checks ({code("duom audit")}, {code("duom fix")}, {code("duom check")}, {code("duom watch")}, the GitHub Action, the {to("/check", "check page")}, and DuoM inside Claude or Codex) pick only package names, versions and server addresses from your MCP config and send those to DuoM. The whole config file,
          environment variables and tokens are not sent. {to("/compare", "Comparing versions")} and {code("duom diff")} send the package name and the versions to compare. DuoM keeps what it read in the public package so it is not read twice, but not who asked. In Claude or Codex, the search words and the servers to check reach DuoM through that tool; your conversation is covered by that company&apos;s policy.
        </p>

        <h2>12. Effective date and history</h2>
        <ul>
          <li>December 5, 2026: in effect</li>
          <li>December 12, 2026: added Cloudflare (site delivery, security, cookie-free visit statistics), already in use, to processors and data processed</li>
          <li>December 22, 2026: added Google Cloud (in use since December 13) and Supabase (in use since December 8) to processors, and missing items such as access logs and config checks (announced December 15)</li>
          <li>December 22, 2026: added that config checks also ask npm and PyPI about package names, and the CLI&apos;s daily check (only if you turn it on). Nothing new is stored</li>
          <li>December 22, 2026: added that comparing versions sends the package name and versions. No new personal data is stored</li>
          <li>December 24, 2026: catalog database moved from Neon to Supabase (in use since December 17; announced December 17)</li>
          <li>January 25, 2027: added an email that says how your watched servers stand when none went out for 30 days, and its date (announced January 2, 2027)</li>
          <li>January 2, 2027: Gmail sends emails that Resend could not send (announced December 25, 2026)</li>
          <li>January 2, 2027: added storing the version pinned in your config for a watched server, and emails about new behavior (announced December 23, 2026)</li>
          <li>January 3, 2027: added maker emails and the record of them (announced December 24, 2026). The start moved from January 2, and the record now includes the vulnerabilities we told you about (announced December 27, 2026)</li>
          <li>January 4, 2027: added daily install and check totals and visit statistics from access logs (announced December 27, 2026)</li>
          <li>January 5, 2027: added that the CLI also checks the package name and version of MCP servers that run from a program you installed before (announced December 28, 2026)</li>
          <li>January 5, 2027: added an email when the address of a watched server changes, and watching servers that connect by address only (announced December 28, 2026)</li>
          <li>January 6, 2027: added storing how a vulnerability was rated when we told its maker, and an email when it is rated high later (announced December 28, 2026)</li>
          <li>January 6, 2027: reviews and replies show whether you are one of the first 50 people who signed up (announced December 28, 2026)</li>
          <li>January 8, 2027: reviews and replies show whether you wrote 50 or more reviews (announced December 31, 2026)</li>
          <li>January 8, 2027: added uploading a profile picture (optional) (announced December 31, 2026)</li>
          <li>December 26, 2026: added watching servers (optional) and watch emails (announced December 19)</li>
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
