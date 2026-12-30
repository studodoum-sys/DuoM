import { nameText, wordPattern } from "./topics.ts";

// How Koreans write product names in a search ("피그마 mcp 연결"): the catalog only has "Figma", so Google had nothing to match.
// Only names Google's own suggestions show people typing with "mcp" (2026-12-26). `words` as in topics.ts.
const NAMES: [ko: string, words: string, not?: string][] = [
  ["피그마", "figma"], ["노션", "notion"], ["옵시디언", "obsidian"], ["블렌더", "blender"], ["깃허브", "github"], ["깃랩", "gitlab"],
  ["슬랙", "slack"], ["지라", "jira"], ["컨플루언스", "confluence"], ["디스코드", "discord"], ["텔레그램", "telegram"],
  ["카카오톡", "kakao ?talk"], ["카카오", "kakao", "kakao ?talk"], ["네이버웍스", "naver ?works"], ["네이버", "naver", "naver ?works"], ["법령", "korean? law"], ["토스", "toss|tossinvest|toss ?payments", "coin"], ["쿠팡", "coupang"], ["한글", "hwpx?"],
  ["구글 드라이브", "google ?drive|gdrive"], ["구글 시트", "google ?sheets?|gsheets?"], ["구글 캘린더", "google ?calendar|gcal"], ["지메일", "gmail"],
  ["유튜브", "youtube"], ["인스타그램", "instagram"], ["링크드인", "linkedin"], ["스포티파이", "spotify"], ["메타 광고", "(meta|facebook) ?ads?"],
  ["엑셀", "excel|xlsx"], ["파워포인트", "powerpoint|pptx"], ["아웃룩", "outlook"], ["팀즈", "(microsoft|ms) ?teams"],
  ["포토샵", "photoshop"], ["일러스트레이터", "illustrator"], ["인디자인", "indesign"], ["프리미어 프로", "premiere( pro)?"], ["애프터이펙트", "after ?effects"], ["다빈치 리졸브", "davinci( resolve)?"], ["캔바", "canva"],
  ["유니티", "unity", "unity catalog"], ["언리얼", "unreal"], ["로블록스", "roblox"], ["고도", "godot"], ["라이노", "rhino"], ["스케치업", "sketchup"], ["오토캐드", "autocad", "no autocad"], ["솔리드웍스", "solidworks"], ["퓨전 360", "fusion ?360"],
  ["플레이라이트", "playwright"], ["크롬", "chrome"], ["도커", "docker"], ["쿠버네티스", "kubernetes|k8s"], ["수파베이스", "supabase"], ["파이어베이스", "firebase"], ["버셀", "vercel"], ["클라우드플레어", "cloudflare"],
  ["오라클", "oracle ?(cloud|db|database|sql|apex)"], ["빅쿼리", "bigquery"], ["스노우플레이크", "snowflake"], ["태블로", "tableau"], ["그라파나", "grafana"], ["센트리", "sentry"], ["젠킨스", "jenkins"], ["안드로이드 스튜디오", "android ?studio"],
  ["리니어", "linear", "linear (programming|algebra|regression)"], ["트렐로", "trello"], ["아사나", "asana"], ["미로", "miro"], ["드롭박스", "dropbox"], ["재피어", "zapier"],
  ["세일즈포스", "salesforce"], ["쇼피파이", "shopify"], ["워드프레스", "wordpress"], ["퍼플렉시티", "perplexity"], ["홈어시스턴트", "home ?assistant"],
];

const inText = (text: string) => NAMES.filter(([, words, not]) => new RegExp(wordPattern(words)).test(text) && !(not && new RegExp(not).test(text))).map(([ko]) => ko);

// The Korean name of the one product a server is for, unless its own title already says it. A server for several ("MCP for
// Unity, Unreal and Godot") is for the one in its name, if there is one.
export function koName(name: string, title: string): string | undefined {
  const all = inText(nameText(name, title));
  const [ko, more] = all.length > 1 ? inText(nameText(name, "")) : all;
  return ko && !more && !title.includes(ko) ? ko : undefined;
}

// A server's title in Korean search results: what people type first, the server's own name after it.
export const koTitle = (ko: string, title: string, installs: boolean) => `${ko} MCP${installs ? " 연결 방법" : ""}: ${title} 안전한가요?`;
