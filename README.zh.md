# DuoM
<img width="1376" height="768" alt="Gemini_Generated_Image_4ymvgi4ymvgi4ymv (1)" src="https://github.com/user-attachments/assets/e52217ab-09b6-470f-b452-6280ae7244fc" />

[English](README.md) · [한국어](README.ko.md) · [日本語](README.ja.md) · **中文**

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square)](https://duom.cloud) [![npm](https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli)](https://www.npmjs.com/package/@duom/cli) [![npm downloads](https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads)](https://www.npmjs.com/package/@duom/cli) [![License: AGPL-3.0](https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github)](https://github.com/studodoum-sys/DuoM/stargazers) [![MCP](https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square)](https://duom.cloud/docs#agents) [![X](https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x)](https://x.com/official_duom)

**查找 MCP 服务器和智能体技能,查看风险信号,一条命令完成安装。也可以让 AI 智能体自己查找并使用。**

🌐 https://duom.cloud · 📦 [`@duom/cli`](https://www.npmjs.com/package/@duom/cli)

## 功能

- **搜索**官方 MCP 注册表中约 5 万个 MCP 服务器、500 多个智能体技能(SKILL.md),以及现成的组合和规则模板。每天同步。
- **安装前的风险信号**:是否需要密钥,是否只能远程运行而无法检查代码,技能里是否藏有指令或危险命令。这些是提醒你去看的信号,不是安全保证。
- **人气分**(0–100):综合 GitHub 星标、npm/PyPI 下载量、更新时间和域名验证,并显示各项得分。
- **一条命令安装**:支持 Claude Code、Cursor、Codex、Gemini CLI、VS Code(Copilot)、LM Studio 和 Grok。写入前再次检查,备份原有配置,并且可以撤销。
- **AI 自己找工具来用**:连接一次 DuoM 后,AI 可以在工作中查找需要的服务器,经你批准后立即启动并使用。各服务器的 API 密钥只保存在本机文件中,不会经过 AI。
- 支持中文、英语、韩语和日语。

## 快速开始

```bash
# 安装一个条目(名称显示在 DuoM 页面上)
npx @duom/cli add io.github.owner/repo --client claude-code

# 撤销上一次安装
npx @duom/cli undo

# 让 AI 在 DuoM 中自己查找并使用(Claude Code)
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1 mcp
```

- 远程 MCP(仅搜索和安装说明,只读): `https://duom.cloud/mcp`
- API 密钥是可选的。在账户页面创建并设置为 `DUOM_API_KEY`,可以提高使用上限。
- 完整指南: https://duom.cloud/docs

## 许可证

[AGPL-3.0](LICENSE)。任何人都可以使用、修改和分享本代码,包括商业用途。但如果用修改后的版本为他人提供服务,必须以同一许可证公开修改后的源代码。

## 联系

studio.mcp.duom@gmail.com · 条目有问题时,请点击该页面上的"举报"。

开发和自托管说明见 [English README](README.md#development)。
