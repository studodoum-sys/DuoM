# DuoM
<img width="1376" height="768" alt="Gemini_Generated_Image_4ymvgi4ymvgi4ymv (1)" src="https://github.com/user-attachments/assets/e52217ab-09b6-470f-b452-6280ae7244fc" />

[English](README.md) · **한국어** · [日本語](README.ja.md) · [中文](README.zh.md)

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square)](https://duom.cloud) [![npm](https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli)](https://www.npmjs.com/package/@duom/cli) [![npm downloads](https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads)](https://www.npmjs.com/package/@duom/cli) [![License: AGPL-3.0](https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github)](https://github.com/studodoum-sys/DuoM/stargazers) [![MCP](https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square)](https://duom.cloud/docs#agents) [![X](https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x)](https://x.com/official_duom)

**MCP 서버와 에이전트 스킬을 찾고, 위험 신호를 확인하고, 명령 한 줄로 설치하세요. AI 에이전트가 직접 찾아서 쓰게 할 수도 있어요.**

<p align="center">
  <img src="docs/images/duom-demo-ko.gif" alt="DuoM 데모: 검색, 위험 신호 확인, 명령 한 줄 설치" width="720" />
</p>

🌐 https://duom.cloud · 📦 [`@duom/cli`](https://www.npmjs.com/package/@duom/cli)

## 할 수 있는 것

- 공식 MCP 레지스트리의 MCP 서버 약 5만 개와 에이전트 스킬(SKILL.md) 500여 개, 스택과 규칙 템플릿을 **검색**해요. 매일 업데이트돼요.
- **설치 전 위험 신호**: 키가 필요한지, 원격 서버라 코드를 확인할 수 없는지, 스킬 안에 숨은 지시나 위험한 명령이 있는지 보여 줘요. 안전 보증이 아니라 읽어 볼 곳을 알려 주는 신호예요.
- **인기 점수**(0~100): GitHub 별, npm·PyPI 다운로드, 최근 업데이트, 도메인 인증을 합쳐서 계산하고 항목별 점수도 보여 줘요.
- **명령 한 줄 설치**: Claude Code, Cursor, Codex, Gemini CLI, VS Code(Copilot), LM Studio, Grok을 지원해요. 설치 전에 다시 검사하고, 기존 설정을 백업하고, 되돌릴 수 있어요.
- **AI가 직접 찾아서 써요**: DuoM을 한 번 연결하면 AI가 작업 중에 필요한 서버를 찾고, 사용자의 승인을 받은 뒤 바로 실행해서 써요. 각 서버의 API 키는 내 컴퓨터의 파일에만 있고 AI에게 넘어가지 않아요.
- 한국어, 영어, 일본어, 중국어를 지원해요.

## 빠른 시작

```bash
# 항목 설치 (이름은 DuoM 페이지에 나와 있어요)
npx @duom/cli add io.github.owner/repo --client claude-code

# 마지막 설치 되돌리기
npx @duom/cli undo

# AI가 DuoM에서 직접 찾아 쓰게 연결하기 (Claude Code)
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1 mcp
```

- 원격 MCP(검색과 설치 안내만, 읽기 전용): `https://duom.cloud/mcp`
- API 키는 선택이에요. 계정 페이지에서 만들고 `DUOM_API_KEY`에 넣으면 사용 한도가 늘어나요.
- 전체 안내: https://duom.cloud/docs

## 라이선스

[AGPL-3.0](LICENSE). 상업적 용도를 포함해 누구나 사용하고, 고치고, 공유할 수 있어요. 단, 고친 버전으로 다른 사람에게 서비스를 운영하면 고친 소스 코드도 같은 라이선스로 공개해야 해요.

## 문의

studio.mcp.duom@gmail.com · 항목에 문제가 있으면 그 페이지의 "신고"를 눌러 주세요.

개발과 직접 호스팅 안내는 [English README](README.md#development)에 있어요.
