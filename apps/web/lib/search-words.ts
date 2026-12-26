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
  뉴스: "news", 논문: "paper", 쇼핑: "shopping", 여행: "travel", 지식: "knowledge", 리액트: "react", 파이썬: "python", 타입스크립트: "typescript",
  // Japanese and Chinese: the everyday words; product names are mostly typed in Latin letters there.
  データベース: "database", ブラウザ: "browser", ブラウザー: "browser", カレンダー: "calendar", メール: "mail", 検索: "search", 画像: "image",
  動画: "video", 翻訳: "translat", 天気: "weather", 地図: "maps", 決済: "payment", ファイル: "file", メモリ: "memory", デザイン: "design",
  数据库: "database", 浏览器: "browser", 日历: "calendar", 邮件: "mail", 邮箱: "mail", 搜索: "search", 图片: "image", 图像: "image",
  视频: "video", 翻译: "translat", 天气: "weather", 地图: "maps", 支付: "payment", 文件: "file", 记忆: "memory", 设计: "design",
};
// Said about every item here, so they narrow nothing: "노션 연결", "slack mcp server".
const FILLER = new Set(["mcp", "server", "servers", "서버", "연결", "연동", "설치", "추천", "사용법", "도구", "サーバー", "接続", "服务器", "连接"]);

export type SearchWord = { text: string; english?: string };

export function searchWords(q: string): SearchWord[] {
  const all = q.normalize("NFC").trim().split(/\s+/).filter(Boolean);
  const kept = all.filter((w) => !FILLER.has(w.toLowerCase()));
  return (kept.length ? kept : all).map((text) => (Object.hasOwn(ENGLISH, text) ? { text, english: ENGLISH[text] } : { text }));
}

// "MCP for Blender" and "MCP Server for MySQL" start with their subject once this is gone. Also used as a Postgres pattern.
export const TITLE_LEAD = "^mcp[ -]+(server[ -]+)?(for )?";

// The same search in English, for comparing with titles.
export const searchPhrase = (q: string) =>
  searchWords(q)
    .map((w) => w.english ?? w.text)
    .join(" ");
