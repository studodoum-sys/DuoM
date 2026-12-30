// /ko/v (short address duom.cloud/v): the tools of each Korean Short on youtube.com/@DuoM-mcp. Nobody can press a link in a
// Short, so a video says this address instead. Korean only, like the videos.
// shortcut: a hand-kept list, newest first; add a video here when it is uploaded.
export type Video = { id: string; title: string; tools: string[] };

// alone: something has to be typed into its command, so it stays out of the one command that installs a whole video.
export const TOOLS: Record<string, { why: string; needs?: string; alone?: true }> = {
  "io.github.getagentseal/codeburn": { why: "토큰을 어디에 많이 썼는지 보여 줘요." },
  "io.github.chrisryugj/kordoc": { why: "한글 파일과 PDF를 AI가 읽기 쉽게 바꿔 줘요." },
  "skill/mattpocock/skills/handoff": { why: "긴 대화를 메모로 정리해서 새 대화로 넘겨요." },
  "com.getcheapgames/getcheapgames": { why: "여러 가게의 게임 가격을 비교해요." },
  "app.classactionhero/game-deals": { why: "지금 게임 가격이 역대 최저가와 얼마나 다른지 알려 줘요." },
  "io.github.Grinv/steam-games-mcp": { why: "스팀 게임의 가격과 정보를 찾아요." },
  "com.trivago.mcp/mcp": { why: "원하는 날짜의 호텔 가격을 비교해요." },
  "ai.autonomad/travel": { why: "비행기와 숙소를 찾아요." },
  "io.github.shift7667/cheapest-esim": { why: "여행 e심 가격을 가게별로 비교해요." },
  "io.github.chrisryugj/korean-law-mcp": { why: "한국 법 조문을 원문 그대로 찾아요." },
  "skill/anthropics/skills/slack-gif-creator": { why: "말로 설명하면 움짤을 만들어요.", needs: "Python" },
  "io.github.ChromeDevTools/chrome-devtools-mcp": { why: "홈페이지를 직접 열어 보고 왜 느린지 찾아요.", needs: "Chrome" },
  "io.github.JCodesMore/youtube-for-ai-agents": { why: "유튜브 영상의 대본을 읽고 정리해요." },
  "skill/anthropics/skills/frontend-design": { why: "비슷비슷한 디자인 대신 주제에 맞는 홈페이지를 만들게 해요." },
  "skill/mattpocock/skills/grill-me": { why: "계획을 쓰기 전에 빠진 것부터 물어봐요." },
  "io.github.modelcontextprotocol/server-filesystem": { why: "내가 정한 폴더의 파일을 정리해요.", needs: "정리할 폴더 주소", alone: true },
  "com.badakga/coupang-price-history": { why: "쿠팡 상품의 지난 가격을 보여 줘요." },
  "com.imaseoul/seoul": { why: "인천공항과 김포공항의 출국장 줄을 알려 줘요." },
  "io.github.microsoft/playwright-mcp": { why: "브라우저를 열고 직접 눌러 보면서 틀린 곳을 찾아요." },
  "skill/janestreet/agent_skills/socratic-tutor": { why: "답 대신 질문으로 가르쳐요." },
  "io.github.excalidraw/excalidraw-mcp": { why: "말로 설명하면 손그림을 그려요." },
  "io.github.ahujasid/mcp-for-blender": { why: "말로 부탁하면 블렌더에서 3D를 만들어요.", needs: "블렌더와 애드온 (무료)" },
  "io.github.linxule/mcp-music-studio": { why: "원하는 분위기를 말하면 음악을 만들어 들려줘요." },
};

export const VIDEOS: Video[] = [
  { id: "CHGcQnVWYy8", title: "스팀 겨울 세일, 지금 다 사도 될까요?", tools: ["com.getcheapgames/getcheapgames", "app.classactionhero/game-deals", "io.github.Grinv/steam-games-mcp"] },
  { id: "rMynP7vAfEk", title: "설 연휴 오사카 3박 4일, 전부 얼마일까요?", tools: ["ai.autonomad/travel", "com.trivago.mcp/mcp", "io.github.shift7667/cheapest-esim"] },
  { id: "1IQBZzgj8AU", title: "클로드 한도 벌써 끝? 이 무료 도구 3개부터 붙이세요", tools: ["io.github.getagentseal/codeburn", "io.github.chrisryugj/kordoc", "skill/mattpocock/skills/handoff"] },
  { id: "O3iFCiNByIA", title: "헬스장 환불 안 된대요? 클로드에 이 3개부터 붙이세요", tools: ["io.github.chrisryugj/korean-law-mcp", "com.trivago.mcp/mcp", "skill/anthropics/skills/slack-gif-creator"] },
  { id: "SDfbtdpgLhM", title: "이 홈페이지, 영상이 끝나야 다 떠요", tools: ["io.github.ChromeDevTools/chrome-devtools-mcp"] },
  { id: "c8B8l668gno", title: "클로드에 이거 안 붙였어요? 무료 스킬·MCP 4개", tools: ["io.github.JCodesMore/youtube-for-ai-agents", "skill/anthropics/skills/frontend-design", "skill/mattpocock/skills/grill-me", "io.github.modelcontextprotocol/server-filesystem"] },
  { id: "DWXkpvkJYsw", title: "한국인이면 클로드에 꼭 붙이세요, 무료 도구 4개", tools: ["io.github.chrisryugj/kordoc", "com.badakga/coupang-price-history", "io.github.shift7667/cheapest-esim", "com.imaseoul/seoul"] },
  { id: "jsXtCjBTR9s", title: "클로드에 꼭 붙일 무료 도구 5개", tools: ["io.github.microsoft/playwright-mcp", "skill/janestreet/agent_skills/socratic-tutor", "io.github.excalidraw/excalidraw-mcp", "io.github.ChromeDevTools/chrome-devtools-mcp", "io.github.ahujasid/mcp-for-blender"] },
  { id: "4Xvyo835po0", title: "일본 e심 얼마 냈어요?", tools: ["io.github.shift7667/cheapest-esim"] },
  { id: "OSxtha-yLCY", title: "쿠팡 에어랩, 어제 샀으면 11만 원 아꼈어요", tools: ["com.badakga/coupang-price-history"] },
  { id: "yCqJcwRE2dw", title: "망했을 때 잃어도 되는 돈은?", tools: ["skill/mattpocock/skills/grill-me", "skill/anthropics/skills/frontend-design", "io.github.microsoft/playwright-mcp"] },
  { id: "JQj88udysB4", title: "지금 이 음악, 클로드가 만들었어요", tools: ["io.github.linxule/mcp-music-studio"] },
  { id: "fF2tZWd7nm0", title: "클로드가 만든 홈페이지는 왜 자꾸 베이지색일까?", tools: ["skill/anthropics/skills/frontend-design"] },
  { id: "I7SgphkWH24", title: "인천공항 줄, 지금 몇 분?", tools: ["com.imaseoul/seoul"] },
  { id: "EaTjssJFjq4", title: "평면도 한 장으로 3D 집 짓기", tools: ["io.github.ahujasid/mcp-for-blender"] },
  { id: "ITlDZin24A0", title: "클로드에 이 세 가지만 붙이세요", tools: ["io.github.JCodesMore/youtube-for-ai-agents", "io.github.chrisryugj/kordoc", "io.github.chrisryugj/korean-law-mcp"] },
  { id: "_rfXSrap-cY", title: "한글 파일 읽혔더니 만 원 더 내래요", tools: ["io.github.chrisryugj/kordoc"] },
];
