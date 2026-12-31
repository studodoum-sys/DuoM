// "네이버 MCP", "카카오 MCP": which Korean services have an MCP server of their own, for people who search for them in Korean.
// Read on 2026-12-30 at each company's own page or repository: naver.worksmobile.com/blog/works-mcp, developers.naver.com (notices 33400 and 32530),
// kakaocorp.com, open.law.go.kr, openapi.hrdkorea.or.kr/mcp.html, developers.cafe24.com/app/front/mcpserver, apidocs.bithumb.com, and the READMEs of
// koreainvestment, Kiwoom-Securities, portone-io and bootpay. The five commands were run in Claude Code that day.
// shortcut: the checked versions are written by hand; the linked server pages always show the current result.
import type { ReactNode } from "react";
import { Block } from "../docs/parts";
import { out, server, to, type Guide } from "./parts";

const passed = (name: string, text: string, version: string, does: ReactNode) => (
  <li>
    {server(name, text)} {version}: {does}
  </li>
);

export const korea: Guide = {
  slug: "korea-mcp",
  title: "네이버, 카카오 MCP: 공식 서버가 있는 곳과 없는 곳",
  description: "네이버, 카카오, 법령, 자격증, 증권, 쇼핑몰, 한글 문서에 공식 MCP 서버가 있는지 회사 안내에서 확인했어요. 공식이 없으면 DuoM 보안 검증을 통과한 서버를 적었어요.",
  updated: "2026년 12월 31일",
  servers: [
    "kr.or.hrdkorea/mcp",
    "com.cafe24/catalog-mcp",
    "io.github.java-jaydev/naver-mybox-mcp",
    "io.github.sjk4425/ncloud",
    "io.github.groove79/mcp-naver-commerce",
    "io.github.groove79/mcp-coupang",
    "io.github.groove79/mcp-cafe24",
    "io.github.groove79/mcp-public-data",
    "io.github.groove79/mcp-hwp",
    "io.github.98Woonho/korea-transit-mcp",
    "io.github.opendata-kr/narajangteo-bid-mcp",
    "io.github.nukeguys/toss-invest",
    "io.github.sharebook-kr/pykrx-mcp",
    "ai.bootpay/mcp",
  ],
  body: (
    <>
      <p>
        MCP는 클로드 같은 AI에 다른 서비스를 연결하는 방법이에요. 서비스를 만든 곳이 직접 낸 공식 서버가 있으면 그것부터 쓰세요.
      </p>

      <h2>한눈에 보기</h2>
      <p>
        <strong>공식 서버가 있어요</strong>
        <br />
        네이버웍스, 카카오, 법령, 국가자격시험, 한국투자증권, 키움증권, 빗썸, 카페24, 부트페이, 포트원, 토스페이먼츠
      </p>
      <p>
        <strong>공식 서버를 못 찾았어요</strong>
        <br />
        네이버 메일, 네이버 지도, 네이버 검색, 공공데이터포털, 토스증권, 업비트, 스마트스토어, 쿠팡, 한글 문서
      </p>
      <p>
        공식이 없는 곳은 다른 개발자가 만든 서버를 적었어요. &quot;통과&quot;는 옆에 적은 버전이 {to("/ko/docs#risk", "DuoM 보안 검증의 6개 조건")}을 모두 만족했다는 뜻이에요.
      </p>

      <h2>네이버</h2>
      <h3>네이버웍스</h3>
      <p>
        회사 메일, 캘린더, 드라이브, 할 일을 AI에서 찾고 쓸 수 있어요. 회사 관리자가 먼저 켜야 해요({out("https://naver.worksmobile.com/blog/works-mcp/", "네이버웍스 안내")}).
      </p>
      <Block label="Claude Code">claude mcp add --transport http naverworks https://mcp.worksmobile.com/mcp</Block>
      <h3>개인 메일, 마이박스</h3>
      <p>네이버가 아니라 개인 개발자가 만든 서버예요.</p>
      <ul>
        {passed("io.github.mrshinds/naver-mcp", "naver-mcp", "0.8.0", "메일, 캘린더, 지도. 통과했어요. 12월 31일에 나온 0.8.1은 아직 읽지 않았어요.")}
        {passed("io.github.java-jaydev/naver-mybox-mcp", "naver-mybox-mcp", "0.1.0", "마이박스 파일. 통과했어요.")}
        {passed("io.github.sjk4425/ncloud", "ncloud-mcp-server", "3.5.0", "네이버 클라우드 관리. 통과했어요.")}
      </ul>
      <p>
        메일을 연결하는 순서와 블로그가 안 읽히는 이유는 {to("/ko/guides/claude-naver", "네이버 연결하는 법")}에 적었어요.
      </p>
      <h3>네이버 검색은 약관부터 보세요</h3>
      <p>
        네이버 검색 API의 약관은 2026년 9월 7일부터 &quot;데이터를 AI에 입력하거나 학습, 개선, 평가 및 노출 등에 활용하는 행위&quot;를 금지해요({out("https://developers.naver.com/notice/article/33400", "네이버 공지")}). 이 API로 검색 결과를 가져오는 MCP 서버가 많아요. 써도 되는지는 키를 받은 사람이 네이버에 물어보는 것이 정확해요.
      </p>
      <p>
        쇼핑, 책, 전문자료 검색 API는 2026년 7월 31일에 끝났어요({out("https://developers.naver.com/notice/article/32530", "네이버 공지")}). 이 기능을 쓰던 예전 서버는 이제 안 돼요.
      </p>

      <h2>카카오</h2>
      <p>
        카카오는 PlayMCP라는 곳에 도구를 모아 두었어요. 카카오톡 나와의 채팅에 보내기, 내 일정 보기 같은 도구예요.
      </p>
      <ol>
        <li>{out("https://playmcp.kakao.com", "PlayMCP")}에 카카오 계정으로 로그인하고, 쓸 도구를 도구함에 담아요.</li>
        <li>{out("https://claude.ai/directory/34269403-d1cc-468f-8c0d-4bd01e8042c8", "클로드에서 PlayMCP 커넥터 열기")}를 누르고 연결해요.</li>
      </ol>
      <Block label="Claude Code">claude mcp add --transport http playmcp https://playmcp.kakao.com/mcp</Block>
      <p>
        PlayMCP에는 다른 회사와 개인이 만든 도구도 있어요. 담기 전에 만든 곳을 보세요. 카톡 대화 분석과 친구에게 보내기는 {to("/ko/guides/claude-kakaotalk", "카카오톡 연결하는 법")}에 적었어요.
      </p>

      <h2>법령과 공공 정보</h2>
      <h3>법령, 판례, 조례</h3>
      <p>
        법제처가 2026년 11월에 직접 열었어요. 가입도 인증키도 필요 없어요. 클로드 앱, ChatGPT, 제미나이에서는 {to("/ko/guides/claude-law", "법령 MCP 연결하는 법")}을 보세요.
      </p>
      <Block label="Claude Code">claude mcp add --transport http law https://www.law.go.kr/lawmcp</Block>
      <h3>국가자격시험, 해외 취업</h3>
      <p>
        한국산업인력공단이 만들었어요. 시험 일정, 수수료, 합격률을 물어보세요. 가입은 필요 없어요({out("https://openapi.hrdkorea.or.kr/mcp.html", "공단 안내")}).
      </p>
      <Block label="Claude Code">claude mcp add --transport http hrdk https://openapi.hrdkorea.or.kr/mcp</Block>
      <h3>공공데이터포털</h3>
      <p>공식 서버는 못 찾았어요. 아래 서버는 모두 통과했고, 공공데이터포털에서 받은 내 키를 넣어 써요.</p>
      <ul>
        {passed("io.github.groove79/mcp-public-data", "mcp-public-data", "0.1.3", "사업자 상태, 공휴일, 주소, 아파트 실거래가")}
        {passed("io.github.98Woonho/korea-transit-mcp", "korea-transit-mcp", "0.4.0", "버스 정류장과 도착 정보")}
        {passed("io.github.opendata-kr/narajangteo-bid-mcp", "narajangteo-bid-mcp", "0.6.0", "나라장터 입찰 공고")}
      </ul>

      <h2>증권과 코인</h2>
      <p>
        주문까지 되는 서버가 많아요. 모의투자나 조회만 되는 키로 먼저 써 보세요. 연결 방법은 {to("/ko/guides/claude-stock", "클로드 주식 분석 안내")}에 있어요.
      </p>
      <ul>
        <li>{out("https://github.com/koreainvestment/open-trading-api/tree/main/MCP", "한국투자증권")} 공식: 시세, 잔고, 주문.</li>
        <li>{out("https://github.com/Kiwoom-Securities/Kiwoom-REST-API", "키움증권")} 공식: 시세와 계좌. 모의투자가 기본이고, 주문은 따로 켜야 해요.</li>
        <li>{out("https://apidocs.bithumb.com/docs/mcp", "빗썸")} 공식: 시세, 잔고, 주문.</li>
        {passed("io.github.nukeguys/toss-invest", "toss-invest-mcp", "0.5.2", "토스증권. 개인이 만들었고 통과했어요. 주문은 따로 켜야 해요.")}
        {passed("io.github.sharebook-kr/pykrx-mcp", "pykrx-mcp", "0.1.3", "코스피와 코스닥 시세. 개인이 만들었고 통과했어요.")}
      </ul>

      <h2>결제와 쇼핑몰</h2>
      <h3>카페24</h3>
      <p>
        카페24로 만든 모든 쇼핑몰의 상품을 찾아 주는 공식 서버예요. 내 쇼핑몰의 재고나 주문은 관리하지 못해요({out("https://developers.cafe24.com/app/front/mcpserver", "카페24 안내")}).
      </p>
      <Block label="Claude Code">claude mcp add --transport http cafe24 https://mcp-catalog.cafe24.com/api/mcp</Block>
      <h3>결제</h3>
      <ul>
        <li>{server("ai.bootpay/mcp", "부트페이")} 공식: 결제 연동 문서, 알림톡 보내기.</li>
        <li>{out("https://github.com/portone-io/mcp-server", "포트원")} 공식: 연동 문서, 결제와 정산 내역 보기.</li>
        <li>{out("https://docs.tosspayments.com/guides/v2/get-started/llms-guide", "토스페이먼츠")} 공식: 연동 문서만 찾아 줘요.</li>
      </ul>
      <h3>내 쇼핑몰 관리</h3>
      <p>상품, 재고, 주문을 다루는 서버예요. 셋 다 앱몬스터라는 곳이 만들었고, 모두 통과했어요.</p>
      <ul>
        {passed("io.github.groove79/mcp-naver-commerce", "스마트스토어", "0.3.0", "상품, 주문, 문의, 재고")}
        {passed("io.github.groove79/mcp-coupang", "쿠팡 윙", "0.2.0", "상품, 재고, 가격, 발주서")}
        {passed("io.github.groove79/mcp-cafe24", "카페24", "0.2.0", "상품, 재고, 주문, 게시판")}
      </ul>

      <h2>한글 문서</h2>
      <p>한컴의 공식 서버는 못 찾았어요. 개인이 만든 무료 도구로 hwp, hwpx를 읽을 수 있어요.</p>
      <ul>
        <li>
          kordoc: 직접 써 본 결과와 설치 방법은 {to("/ko/guides/claude-hwp", "클로드로 한글 파일 읽는 법")}에 있어요.
        </li>
        {passed("io.github.groove79/mcp-hwp", "mcp-hwp", "0.1.1", "글과 표를 뽑아 줘요. 통과했어요.")}
      </ul>

      <h2>이렇게 확인했어요</h2>
      <ul>
        <li>회사 사이트나 회사 저장소의 안내를 직접 연 곳만 &quot;있어요&quot;라고 적었어요.</li>
        <li>&quot;못 찾았어요&quot;는 없다는 뜻이 아니에요. 알고 계시면 {out("mailto:hello@duom.cloud", "hello@duom.cloud")}로 알려 주세요.</li>
        <li>명령을 적은 다섯 서버는 Claude Code에서 연결해 봤어요. 네이버웍스와 카카오는 로그인 화면 앞까지만 봤어요.</li>
        <li>통과했다고 안전이 보증되는 것은 아니에요. 지금 결과는 서버 이름을 누르면 나와요.</li>
        <li>
          다섯 서버의 DuoM 페이지: {server("kr.go.law/lawmcp", "법제처")}, {server("kr.or.hrdkorea/mcp", "한국산업인력공단")}, {server("com.kakao/playmcp", "카카오")}, {server("com.worksmobile/mcp", "네이버웍스")}, {server("com.cafe24/catalog-mcp", "카페24")}
        </li>
        <li>돈을 받고 넣은 서버는 없어요.</li>
      </ul>
    </>
  ),
};
