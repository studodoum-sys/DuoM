// Names and descriptions in the catalog are English, so "노션" found nothing. A search is split into words, and a word
// written in Korean, Japanese or Chinese also stands for the English one listed here.
// shortcut: a hand-kept list, so a product missing here is only found through its translated description; add words as
// searches with no result show up.
const ENGLISH: Record<string, string> = {
  노션: "notion", 슬랙: "slack", 깃허브: "github", 깃헙: "github", 깃랩: "gitlab", 깃: "git", 지라: "jira", 컨플루언스: "confluence",
  리니어: "linear", 피그마: "figma", 옵시디언: "obsidian", 디스코드: "discord", 텔레그램: "telegram", 트렐로: "trello", 아사나: "asana",
  구글: "google", 지메일: "gmail", 드라이브: "drive", 시트: "sheets", 스프레드시트: "sheets", 유튜브: "youtube", 트위터: "twitter",
  인스타그램: "instagram", 링크드인: "linkedin", 레딧: "reddit", 스포티파이: "spotify", 카카오: "kakao", 카카오톡: "kakao", 네이버: "naver",
  스트라이프: "stripe", 쇼피파이: "shopify", 허브스팟: "hubspot", 세일즈포스: "salesforce", 워드프레스: "wordpress", 센트리: "sentry",
  그라파나: "grafana", 수파베이스: "supabase", 슈퍼베이스: "supabase", 파이어베이스: "firebase", 버셀: "vercel", 클라우드플레어: "cloudflare",
  도커: "docker", 쿠버네티스: "kubernetes", 포스트그레스: "postgres", 몽고디비: "mongodb", 레디스: "redis", 애저: "azure", 블렌더: "blender",
  유니티: "unity", 플레이라이트: "playwright", 셀레니움: "selenium", 크롬: "chrome", 엑셀: "excel", 워드: "word", 파워포인트: "powerpoint",
  데이터베이스: "database", 디비: "database", 브라우저: "browser", 캘린더: "calendar", 달력: "calendar", 일정: "calendar", 이메일: "email", 메일: "mail",
  검색: "search", 크롤링: "crawl", 스크래핑: "scrap", 번역: "translat", 날씨: "weather", 지도: "maps", 이미지: "image", 사진: "image",
  영상: "video", 동영상: "video", 음악: "music", 음성: "voice", 문서: "document", 파일: "file", 메모리: "memory", 기억: "memory", 결제: "payment",
  주식: "stock", 금융: "financ", 암호화폐: "crypto", 보안: "security", 테스트: "test", 디자인: "design", 배포: "deploy", 부동산: "real estate",
  웹: "web", 인터넷: "web", 웹사이트: "website", 홈페이지: "website", 피피티: "ppt", 발표: "presentation", 프레젠테이션: "presentation", 슬라이드: "slide",
  "할 일": "todo", 할일: "todo", 메모: "note", 노트: "note", 회의: "meeting", 회의록: "meeting", 화면: "screen", 캡처: "screenshot", 스크린샷: "screenshot",
  블로그: "blog", 맛집: "restaurant", 한글: "hwp", 인스타: "instagram", 카카오맵: "kakao map", 쿠팡: "coupang", 티스토리: "tistory", 토스: "toss",
  카톡: "kakao", 기차표: "train ticket", 공부: "study", "영어 공부": "language learn",
  캔바: "canva", 포토샵: "photoshop", 일러스트레이터: "illustrator", 프리미어: "premiere", 언리얼: "unreal", 로블록스: "roblox", 고도: "godot", 스케치업: "sketchup",
  오토캐드: "autocad", 솔리드웍스: "solidworks", 아웃룩: "outlook", 팀즈: "teams", 원드라이브: "onedrive", 드롭박스: "dropbox", 미로: "miro", 재피어: "zapier",
  오라클: "oracle", 빅쿼리: "bigquery", 스노우플레이크: "snowflake", 태블로: "tableau", 젠킨스: "jenkins", 퍼플렉시티: "perplexity", 투두이스트: "todoist",
  뉴스: "news", 논문: "paper", 쇼핑: "shopping", 여행: "travel", 지식: "knowledge", 리액트: "react", 파이썬: "python", 타입스크립트: "typescript",
  // Japanese and Chinese: the everyday words; product names are mostly typed in Latin letters there.
  データベース: "database", ブラウザ: "browser", ブラウザー: "browser", カレンダー: "calendar", メール: "mail", 検索: "search", 画像: "image",
  動画: "video", 翻訳: "translat", 天気: "weather", 地図: "maps", 決済: "payment", ファイル: "file", メモリ: "memory", デザイン: "design",
  ブラウザ自動化: "browser automation", メモ: "note", ノート: "note", 会議: "meeting", 議事録: "meeting", タスク: "todo",
  数据库: "database", 浏览器: "browser", 日历: "calendar", 邮件: "mail", 邮箱: "mail", 搜索: "search", 图片: "image", 图像: "image",
  视频: "video", 翻译: "translat", 天气: "weather", 地图: "maps", 支付: "payment", 文件: "file", 记忆: "memory", 设计: "design",
  浏览器自动化: "browser automation", 笔记: "note", 会议: "meeting", 会议记录: "meeting", 待办: "todo", 待办事项: "todo",
};
// Said about every item here, so they narrow nothing: "노션 연결", "slack mcp server".
const FILLER = new Set(["mcp", "server", "servers", "서버", "연결", "연동", "설치", "추천", "인기", "사용법", "도구", "サーバー", "接続", "服务器", "连接"]);
// These fit every item too, but are part of names ("AI Studio", "Best Buy"), so they only count when nothing else is asked.
const VAGUE = new Set([...FILLER, "ai", "best"]);
// What one wants to do with the thing named before it. No description says it that way.
const DOING = new Set(["만들기", "그리기", "만들어", "만들어줘", "보내기", "글쓰기", "쓰기", "읽기", "찾기", "정리"]);
// A second word that adds nothing to these first ones: "한글 파일", "엑셀 자동화", "일정 관리". ("고객 관리" is another thing than "고객".)
const TWICE = /(?<![^ ])(?:(한글|엑셀|워드|파워포인트|피피티|ppt|pdf|hwp|csv|발표|회의|브라우저) ?(?:파일|문서|자료|자동화)|(일정|할 ?일|메모|노트|회의|파일|문서) ?(?:관리|정리|작성))(?= |$)/gi;

// Broad searches, and the servers picked by hand on /start and /connectors that go first: their own words often miss the search
// (Playwright's say nothing about browser automation) and strangers' servers came before Notion for "메모".
export const FIRST: [asked: string, names: string[]][] = [
  ["브라우저|웹 브라우저|browser|browsers|web browser|browser automation|ブラウザ|ブラウザー|ブラウザ自動化|ブラウザー自動化|浏览器|浏览器自动化", ["io.github.microsoft/playwright-mcp"]],
  ["메모|노트|필기|notes|note|note taking|メモ|ノート|笔记", ["com.notion/mcp", "io.github.MarkusPfundstein/mcp-obsidian"]],
  ["할 일|할일|투두|todo|to-do|to do|todo list|to-do list|tasks|タスク|待办|待办事项", ["net.todoist/mcp", "com.asana/mcp"]],
  ["그림|그림 그리기|draw|drawing|お絵かき|画图|绘图", ["io.github.excalidraw/excalidraw-mcp", "io.github.tldraw/tldraw", "io.github.miroapp/mcp-server"]],
  ["디자인|design|デザイン|设计", ["com.figma.mcp/mcp", "com.canva.mcp/mcp"]],
  ["회의|회의록|meeting|meetings|meeting notes|会議|議事録|会议|会议记录", ["ai.fireflies/fireflies", "io.github.zoom/zoom-workspace"]],
  ["코딩|개발|프로그래밍|coding|programming|プログラミング|编程", ["io.github.upstash/context7", "io.github.github/github-mcp-server"]],
  ["게임 만들기|게임 개발|game development|make games|ゲーム開発|游戏开发", ["io.github.CoplayDev/unity-mcp", "io.github.Coding-Solo/godot-mcp"]],
  ["영상 편집|동영상 편집|video editing|動画編集|视频剪辑", ["io.github.samuelgursky/davinci-resolve-mcp"]],
  ["음악 만들기|작곡|make music|music production|作曲|音乐制作", ["io.github.ahujasid/ableton-mcp"]],
  ["웹사이트 만들기|홈페이지 만들기|앱 만들기|make a website|website builder|app builder", ["dev.lovable/mcp"]],
  ["자동화|업무 자동화|automation|workflow automation|業務自動化|自动化", ["io.github.czlonkowski/n8n-mcp", "com.zapier/mcp"]],
  ["법령|법률|법제처|판례|조례|한국 법령|국가법령정보센터|korean law", ["kr.go.law/lawmcp"]],
  ["자격증|자격증 시험|국가자격증|기사 시험", ["kr.or.hrdkorea/mcp"]],
];

export type SearchWord = { text: string; english?: string };

const without = (words: string[], drop: Set<string>) => {
  const kept = words.filter((w) => !drop.has(w.toLowerCase()));
  return kept.length ? kept : words;
};
// "할 일" (to-do) is written as two words.
const typed = (q: string): string[] => q.normalize("NFC").trim().replace(/\s+/g, " ").replace(TWICE, "$1$2").match(/(?:할 일|영어 공부)(?= |$)|\S+/g) ?? [];
const split = (q: string) => without(typed(q), FILLER);

// "mcp", "MCP 서버 추천": every server fits, so the plain list is the answer.
export const saysNothing = (q: string) => typed(q).every((w) => VAGUE.has(w.toLowerCase()));

export const searchWords = (q: string): SearchWord[] => without(split(q), DOING).map((text) => (Object.hasOwn(ENGLISH, text) ? { text, english: ENGLISH[text] } : { text }));

export function firstPicks(q: string): string[] {
  const asked = split(q).join(" ").toLowerCase();
  return FIRST.find(([words]) => words.split("|").includes(asked))?.[1] ?? [];
}

// For ILIKE. The index (items_search_trgm) holds pieces of three characters, with two blanks before each word and one after: "%메모%" has none
// of them and read every row (10 to 20 seconds), "% 메모%" and "%메모 %" have.
// shortcut: a word this short is not found in the middle of another one ("sandbox" for "db": good; a Chinese or Japanese sentence: only its translation is).
const BEFORE = [" ", "-", "/", "(", "[", "."];
const AFTER = [" ", "-", "/", ")", "]", ".", ",", ":"];
export function likePatterns(word: string): string[] {
  const w = word.replace(/[\\%_]/g, "\\$&");
  const letters = [...word].length;
  if (letters > 2) return [`%${w}%`];
  const starts = [`${w}%`, ...BEFORE.map((c) => `%${c}${w}%`)];
  return letters === 2 ? [...starts, `%${w}`, ...AFTER.map((c) => `%${w}${c}%`)] : starts;
}

// "MCP for Blender" and "MCP Server for MySQL" start with their subject once this is gone. Also used as a Postgres pattern.
export const TITLE_LEAD = "^mcp[ -]+(server[ -]+)?(for )?";

// The same search in English, for comparing with titles.
export const searchPhrase = (q: string) =>
  searchWords(q)
    .map((w) => w.english ?? w.text)
    .join(" ");
