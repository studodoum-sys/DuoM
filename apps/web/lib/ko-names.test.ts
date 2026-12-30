import assert from "node:assert/strict";
import { test } from "node:test";
import { linkPath } from "./i18n/config.ts";
import { koName, koTitle } from "./ko-names.ts";

test("a server gets the Korean name people search with", () => {
  assert.equal(koName("com.figma.mcp/mcp", "Figma MCP Server"), "피그마");
  assert.equal(koName("io.github.ahujasid/blender-mcp", "MCP for Blender"), "블렌더");
  assert.equal(koName("io.github.x/aftereffects-mcp-imt", "AE bridge"), "애프터이펙트");
  assert.equal(koName("io.github.x/kakaotalk", "KakaoTalk"), "카카오톡"); // not 카카오
  assert.equal(koName("com.worksmobile/mcp", "NAVER WORKS"), "네이버웍스"); // not 네이버
  assert.equal(koName("kr.go.law/lawmcp", "Korean Law"), "법령");
  assert.equal(koName("io.github.figma-fan/notes", "Notes"), undefined); // the maker's name is not the product
  assert.equal(koName("io.github.x/unity-catalog", "Unity Catalog"), undefined);
  assert.equal(koName("io.github.x/Unity-MCP", "MCP for Unity, Unreal and Godot"), "유니티"); // several: the one in its name
  assert.equal(koName("io.github.x/hermoso", "Ads for Instagram, YouTube and LinkedIn"), undefined);
  assert.equal(koName("io.github.x/pow", "PoW Oracle"), undefined);
  assert.equal(koName("io.github.x/naver-search", "네이버 검색"), undefined); // the title says it already
  assert.equal(koTitle("피그마", "Figma MCP Server", true), "피그마 MCP 연결 방법: Figma MCP Server 안전한가요?");
});

test("links on a Korean page keep the reader, and Google, on Korean addresses", () => {
  assert.equal(linkPath("/servers/a/b", "ko"), "/ko/servers/a/b");
  assert.equal(linkPath("/?type=mcp", "ko"), "/ko?type=mcp");
  assert.equal(linkPath("/", "ko"), "/ko");
  assert.equal(linkPath("/ko/guides", "ko"), "/ko/guides");
  assert.equal(linkPath("/ko?type=mcp", "ko"), "/ko?type=mcp");
  assert.equal(linkPath("https://x.com/a", "ko"), "https://x.com/a");
  assert.equal(linkPath("/servers/a/b", "ja"), "/servers/a/b");
  assert.equal(linkPath("/servers/a/b", "en"), "/servers/a/b");
});
