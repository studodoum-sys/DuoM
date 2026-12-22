<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/duom-wordmark-dark.png" />
    <img src="docs/images/duom-wordmark-light.png" alt="DuoM" width="200" />
  </picture>
</p>

<h3 align="center">찾고, 확인하고, 설치하세요.</h3>

<p align="center">
  MCP 서버, 에이전트 스킬, 스택, 규칙을 한곳에서 찾아요.<br />
  설치하기 전에 위험 신호를 확인하고, AI 에이전트가 직접 찾아 쓰게 할 수도 있어요.
</p>

<p align="center">
  <a href="https://duom.cloud/ko"><img src="https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square" alt="Website" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads" alt="npm downloads" /></a>
  <a href="https://github.com/studodoum-sys/DuoM/stargazers"><img src="https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github" alt="GitHub stars" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square" alt="License: AGPL-3.0" /></a>
  <a href="https://duom.cloud/ko/docs#agents"><img src="https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square" alt="MCP: remote + local" /></a>
  <a href="https://mcpservers.org/servers/studodoum-sys/duom"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org" height="20" /></a>
  <a href="https://duom.cloud/servers/io.github.studodoum-sys/duom"><img src="https://duom.cloud/badge/io.github.studodoum-sys/duom" alt="DuoM risk signals" height="20" /></a>
  <a href="https://x.com/official_duom"><img src="https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x" alt="Follow on X" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <strong>한국어</strong> · <a href="README.ja.md">日本語</a> · <a href="README.zh.md">中文</a>
</p>

<p align="center"><sub>DuoM이 도움이 됐다면 Star를 눌러 주세요. 다른 사람들이 DuoM을 찾는 데 도움이 돼요.</sub></p>

<p align="center">
  <img src="docs/images/duom-demo-ko.gif" alt="DuoM 데모: 검색, 위험 신호 확인, 명령 한 줄 설치" width="720" />
</p>

---

## DuoM은 무엇인가요?

Claude Code, Cursor, Codex 같은 AI 코딩 에이전트는 추가 도구를 넣어 주면 할 수 있는 일이 늘어나요. 이런 도구는 수만 개나 있고, 그중에는 위험한 것도 있어요. **DuoM은 이 도구들을 찾고, 확인하고, 안전하게 설치하도록 도와줘요.**

**이런 점이 불편했어요**
- 도구가 너무 많고 여러 사이트에 흩어져 있어요.
- 어떤 게 위험한지 알기 어려워요.
- 설치하려면 설정 파일을 직접 고쳐야 해요.

**DuoM이 하는 일**
1. **찾기:** 모든 도구를 한곳에서 검색해요.
2. **확인하기:** 설치하기 전에 위험 신호를 보여 줘요.
3. **설치하기:** 명령 한 줄로 알맞은 자리에 넣고, 원래 파일은 백업해요.

## 10초 만에 써 보기

- **설치 없이:** [duom.cloud/ko](https://duom.cloud/ko)에서 검색해 보세요.
- **터미널에서** Claude Code에 Playwright 브라우저 도구를 넣어 보세요.
  ```bash
  npx @duom/cli add io.github.microsoft/playwright-mcp --client claude-code
  ```
- **이미 쓰는 서버가 있다면** `npx @duom/cli audit`로 AI 도구에 있는 MCP 서버의 위험 신호와 알려진 취약점을 확인해요. 아무것도 바꾸지 않아요. 터미널 없이 하려면 https://duom.cloud/ko/check 에서 설정 파일을 열거나 붙여 넣으세요.
- **업데이트하기 전이라면** `npx @duom/cli diff tavily-mcp@0.2.9`로 그 버전 이후 코드에서 달라진 점을 확인해요. 새로 접속하는 주소, 실행하는 프로그램, 파일, 기능과 기능 설명을 보여 줘요. https://duom.cloud/ko/compare 에서도 볼 수 있어요.
- **이제 설치하려는 서버라면** 그 페이지에 있는 명령 앞에 `npx @duom/cli check`를 붙이세요. 예: `npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest`. 아무것도 설치하지 않고, 알려진 취약점과 제작자가 지원을 끝낸 패키지인지 알려줘요.
- **새 문제만 알림받고 싶다면** `npx @duom/cli watch`를 한 번 실행하세요. Claude Code가 켜질 때 하루 한 번 확인하고, 새 문제가 있을 때만 알려줘요. `watch off`로 꺼요.
- **마음이 바뀌면** `npx @duom/cli undo`로 방금 한 설치를 되돌려요.

**웹사이트:** https://duom.cloud/ko · **CLI:** [`@duom/cli`](https://www.npmjs.com/package/@duom/cli) · **문서:** https://duom.cloud/ko/docs

## 화면

| MCP 서버 | 스킬 |
| --- | --- |
| ![MCP 서버](docs/images/ko/mcp.png) | ![스킬](docs/images/ko/skills.png) |
| **스택** | **규칙** |
| ![스택](docs/images/ko/stacks.png) | ![규칙](docs/images/ko/rules.png) |

## 카탈로그에 있는 것

| 종류 | 무엇인가요 | 어디에 설치되나요 |
| --- | --- | --- |
| **MCP 서버** | 에이전트용 앱이에요. 에이전트가 GitHub, 데이터베이스, 브라우저, Slack을 쓸 수 있게 해 줘요. | 도구의 MCP 설정 파일 |
| **스킬** | 일하는 방법을 적은 메모예요. 작업에 필요할 때 에이전트가 읽어요(스크립트가 들어 있기도 해요). | 도구의 스킬 폴더 |
| **규칙** | 코드를 쓸 때 지킬 약속이에요. 에이전트가 매 작업마다 읽어요. | AGENTS.md, CLAUDE.md, GEMINI.md |
| **스택** | 세트 메뉴예요. 한 종류의 프로젝트에 필요한 서버, 스킬, 규칙을 묶었어요. 예: Next.js + Supabase | 구성 항목마다 각자의 자리 |

## 기능

### 카탈로그 하나로
- 공식 MCP 레지스트리의 MCP 서버 약 5만 개를 매일 동기화해요.
- 공개 GitHub 저장소의 에이전트 스킬 500개 이상. 라이선스가 허락하는 것만 가져오고, DuoM이 검사한 커밋에 고정해요.
- DuoM이 직접 만든 스택과 규칙 템플릿.
- 제품을 만든 회사가 직접 낸 서버에는 **공식** 표시를 달아요(GitHub, Stripe, Notion, Figma 등). 레지스트리에 없는 공식 서버(Slack, Asana, HubSpot, Shopify, Higgsfield, Roblox Studio 등)는 각 회사의 문서를 보고 추가해요.

### 설치 전 위험 신호
DuoM이 확인하는 것들이에요(일부):
- 버전이 고정되지 않아 실행할 때마다 다른 코드가 설치될 수 있는지.
- 설정에 비밀 키가 그대로 적혀 있는지, 암호화되지 않은 HTTP 연결인지, Docker가 컴퓨터 전체에 접근하는지.
- 남이 쓴 글(이메일, 채팅, 웹페이지)을 에이전트에게 넘길 수 있는 서버인지. 보내기, 삭제, 결제까지 할 수 있으면 더 높게 표시해요.
- 스킬 안에 숨은 문자나 주석, 비밀 정보를 밖으로 보내라는 지시, 코드를 내려받아 실행하는 부분이 있는지.

**위험 신호는 참고 지표이지 안전 보증이 아니에요.** npm, PyPI, mcpb 서버는 패키지 코드까지 읽어요. Docker 이미지, 실행 파일, 원격 서버는 "코드 확인 불가"로 표시해요.

### 인기 점수 (0~100)
GitHub 별, npm·PyPI 다운로드, 최근 업데이트, 도메인 인증을 합쳐서 계산하고, 항목마다 세부 점수를 보여 줘요.

### 명령 한 줄 설치
```bash
npx @duom/cli add io.github.owner/repo --client cursor
npx @duom/cli undo
```
CLI는 설치 전에 위험 신호를 다시 확인하고, 바꾸는 파일을 모두 백업하고, `remove`는 자기가 추가한 것만 정확히 지워요.

### 풀 리퀘스트 검사 (GitHub Action)
DuoM Check는 풀 리퀘스트가 저장소의 MCP 설정 파일을 바꿀 때 그 파일을 읽어요. 위험 신호, 고정된 버전의 알려진 취약점, 그대로 적힌 키를 해당 줄에 표시하고, 높은 위험 신호가 있으면 실패로 처리해요. 계정이나 토큰은 필요 없어요.
```yaml
# .github/workflows/duom-check.yml
name: DuoM Check
on:
  pull_request:
    paths:
      - "**/.mcp.json"
      - "**/.cursor/mcp.json"
      - "**/.vscode/mcp.json"
      - "**/.gemini/settings.json"
      - "**/.codex/config.toml"
  schedule:
    - cron: "0 0 * * 1" # every Monday: also catches advisories published after the config last changed
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: studodoum-sys/DuoM@v1
```
매주 한 번 같은 파일을 다시 검사해요. 그래서 버전을 고정한 뒤에 공개된 취약점도 잡아내고, 검사가 실패하면 GitHub가 메일로 알려 줘요. 실패 기준을 바꾸려면 `with: { fail-on: medium }`을 추가하세요. `never`로 하면 알리기만 해요. DuoM에는 패키지 이름, 고정된 버전, 서버 주소만 보내요. DuoM에 연결할 수 없으면 경고를 남기고, 조회하지 못한 서버 때문에 실패시키지는 않아요.

### AI 에이전트용
DuoM을 MCP로 연결하면 에이전트가 카탈로그를 검색하고, 항목의 위험 신호를 읽고, 사용자의 승인을 받아 설치하고, 승인된 MCP 서버를 실행해서 그 도구를 쓸 수 있어요. 서버 API 키는 내 컴퓨터의 키 파일에만 있고 에이전트를 거치지 않아요.

### 4개 언어
한국어, English, 日本語, 中文(`/ko`, `/ja`, `/zh`). 설명은 기계 번역이에요.

## 작동 방식

```mermaid
flowchart LR
    A[검색] --> B[위험 신호 확인]
    B --> C[내 도구 선택]
    C --> D[승인]
    D --> E[설치 및 백업]
    E --> F[에이전트에서 사용]
```

## 빠른 시작

**항목 설치하기** (MCP 서버, 스킬, 규칙, 스택). 프로젝트 폴더에서 실행하세요.
```bash
npx @duom/cli add stack/nextjs-supabase --client claude-code
```

**플러그인 추가하기** (Claude Code, Codex. 계정과 키가 필요 없어요). 추가한 뒤 에이전트에게 "이 프로젝트의 MCP 서버 안전해?"나 "PostgreSQL용 MCP 서버 찾아 줘"라고 물어보세요.
```bash
# Claude Code
claude plugin marketplace add studodoum-sys/DuoM
claude plugin install duom@duom

# Codex
codex plugin marketplace add studodoum-sys/DuoM
codex plugin add duom@duom
```

**DuoM을 에이전트에 연결하기 (로컬 MCP).** 에이전트가 도구를 직접 찾고, 설치하고, 쓸 수 있어요.
```bash
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1.4 mcp
```
API 키가 없으면 에이전트는 MCP 서버만 볼 수 있어요. 무료 [API 키](https://duom.cloud/ko/account/keys)를 `-e DUOM_API_KEY=duom_live_...`로 넣으면 스킬, 스택, 규칙도 찾아서 쓸 수 있어요. 설치와 서버 실행은 매번 승인을 물어요. 높은 위험 신호가 없는 항목은 묻지 않게 하려면 `-e DUOM_AUTO_APPROVE=1`을 추가하세요.

**원격 MCP (읽기 전용):** `https://duom.cloud/mcp`. 도구는 `search_catalog`, `get_item`, `get_install_plan`, `check_servers`예요. [API 키](https://duom.cloud/ko/account/keys)는 선택이고, 넣으면 한도가 분당 30회에서 300회로 늘어나요.

<details>
<summary>지원하는 도구</summary>

| 도구 | `--client` |
| --- | --- |
| Claude Code | `claude-code` |
| Cursor | `cursor` |
| Codex | `codex` |
| Gemini CLI | `gemini` |
| VS Code (Copilot) | `vscode` |
| LM Studio | `lmstudio` |
| Grok | `grok` |

스킬과 규칙은 각 도구가 공식적으로 읽는 위치에만 설치해요. 모든 경로는 [문서](https://duom.cloud/ko/docs)에 있어요.
</details>

**Glama에도 있어요:** 설치하기 전에 DuoM의 도구 목록과 품질 점수를 보고, MCP Inspector에서 온라인으로 써 볼 수 있어요.

<a href="https://glama.ai/mcp/servers/studodoum-sys/DuoM"><img width="380" height="200" src="https://glama.ai/mcp/servers/studodoum-sys/DuoM/badge" alt="DuoM MCP server on Glama" /></a>

## 보안

다른 사람이 만든 도구를 설치하는 데는 위험이 따라요. DuoM은 설치 전에 그 위험을 보여 주지만:
- 신호가 없다고 안전하다는 뜻은 아니에요. 검사한 뒤에 코드가 바뀔 수도 있어요.
- 원격 서버는 제작자의 컴퓨터에서 돌아가서 코드를 확인할 수 없어요.
- 승인하기 전에 항목이 요구하는 권한, 명령, 키를 읽어 보세요.

항목에 문제가 있나요? 그 페이지의 **신고**를 눌러 주세요.

---

## 개발

DuoM을 직접 실행하거나 코드를 고치고 싶다면 [CONTRIBUTING.md](CONTRIBUTING.md)(영어)를 보세요.

## 기여

버그 제보와 제안을 환영해요. 이슈를 열거나 [studio.mcp.duom@gmail.com](mailto:studio.mcp.duom@gmail.com)으로 메일을 보내 주세요.

## 라이선스

[AGPL-3.0](LICENSE). 상업적 용도를 포함해 DuoM을 쓰고, 고치고, 공유할 수 있어요. 고친 버전을 다른 사람에게 서비스로 운영하면, 그 소스도 같은 라이선스로 공개해야 해요.

---

<p align="center">
  <strong>DuoM — 찾고, 확인하고, 설치하세요.</strong><br />
  <a href="https://duom.cloud/ko">웹사이트</a> · <a href="https://duom.cloud/ko/docs">문서</a> · <a href="https://www.npmjs.com/package/@duom/cli">npm</a> · <a href="https://x.com/official_duom">X</a>
</p>
