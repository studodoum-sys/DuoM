import Link from "next/link";
import type { ReactNode } from "react";
import { getLang, getT } from "@/lib/i18n/server";
import { Legal } from "@/app/legal";

export async function generateMetadata() {
  return { title: (await getT()).meta.terms };
}

const to = (href: string, text: string) => (
  <Link href={href} className="text-fg underline">
    {text}
  </Link>
);

// shortcut: draft written with the product. Blanks are [[채울 것: …]]; have a lawyer review it before it takes effect.
const BODY: Record<"en" | "ko", { updated: string; body: ReactNode }> = {
  ko: {
    updated: "2026년 12월 5일",
    body: (
      <>
        <h2>1. 이 약관과 운영자</h2>
        <p>이 약관은 DUOM 사이트, API, CLI(이하 &quot;DUOM&quot;)를 쓸 때의 약속이에요.</p>
        <ul>
          <li>운영자: [[채울 것: 운영자 이름(상호), 대표자, 주소, 사업자등록번호, 연락처]]</li>
          <li>시행일: [[채울 것: 시행일]]</li>
          <li>
            약관을 바꾸면 시행 7일 전까지 이 페이지와 사이트 공지로 알려요. 이용자에게 불리한 변경은 30일 전까지 알리고, 계정이 있으면 가능한 경우 이메일로도
            알려요. 알릴 때는 무엇이 바뀌는지, 적용일, 동의하지 않을 때 탈퇴하는 방법을 함께 적어요. 바뀐 약관에 동의하지 않으면 시행일 전에 탈퇴할 수 있어요.
            [[채울 것: 정책 결정 — 이의를 표시하지 않은 경우 동의로 볼지 여부와 그 고지 문구]]
          </li>
        </ul>

        <h2>2. DUOM은 무엇인가요</h2>
        <p>
          DUOM은 다른 사람들이 만든 MCP 서버, 에이전트 스킬, 규칙, 스택을 모은 카탈로그로, 위험 검사와 설치 도구를 제공해요. 목록의 항목은 저희가 만든 것도,
          소유한 것도 아니에요. 각 항목은 저작자의 것이며 페이지에 표시된 각자의 라이선스를 따라요.
        </p>

        <h2>3. 이용 자격</h2>
        <p>둘러보기와 설치에는 계정이 필요 없어요. 계정을 만들 수 있는 나이: [[채울 것: 정책 결정 — 이용 가능 나이]].</p>

        <h2>4. 계정과 보안</h2>
        <ul>
          <li>계정을 만들 때는 내가 쓰는 이메일을 적어 주세요.</li>
          <li>비밀번호와 API 키는 직접 관리해야 해요. 남에게 알려 주지 말고, 유출이 의심되면 바로 비밀번호를 바꾸거나 키를 폐기하세요.</li>
          <li>내 계정이 도용된 것 같으면 {to("/report", "신고 페이지")}로 알려 주세요.</li>
        </ul>

        <h2>5. 탈퇴</h2>
        <p>{to("/account", "설정")}에서 언제든 직접 계정을 삭제할 수 있어요. 삭제하면 계정, 로그인 기록, API 키가 바로 지워지고 되돌릴 수 없어요.</p>

        <h2>6. 위험 신호는 보증이 아니에요</h2>
        <p>
          위험 신호는 메타데이터와 (스킬의 경우) 파일을 자동으로 검사한 결과예요. &quot;신호 없음&quot;은 그 검사에서 아무것도 찾지 못했다는 뜻이지, 안전하다는 뜻이
          아니에요. 설치하는 것을 직접 읽어 보세요. 내 컴퓨터와 계정에서 실행하는 것은 내가 결정해요.
        </p>

        <h2>7. 이용 규칙</h2>
        <ul>
          <li>사이트나 API를 망가뜨리거나, 과부하를 주거나, 요청 한도를 우회하려고 하지 마세요.</li>
          <li>DUOM으로 악성코드를 퍼뜨리거나 남의 작품을 자기 것처럼 내세우지 마세요.</li>
          <li>권리가 없는 이미지를 아이콘으로 올리지 마세요.</li>
        </ul>

        <h2>8. 이용 제한과 이의 제기</h2>
        <p>
          이 약관을 어기면 위반 정도에 따라 경고, 일시 정지, 계정 해지를 할 수 있어요. 급하지 않으면 미리 사유를 알려요. 결정에 동의하지 않으면 통지를 받은
          날부터 [[채울 것: 이의 제기 기간]] 안에 {to("/report", "신고 페이지")}나 [[채울 것: 연락처]]로 이의를 제기할 수 있고, 다시 검토해서 답해요.
        </p>

        <h2>9. 콘텐츠와 권리</h2>
        <ul>
          <li>목록의 항목: 각 저작자의 것이에요. DUOM은 항목을 소개하고, 설치할 때 원본과 라이선스를 함께 전달해요.</li>
          <li>DUOM이 만든 콘텐츠(사이트 디자인, 문서, 규칙 템플릿, 스택, 위험 신호 설명): [[채울 것: DUOM 콘텐츠 라이선스]].</li>
          <li>
            내가 보낸 콘텐츠(올린 아이콘, 신고 내용): 권리는 나에게 있어요. DUOM이 서비스를 운영하는 데 필요한 범위(아이콘 표시, 크기 변환, 신고 처리)에서 무상으로
            쓸 수 있게 허락하는 거예요.
          </li>
        </ul>

        <h2>10. 삭제 요청</h2>
        <p>내 항목을 내리고 싶거나, 해롭거나 라이선스를 어기는 항목이 있다면 {to("/report", "여기로 알려 주세요")}.</p>

        <h2>11. 서비스 변경과 중단</h2>
        <p>기능을 바꾸거나 중단하고 항목을 내릴 수 있어요. 계정이 있는 이용자에게 큰 영향을 주는 중단은 미리 알려요.</p>

        <h2>12. 책임의 제한</h2>
        <p>
          카탈로그의 항목은 다른 사람이 만든 것이라, 그 항목 자체의 동작으로 생긴 손해는 DUOM에 귀책사유가 없는 한 DUOM이 책임지지 않아요. DUOM의 고의
          또는 과실로 생긴 손해는 법령에 따라 책임져요. 이 조항은 법률상 배제하거나 제한할 수 없는 책임을 줄이지 않아요.
        </p>

        <h2>13. 유료 기능</h2>
        <p>지금은 유료 기능이 없어요. 유료 기능이 생기면 그 기능에 대한 별도 약관을 따르고, 시작 전에 알려요.</p>

        <h2>14. 준거법과 관할</h2>
        <p>[[채울 것: 준거법과 관할 법원]]</p>
      </>
    ),
  },
  en: {
    updated: "December 5, 2026",
    body: (
      <>
        <h2>1. These terms and who runs DUOM</h2>
        <p>These terms cover using the DUOM site, API and CLI (&quot;DUOM&quot;).</p>
        <ul>
          <li>Operator: [[채울 것: operator name (company), representative, address, business registration number, contact]]</li>
          <li>Effective date: [[채울 것: effective date]]</li>
          <li>
            When we change these terms we announce it on this page and on the site at least 7 days before the change takes effect, or 30 days for changes
            that work against you, and by email where we can if you have an account. The notice says what changes, when it applies, and how to leave if you don&apos;t agree. If you don&apos;t agree, you can delete your account before then.
            [[채울 것: policy decision — whether not objecting counts as agreeing, and the notice wording]]
          </li>
        </ul>

        <h2>2. What DUOM is</h2>
        <p>
          DUOM is a catalog of MCP servers, agent skills, rules and stacks made by other people, with a risk check and install tools. We did not write the
          listed items and don&apos;t own them. Each one belongs to its authors and is under its own license, shown on its page.
        </p>

        <h2>3. Who can use it</h2>
        <p>Browsing and installing need no account. Minimum age for an account: [[채울 것: policy decision — minimum age]].</p>

        <h2>4. Your account and its security</h2>
        <ul>
          <li>Use an email address you actually use.</li>
          <li>You look after your password and API keys. Don&apos;t share them; if one may have leaked, change the password or revoke the key right away.</li>
          <li>If you think someone else is using your account, {to("/report", "tell us")}.</li>
        </ul>

        <h2>5. Leaving</h2>
        <p>You can delete your account yourself any time in {to("/account", "Settings")}. Your account, sessions and API keys are removed at once; this can&apos;t be undone.</p>

        <h2>6. Risk signals are not a guarantee</h2>
        <p>
          Risk signals come from automated checks of metadata and, for skills, their files. &quot;No signals&quot; means those checks found nothing, not that an
          item is safe. Read what you install. What you run on your computer and with your accounts is your decision.
        </p>

        <h2>7. Rules</h2>
        <ul>
          <li>Don&apos;t try to break, overload or get around the rate limits of the site or the API.</li>
          <li>Don&apos;t use DUOM to spread malware or to pass off someone else&apos;s work as yours.</li>
          <li>Don&apos;t upload an icon you have no right to use.</li>
        </ul>

        <h2>8. Suspension and appeals</h2>
        <p>
          If you break these terms we may warn you, suspend you or close your account, depending on how serious it is. Unless it&apos;s urgent we tell you why
          first. If you disagree, you can appeal within [[채울 것: appeal period]] of being told, through the {to("/report", "report page")} or [[채울 것: contact]],
          and we review it again and reply.
        </p>

        <h2>9. Content and rights</h2>
        <ul>
          <li>Listed items belong to their authors. DUOM introduces them and passes on the source and license when you install.</li>
          <li>Content DUOM makes (site design, docs, rule templates, stacks, risk signal texts): [[채울 것: DUOM content license]].</li>
          <li>
            What you send (icons you upload, report text) stays yours. You let DUOM use it free of charge as far as running the service needs (showing and
            resizing icons, handling reports).
          </li>
        </ul>

        <h2>10. Takedowns</h2>
        <p>If an item is yours and you want it removed, or it is harmful or breaks a license, {to("/report", "tell us here")}.</p>

        <h2>11. Changing or stopping the service</h2>
        <p>We may change or stop features and remove items. We announce stops that significantly affect account holders in advance.</p>

        <h2>12. Limitation of liability</h2>
        <p>
          Listed items are made by other people, so DUOM is not liable for damage caused by how an item itself behaves unless DUOM is at fault. DUOM is
          liable as the law provides for damage caused by its own intent or negligence. This section does not reduce any liability the law does not allow to be
          excluded or limited.
        </p>

        <h2>13. Paid features</h2>
        <p>There are no paid features today. If any are added, they come with their own terms, announced before they start.</p>

        <h2>14. Governing law and courts</h2>
        <p>[[채울 것: governing law and competent court]]</p>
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
