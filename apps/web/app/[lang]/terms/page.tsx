import Link from "next/link";
import type { ReactNode } from "react";
import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { Legal } from "@/app/legal";

export async function generateMetadata() {
  return { title: (await getT()).meta.terms, alternates: langAlternates("/terms", await getLang()) };
}

const to = (href: string, text: string) => (
  <Link href={href} className="text-fg underline">
    {text}
  </Link>
);

// shortcut: written with the product, not reviewed by a lawyer yet.
// Each <h2> becomes an entry in the section list on the left (app/legal.tsx).
const BODY: Record<"en" | "ko", { updated: string; body: ReactNode }> = {
  ko: {
    updated: "2026년 12월 31일",
    body: (
      <>
        <h2>1. 목적과 적용 범위</h2>
        <p>
          이 약관은 DuoM이 제공하는 웹사이트, API, 명령줄 도구 <code>duom</code>, 로컬 MCP 게이트웨이 <code>duom-local</code>(이하 모두 &quot;DuoM&quot;)를 쓸 때
          운영자와 이용자 사이의 권리, 의무, 책임을 정해요. 계정이 없어도 DuoM을 쓰면 이 약관이 적용돼요.
        </p>

        <h2>2. 운영자와 연락처</h2>
        <ul>
          <li>운영자: DuoM</li>
          <li>문의: <a href="mailto:studio.mcp.duom@gmail.com" className="text-fg underline">studio.mcp.duom@gmail.com</a> · 신고는 {to("/report", "신고 페이지")}로도 받아요.</li>
        </ul>

        <h2>3. 용어의 뜻</h2>
        <ul>
          <li>
            <strong>항목</strong>: DuoM 목록에 올라 있는 MCP 서버, 에이전트 스킬, 규칙, 스택.
          </li>
          <li>
            <strong>제작자</strong>: 항목을 만들어 공개한 사람이나 단체. DuoM 운영자가 아니에요.
          </li>
          <li>
            <strong>이용자</strong>: DuoM을 쓰는 모든 사람. 계정이 있으면 &quot;회원&quot;이라고도 해요.
          </li>
          <li>
            <strong>위험 신호</strong>: 항목의 메타데이터와 (스킬의 경우) 파일을 자동으로 검사해서 찾은, 주의가 필요할 수 있는 점.
          </li>
          <li>
            <strong>API 키</strong>: 회원이 만들어 API와 CLI에 쓰는 비밀 값.
          </li>
          <li>
            <strong>게이트웨이</strong>: 이용자의 컴퓨터에서 돌아가며, AI 도구가 목록의 MCP 서버를 찾아 내 컴퓨터에서 실행할 수 있게 해 주는 <code>duom-local</code>.
          </li>
        </ul>

        <h2>4. 약관의 효력과 변경</h2>
        <ul>
          <li>시행일: 2026년 12월 5일</li>
          <li>2027년 1월 6일: 베타가 끝난 뒤에도 API 키를 무료로 쓰는 사람을 13번에 추가 (2026년 12월 28일 공지)</li>
          <li>2027년 1월 8일: 직접 올린 프로필 사진에 관한 내용을 11번과 16번에 추가 (2026년 12월 31일 공지)</li>
          <li>
            약관을 바꾸면 시행 7일 전까지 이 페이지와 사이트 공지로 알려요. 이용자에게 불리한 변경은 30일 전까지 알리고, 계정이 있으면 가능한 경우 이메일로도
            알려요.
          </li>
          <li>알릴 때는 무엇이 바뀌는지, 적용일, 동의하지 않을 때 탈퇴하는 방법을 함께 적어요. 바뀐 약관에 동의하지 않으면 시행일 전에 탈퇴할 수 있어요.</li>
          <li>이 약관에 없는 내용은 관계 법령과 일반적인 상관례를 따라요.</li>
        </ul>

        <h2>5. DuoM이 제공하는 것</h2>
        <ul>
          <li>
            <strong>카탈로그</strong>: 공식 MCP 레지스트리에 등록된 MCP 서버와, 오픈 라이선스로 공개된 GitHub 저장소의 스킬, 그리고 DuoM이 만든 규칙과 스택을 모아
            보여 줘요. 목록은 하루 한 번 자동으로 새로 고쳐요.
          </li>
          <li>
            <strong>위험 검사</strong>: 각 항목에 위험 신호가 있는지 자동으로 검사해 보여 줘요.
          </li>
          <li>
            <strong>인기 점수</strong>: GitHub 별 수, 주간 다운로드, 최근 업데이트, 도메인 확인 여부 같은 공개된 숫자로 계산해요. 스킬의 별 수는 그 스킬이 들어 있는
            저장소 전체의 숫자예요.
          </li>
          <li>
            <strong>설치 도구</strong>: 사이트의 설치 명령과 CLI로 항목을 내 AI 도구 설정에 추가할 수 있어요.
          </li>
          <li>
            <strong>번역</strong>: 항목 설명은 기계 번역(Google Gemini)으로 여러 언어로 보여 줄 수 있어요. 번역은 틀릴 수 있고, 원문이 기준이에요.
          </li>
          <li>
            <strong>API</strong>: 카탈로그를 프로그램으로 조회할 수 있어요.
          </li>
        </ul>
        <p>지금 DuoM은 무료예요. 유료 기능은 13조를 따라요.</p>

        <h2>6. 다른 사람이 만든 항목</h2>
        <ul>
          <li>목록의 항목은 DuoM이 만들거나 소유하거나 운영하는 것이 아니에요. 각 항목은 제작자의 것이며, 페이지에 표시된 각자의 라이선스를 따라요.</li>
          <li>DuoM은 항목을 소개하고, 설치할 때 원본 저장소나 패키지에서 받아 오도록 안내해요. 스킬을 설치할 때는 라이선스 파일도 함께 받아요.</li>
          <li>원격(Remote) 서버는 제작자의 서버에서 돌아가요. 그 서버로 보내는 데이터는 제작자의 정책을 따르고, DuoM은 그 코드를 확인할 수 없어요.</li>
          <li>항목을 쓰려면 제작자의 약관이나 라이선스에 따로 동의해야 할 수 있어요. 그 조건을 지키는 것은 이용자의 몫이에요.</li>
        </ul>

        <h2>7. 위험 신호와 점수는 보증이 아니에요</h2>
        <ul>
          <li>위험 신호는 자동 검사의 결과예요. &quot;신호 없음&quot;은 검사에서 아무것도 찾지 못했다는 뜻이지, 안전하다는 뜻이 아니에요.</li>
          <li>MCP 서버는 아직 코드가 아니라 레지스트리 메타데이터를 기준으로 검사해요. 검사는 틀리거나 빠뜨릴 수 있어요.</li>
          <li>인기 점수는 공개된 숫자를 합친 참고 값일 뿐, 품질이나 안전성의 평가가 아니에요.</li>
          <li>설치하는 것을 직접 읽어 보세요. 내 컴퓨터와 계정에서 무엇을 실행할지는 이용자가 결정해요.</li>
          <li>잘못된 신호를 발견하면 {to("/report", "신고 페이지")}로 알려 주세요.</li>
        </ul>

        <h2>8. CLI와 로컬 게이트웨이</h2>
        <ul>
          <li>
            <code>duom</code>과 <code>duom-local</code>은 이용자의 컴퓨터에서 실행돼요. 설치하면 내 AI 도구의 설정 파일이 바뀌거나, 항목의 파일이 내 컴퓨터에 받아져요.
          </li>
          <li>게이트웨이는 MCP 서버를 실행하기 전에 승인을 물어요. 승인한 서버는 내 컴퓨터에서 내 권한으로 실행되니, 무엇을 승인하는지 확인하세요.</li>
          <li>
            게이트웨이에 쓰는 키(예: <code>~/.duom/keys.env</code>)는 내 컴퓨터에 남아 해당 서버를 실행할 때만 쓰이고, DuoM 서버로 보내지 않아요.
          </li>
          <li>CLI와 게이트웨이는 있는 그대로 제공돼요. 중요한 설정 파일은 미리 백업해 두기를 권해요.</li>
        </ul>

        <h2>9. 계정</h2>
        <ul>
          <li>둘러보기와 설치에는 계정이 필요 없어요. API 키 만들기와 아이콘 올리기 같은 기능에는 계정이 필요해요.</li>
          <li>이메일과 비밀번호, 또는 Google·GitHub 계정으로 가입할 수 있어요. 내가 실제로 쓰는 이메일을 적어 주세요.</li>
          <li>계정은 본인만 써야 하고, 남에게 넘기거나 빌려줄 수 없어요.</li>
          <li>남을 사칭하거나, 자동화된 방법으로 계정을 대량으로 만들면 안 돼요.</li>
        </ul>

        <h2>10. 비밀번호, API 키, 요청 한도</h2>
        <ul>
          <li>비밀번호와 API 키는 이용자가 직접 관리해요. 남에게 알려 주거나 공개 저장소, 링크, 스크린샷에 넣지 마세요.</li>
          <li>API 키는 만들 때 한 번만 보여 줘요. DuoM은 키 자체가 아니라 그 해시만 저장하므로, 잃어버리면 새로 만들어야 해요.</li>
          <li>유출이 의심되면 바로 {to("/account/keys", "API 키 페이지")}에서 키를 폐기하거나 비밀번호를 바꾸세요. 내 계정이 도용된 것 같으면 바로 알려 주세요.</li>
          <li>
            API에는 요청 한도가 있어요. 지금은 키 없이 분당 30회, 키를 쓰면 분당 300회예요. 한도는 서비스 상황에 따라 바뀔 수 있고, 바뀌면 문서에 적어요.
          </li>
          <li>내 키로 이루어진 요청은 내가 한 것으로 봐요.</li>
        </ul>

        <h2>11. 이용 규칙</h2>
        <p>다음과 같은 행동은 안 돼요.</p>
        <ul>
          <li>사이트나 API를 망가뜨리거나, 과부하를 주거나, 요청 한도를 우회하는 것 (여러 키나 IP를 돌려 쓰는 것 포함).</li>
          <li>API를 쓰지 않고 사이트를 대량으로 긁어 가는 것, 또는 DuoM의 목록을 그대로 복제해 같은 서비스처럼 내놓는 것.</li>
          <li>DuoM을 통해 악성코드를 퍼뜨리거나, 남의 계정이나 시스템에 허락 없이 접근하는 것.</li>
          <li>제작자나 DuoM 운영자를 사칭하거나, 남의 작품을 내 것처럼 내세우는 것.</li>
          <li>권리가 없는 이미지를 아이콘이나 프로필 사진으로 올리는 것, 또는 남을 해치거나 불법적인 내용을 올리는 것.</li>
          <li>거짓 신고를 되풀이하거나, 신고 기능으로 남을 괴롭히는 것.</li>
          <li>보안 취약점을 찾았다면 공개하기 전에 {to("/report", "신고 페이지")}로 먼저 알려 주세요.</li>
        </ul>

        <h2>11-1. 후기 규칙</h2>
        <ul>
          <li>이메일을 확인한 회원은 항목마다 별점(1~5)과 후기(500자까지)를 하나씩 남기고, 언제든 고치거나 지울 수 있어요. 후기에는 내 이름이 함께 보여요.</li>
          <li>욕설, 혐오 표현, 링크, 광고, 써 보지 않은 거짓 후기, 같은 내용 도배는 안 돼요. 올릴 때 자동으로 검사해서 걸리면 올라가지 않아요. 1시간에 5개까지 쓸 수 있어요.</li>
          <li>후기에는 회원 누구나 답글(500자까지)을 달 수 있고, 답글에도 같은 규칙과 검사가 적용돼요. 1시간에 20개까지 쓸 수 있어요.</li>
          <li>다른 회원의 후기는 <strong>신고</strong>할 수 있어요. 운영자가 신고를 검토해서 후기를 숨길 수 있고, 숨길 때는 사유를 남겨요.</li>
          <li>운영자는 규칙 위반을 확인하기 위해 한 회원이 남긴 후기 전체(숨긴 것 포함)와 정지 기록을 볼 수 있어요.</li>
        </ul>

        <h2>12. 제작자와 아이콘 올리기</h2>
        <ul>
          <li>
            GitHub로 로그인한 이용자는 자신의 GitHub 아이디로 된 서버(<code>io.github.&lt;아이디&gt;/…</code>)의 아이콘을 올리거나 되돌릴 수 있어요.
          </li>
          <li>아이콘을 올리면, 그 이미지를 쓸 권리가 있다는 것을 약속하는 거예요. 권리 침해 신고가 들어오면 아이콘을 내릴 수 있어요.</li>
          <li>올린 이미지는 표시용으로 크기가 바뀌어 저장돼요.</li>
          <li>제작자 계정(내 항목 관리, 도메인 인증 등)은 준비 중이며, 열릴 때 필요한 조건을 따로 알려요.</li>
        </ul>

        <h2>13. 유료 기능</h2>
        <p>지금은 유료 기능이 없어요. 유료 기능이 생기면 가격, 결제, 환불 조건을 담은 별도 약관을 따르고, 시작 전에 알려요. 무료로 쓰던 기능을 말없이 유료로 바꾸지 않아요.</p>
        <p>API 키는 베타 동안 무료예요. 베타가 끝나고 유료가 되더라도, 베타 때 만든 계정은 계속 무료로 써요.</p>

        <h2>14. 신고와 삭제 요청</h2>
        <ul>
          <li>내 항목을 내리고 싶거나, 해롭거나 라이선스를 어기는 항목, 잘못된 위험 신호가 있다면 {to("/report", "신고 페이지")}로 알려 주세요.</li>
          <li>받은 신고는 운영자가 검토해요. 필요하면 항목을 목록과 검색, API에서 숨기고, 상황에 따라 다시 보이게 할 수 있어요.</li>
          <li>공식 레지스트리나 원본 저장소에 있는 항목 자체를 지우는 것은 DuoM이 할 수 없어요. 원본은 그 운영자나 제작자에게 요청해 주세요.</li>
        </ul>

        <h2>15. 이용 제한과 이의 제기</h2>
        <ul>
          <li>이 약관을 어기면 위반 정도에 따라 경고, 기능 제한, 일시 정지, 계정 해지를 할 수 있어요.</li>
          <li>서비스나 다른 이용자를 지키기 위해 급한 경우가 아니면, 제한하기 전에 사유를 알려요.</li>
          <li>
            정지는 7일, 30일, 영구 중 하나예요. 정지된 동안에는 후기를 쓰거나 새 API 키를 만들 수 없고, 그 화면에 정지 사유와 끝나는 날이 보여요. 목록을 보거나
            검색하는 것은 계속할 수 있어요.
          </li>
          <li>모든 정지는 사유, 기간, 처리한 운영자와 함께 기록으로 남고, 해제해도 기록은 지워지지 않아요.</li>
          <li>
            결정에 동의하지 않으면 {to("/report", "신고 페이지")}로 이의를 제기할 수 있고,
            다시 검토해서 답해요.
          </li>
        </ul>

        <h2>16. 콘텐츠와 권리</h2>
        <ul>
          <li>목록의 항목: 각 제작자의 것이에요. 항목의 이름, 설명, 아이콘은 그 항목을 소개하기 위해서만 보여 줘요.</li>
          <li>DuoM이 만든 콘텐츠(사이트 디자인, 로고, 문서, 규칙 템플릿, 스택, 위험 신호 설명)의 권리는 운영자에게 있어요.</li>
          <li>DuoM의 이름과 로고는 운영자의 것이며, 허락 없이 DuoM과 관련된 것처럼 보이게 쓰면 안 돼요.</li>
          <li>
            내가 보낸 콘텐츠(올린 아이콘과 프로필 사진, 신고 내용): 권리는 나에게 있어요. DuoM이 서비스를 운영하는 데 필요한 범위(아이콘과 프로필 사진 표시, 크기 변환, 신고 처리)에서 무상으로
            쓸 수 있게 허락하는 거예요. 아이콘을 되돌리거나 사진을 지우거나 탈퇴하면 이 허락도 끝나요(이미 처리된 신고 기록은 제외).
          </li>
        </ul>

        <h2>17. 개인정보</h2>
        <p>개인정보를 어떻게 다루는지는 {to("/privacy", "개인정보 처리방침")}에 따로 적어 두었어요.</p>

        <h2>18. 탈퇴</h2>
        <p>
          {to("/account", "설정")}에서 언제든 직접 계정을 삭제할 수 있어요. 삭제하면 계정, 로그인 기록, API 키가 바로 지워지고 되돌릴 수 없어요. 그 계정으로 만든 API
          키는 그 즉시 쓸 수 없게 돼요.
        </p>

        <h2>19. 서비스 변경과 중단</h2>
        <ul>
          <li>기능을 바꾸거나 중단하고, 항목을 내릴 수 있어요.</li>
          <li>계정이 있는 이용자에게 큰 영향을 주는 중단은 미리 알려요. 서비스 전체를 끝낼 때도 미리 알려요.</li>
          <li>점검, 장애, 외부 서비스(레지스트리, GitHub, 호스팅 등)의 문제로 잠시 쓸 수 없을 수 있어요.</li>
        </ul>

        <h2>20. 책임의 제한</h2>
        <ul>
          <li>카탈로그의 항목은 다른 사람이 만든 것이라, 항목 자체의 동작으로 생긴 손해는 DuoM에 귀책사유가 없는 한 DuoM이 책임지지 않아요.</li>
          <li>무료로 제공되는 위험 신호, 점수, 번역의 정확성은 보장하지 않아요.</li>
          <li>DuoM의 고의 또는 과실로 생긴 손해는 법령에 따라 책임져요.</li>
          <li>이 조항은 법률상 배제하거나 제한할 수 없는 책임을 줄이지 않아요.</li>
        </ul>

        <h2>21. 분리 가능성</h2>
        <p>이 약관의 일부가 무효가 되거나 집행할 수 없게 되더라도, 나머지 부분은 그대로 효력이 있어요.</p>

        <h2>22. 준거법과 관할</h2>
        <p>이 약관은 대한민국 법을 따르고, 분쟁은 민사소송법에 따른 관할 법원에서 다뤄요.</p>
      </>
    ),
  },
  en: {
    updated: "December 31, 2026",
    body: (
      <>
        <h2>1. Purpose and scope</h2>
        <p>
          These terms set out the rights, duties and responsibilities between the operator and you when you use the DuoM website, API, the command-line tool{" "}
          <code>duom</code> and the local MCP gateway <code>duom-local</code> (together, &quot;DuoM&quot;). They apply whenever you use DuoM, with or without an
          account.
        </p>

        <h2>2. Operator and contact</h2>
        <ul>
          <li>Operator: DuoM</li>
          <li>Contact: <a href="mailto:studio.mcp.duom@gmail.com" className="text-fg underline">studio.mcp.duom@gmail.com</a> · Reports are also taken on the {to("/report", "report page")}.</li>
        </ul>

        <h2>3. Definitions</h2>
        <ul>
          <li>
            <strong>Item</strong>: an MCP server, agent skill, rule or stack listed on DuoM.
          </li>
          <li>
            <strong>Maker</strong>: the person or organization that made and published an item. Not the DuoM operator.
          </li>
          <li>
            <strong>You</strong>: anyone using DuoM. With an account, also &quot;member&quot;.
          </li>
          <li>
            <strong>Risk signal</strong>: a point that may need attention, found by automated checks of an item&apos;s metadata and, for skills, its files.
          </li>
          <li>
            <strong>API key</strong>: a secret a member creates for the API and the CLI.
          </li>
          <li>
            <strong>Gateway</strong>: <code>duom-local</code>, which runs on your computer and lets AI tools find listed MCP servers and run them on your machine.
          </li>
        </ul>

        <h2>4. Effect and changes</h2>
        <ul>
          <li>Effective date: December 5, 2026</li>
          <li>January 6, 2027: section 13 says who keeps using API keys for free after the beta (announced December 28, 2026)</li>
          <li>January 8, 2027: sections 11 and 16 cover profile pictures you upload (announced December 31, 2026)</li>
          <li>
            When we change these terms we announce it on this page and on the site at least 7 days before the change takes effect, or 30 days for changes that
            work against you, and by email where we can if you have an account.
          </li>
          <li>The notice says what changes, when it applies, and how to leave if you don&apos;t agree. If you don&apos;t agree, you can delete your account before then.</li>
          <li>Anything these terms don&apos;t cover follows the applicable law and common commercial practice.</li>
        </ul>

        <h2>5. What DuoM provides</h2>
        <ul>
          <li>
            <strong>Catalog</strong>: MCP servers from the official MCP registry, skills from openly licensed public GitHub repositories, and rules and stacks made
            by DuoM. The list refreshes automatically once a day.
          </li>
          <li>
            <strong>Risk check</strong>: automated checks for risk signals on each item.
          </li>
          <li>
            <strong>Popularity score</strong>: calculated from public numbers such as GitHub stars, weekly downloads, recent updates and domain verification. A
            skill&apos;s stars are those of the whole repository it is in.
          </li>
          <li>
            <strong>Install tools</strong>: the site&apos;s install commands and the CLI add items to your AI tools&apos; settings.
          </li>
          <li>
            <strong>Translation</strong>: item descriptions may be shown in other languages by machine translation (Google Gemini). Translations can be wrong; the
            original text prevails.
          </li>
          <li>
            <strong>API</strong>: programmatic access to the catalog.
          </li>
        </ul>
        <p>DuoM is free today. Paid features are covered by section 13.</p>

        <h2>6. Items made by others</h2>
        <ul>
          <li>Listed items are not made, owned or run by DuoM. Each belongs to its maker and is under its own license, shown on its page.</li>
          <li>DuoM introduces items and points installs at the original repository or package. Skill installs include the license file.</li>
          <li>Remote servers run on their maker&apos;s machines. Data you send to them follows the maker&apos;s policies, and DuoM cannot check their code.</li>
          <li>Using an item may require agreeing to its maker&apos;s terms or license. Keeping to those is up to you.</li>
        </ul>

        <h2>7. Risk signals and scores are not a guarantee</h2>
        <ul>
          <li>Risk signals are the output of automated checks. &quot;No signals&quot; means those checks found nothing, not that an item is safe.</li>
          <li>MCP servers are checked from registry metadata, not yet their code. Checks can be wrong or miss things.</li>
          <li>The popularity score is a reference combining public numbers, not a rating of quality or safety.</li>
          <li>Read what you install. What you run on your computer and with your accounts is your decision.</li>
          <li>If you see a wrong signal, {to("/report", "tell us")}.</li>
        </ul>

        <h2>8. The CLI and the local gateway</h2>
        <ul>
          <li>
            <code>duom</code> and <code>duom-local</code> run on your computer. Installing changes your AI tools&apos; settings files or downloads an item&apos;s files to
            your computer.
          </li>
          <li>The gateway asks for your approval before it starts an MCP server. An approved server runs on your computer with your permissions, so check what you approve.</li>
          <li>
            Keys you give the gateway (e.g. <code>~/.duom/keys.env</code>) stay on your computer, are used only to start the matching server, and are not sent to DuoM&apos;s
            servers.
          </li>
          <li>The CLI and the gateway are provided as they are. We recommend backing up important settings files first.</li>
        </ul>

        <h2>9. Accounts</h2>
        <ul>
          <li>Browsing and installing need no account. Features such as API keys and icon uploads do.</li>
          <li>You can sign up with email and password, or with Google or GitHub. Use an email address you actually use.</li>
          <li>An account is for one person; don&apos;t transfer or lend it.</li>
          <li>Don&apos;t impersonate others or create accounts in bulk by automated means.</li>
        </ul>

        <h2>10. Passwords, API keys and rate limits</h2>
        <ul>
          <li>You look after your password and API keys. Don&apos;t share them or put them in public repositories, links or screenshots.</li>
          <li>An API key is shown once, when created. DuoM stores only its hash, not the key, so a lost key must be replaced.</li>
          <li>If one may have leaked, revoke it on the {to("/account/keys", "API keys page")} or change your password right away, and tell us if your account seems to be in someone else&apos;s hands.</li>
          <li>
            The API has rate limits: currently 30 requests per minute without a key and 300 with one. Limits may change with load; changes are written in the
            docs.
          </li>
          <li>Requests made with your key are treated as made by you.</li>
        </ul>

        <h2>11. Rules</h2>
        <p>Don&apos;t:</p>
        <ul>
          <li>Break, overload or get around the rate limits of the site or API (including rotating keys or IP addresses).</li>
          <li>Scrape the site in bulk instead of using the API, or copy DuoM&apos;s list wholesale to run as the same service.</li>
          <li>Use DuoM to spread malware, or access others&apos; accounts or systems without permission.</li>
          <li>Impersonate a maker or the DuoM operator, or pass off someone else&apos;s work as yours.</li>
          <li>Upload an icon or profile picture you have no right to use, or anything harmful or illegal.</li>
          <li>File false reports repeatedly or use reports to harass others.</li>
          <li>If you find a security hole, please {to("/report", "tell us")} before making it public.</li>
        </ul>

        <h2>11.1 Review rules</h2>
        <ul>
          <li>Members with a confirmed email can leave one rating (1 to 5) and review (up to 500 characters) per item, and edit or delete it at any time. Your name is shown with it.</li>
          <li>No swearing, hate, links, ads, fake reviews of things you haven&apos;t used, or the same text over and over. Reviews are checked automatically when posted and blocked if they break this. Up to 5 reviews an hour.</li>
          <li>Any member can reply to a review (up to 500 characters); replies follow the same rules and checks. Up to 20 replies an hour.</li>
          <li>You can <strong>report</strong> another member&apos;s review. We review reports and may hide a review, noting the reason.</li>
          <li>To check for abuse, admins can see all reviews a member wrote (hidden ones too) and their suspension record.</li>
        </ul>

        <h2>12. Makers and icon uploads</h2>
        <ul>
          <li>
            Users signed in with GitHub can upload or reset the icon of servers under their own GitHub login (<code>io.github.&lt;login&gt;/…</code>).
          </li>
          <li>Uploading an icon means you promise you have the right to use that image. We may remove it if we get an infringement report.</li>
          <li>Uploaded images are resized for display.</li>
          <li>Maker accounts (managing your items, domain verification and more) are on the way; their conditions will be announced when they open.</li>
        </ul>

        <h2>13. Paid features</h2>
        <p>
          There are no paid features today. If any are added, they come with their own terms covering price, payment and refunds, announced before they start.
          Features you use for free won&apos;t silently become paid.
        </p>
        <p>API keys are free during the beta. If they are paid for after it, accounts made during the beta keep using them for free.</p>

        <h2>14. Reports and takedowns</h2>
        <ul>
          <li>If an item is yours and you want it removed, or it is harmful, breaks a license or shows a wrong risk signal, {to("/report", "tell us")}.</li>
          <li>The operator reviews every report. Where needed we hide the item from lists, search and the API, and may show it again later.</li>
          <li>DuoM can&apos;t delete an item from the official registry or its source repository; ask their operators or the maker for that.</li>
        </ul>

        <h2>15. Suspension and appeals</h2>
        <ul>
          <li>If you break these terms we may warn you, limit features, suspend you or close your account, depending on how serious it is.</li>
          <li>Unless it&apos;s urgent to protect the service or other users, we tell you why before we act.</li>
          <li>
            A suspension lasts 7 days, 30 days or for good. While suspended you can&apos;t post reviews or create API keys, and those screens show the reason and the end
            date. You can still browse and search.
          </li>
          <li>Every suspension is recorded with its reason, period and the admin who acted, and the record stays after it is lifted.</li>
          <li>
            If you disagree, you can appeal through the {to("/report", "report page")}, and we
            review it again and reply.
          </li>
        </ul>

        <h2>16. Content and rights</h2>
        <ul>
          <li>Listed items belong to their makers. Their names, descriptions and icons are shown only to introduce them.</li>
          <li>Content DuoM makes (site design, logo, docs, rule templates, stacks, risk signal texts) belongs to the operator.</li>
          <li>The DuoM name and logo belong to the operator; don&apos;t use them to suggest a connection with DuoM without permission.</li>
          <li>
            What you send (icons and profile pictures you upload, report text) stays yours. You let DuoM use it free of charge as far as running the service needs (showing and
            resizing icons and pictures, handling reports). This ends when you reset the icon, delete the picture or delete your account, except for reports already handled.
          </li>
        </ul>

        <h2>17. Privacy</h2>
        <p>How we handle personal data is described in the {to("/privacy", "privacy policy")}.</p>

        <h2>18. Leaving</h2>
        <p>
          You can delete your account yourself any time in {to("/account", "Settings")}. Your account, sessions and API keys are removed at once and can&apos;t be
          restored; keys made with the account stop working immediately.
        </p>

        <h2>19. Changing or stopping the service</h2>
        <ul>
          <li>We may change or stop features and remove items.</li>
          <li>We announce stops that significantly affect account holders in advance. If the whole service ends, we announce that in advance too.</li>
          <li>DuoM may be briefly unavailable for maintenance, outages, or problems at outside services (the registry, GitHub, hosting).</li>
        </ul>

        <h2>20. Limitation of liability</h2>
        <ul>
          <li>Listed items are made by other people, so DuoM is not liable for damage caused by how an item itself behaves unless DuoM is at fault.</li>
          <li>The accuracy of the free risk signals, scores and translations is not guaranteed.</li>
          <li>DuoM is liable as the law provides for damage caused by its own intent or negligence.</li>
          <li>This section does not reduce any liability the law does not allow to be excluded or limited.</li>
        </ul>

        <h2>21. Severability</h2>
        <p>If part of these terms is invalid or unenforceable, the rest stays in effect.</p>

        <h2>22. Governing law and courts</h2>
        <p>These terms are governed by the laws of the Republic of Korea, and disputes go to the court that has jurisdiction under the Korean Civil Procedure Act.</p>
      </>
    ),
  },
};

export default async function TermsPage() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  const b = BODY[lang === "ko" ? "ko" : "en"];
  return (
    <Legal title={t.meta.terms} updated={b.updated} path="/terms">
      {b.body}
    </Legal>
  );
}
