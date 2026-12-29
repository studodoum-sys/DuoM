// Public repositories DUOM imports skills from. Each is checked per skill for an open license on import.
// `big: true`: an archive over 60 MB, imported by the GitHub Actions runner (scripts/job.ts skills-big), not by a Vercel function.
// `person: true` marks a personal account: never shown as official. Its icon is the GitHub picture of the author, as on GitHub.
// `icon`: the project's own logo, used instead of the account avatar.
// `only`: the folders to take, when the repo also holds skills for its own team, tests or old versions.
// shortcut: hand-picked list; replace with maker registration (v0.3) plus a GitHub code search for SKILL.md.
import type { SkillSource } from "./skills";

// "2/4": the second of four parts, for the import on Vercel. One call may take 300 seconds, and all of them together took longer from 2026-12-25 on.
export function partOf<T>(list: T[], part: string | null) {
  const [, i, n] = (/^(\d+)\/(\d+)$/.exec(part ?? "") ?? []).map(Number);
  return i && i <= n ? { list: list.filter((_, k) => k % n === i - 1), last: i === n } : { list, last: true };
}

export const SKILL_SOURCES: SkillSource[] = [
  { repo: "anthropics/skills" },
  { repo: "openai/skills" },
  { repo: "obra/superpowers", person: true, icon: "https://raw.githubusercontent.com/obra/superpowers/HEAD/assets/app-icon.png" },
  { repo: "vercel-labs/agent-skills" },
  { repo: "huggingface/skills" },
  { repo: "trailofbits/skills" },
  { repo: "getsentry/skills" },
  { repo: "expo/skills" },
  { repo: "remotion-dev/skills" },
  { repo: "K-Dense-AI/scientific-agent-skills", community: true, big: true }, // renamed from claude-scientific-skills
  { repo: "supabase/agent-skills" },
  { repo: "cloudflare/skills" },
  { repo: "microsoft/skills" },
  { repo: "callstackincubator/agent-skills" },
  { repo: "neondatabase/agent-skills" },
  { repo: "better-auth/skills" },
  { repo: "google-gemini/gemini-skills" },
  { repo: "mongodb/agent-skills" },
  { repo: "firebase/agent-skills" },
  { repo: "stripe/ai" },
  { repo: "github/awesome-copilot", community: true, big: true },
  { repo: "ComposioHQ/awesome-claude-skills", community: true },
  // Added 2026-12-15: official skills of widely used frameworks and services, then community and well-known authors.
  { repo: "shadcn-ui/ui", only: /^skills\// },
  { repo: "vercel-labs/agent-browser", only: /^skills\// },
  { repo: "vercel-labs/skills", only: /^skills\// },
  { repo: "angular/skills" },
  { repo: "sveltejs/ai-tools", only: /^tools\/skills\// },
  { repo: "laravel/boost" },
  { repo: "dotnet/skills", only: /^plugins\/(?!dotnet-experimental\/)/ },
  { repo: "flutter/agent-plugins", only: /^skills\// },
  { repo: "hashicorp/agent-skills" },
  { repo: "docker/skills" },
  { repo: "pulumi/agent-skills", only: /^(pulumi|migration)\// },
  { repo: "grafana/skills" },
  { repo: "getsentry/sentry-for-ai", only: /^src\/skills\// },
  { repo: "prisma/skills" },
  { repo: "planetscale/database-skills" },
  { repo: "redis/agent-skills" },
  { repo: "clickhouse/agent-skills", only: /^skills\/(?!infra-)/ },
  { repo: "duckdb/duckdb-skills" },
  { repo: "timescale/pg-aiguide" },
  { repo: "convex/agent-skills" },
  { repo: "clerk/skills", only: /^skills\// },
  { repo: "resend/resend-skills" },
  { repo: "twilio/ai", only: /^skills\// },
  { repo: "sanity-io/agent-toolkit" },
  { repo: "algolia/skills" },
  { repo: "netlify/context-and-tools" },
  { repo: "render-oss/skills" },
  { repo: "railwayapp/railway-skills" },
  { repo: "langchain-ai/langchain-skills", only: /^skills\/[^.]/ },
  { repo: "livekit/agent-skills" },
  { repo: "elevenlabs/skills", only: /^[^.]/ },
  { repo: "tavily-ai/skills" },
  { repo: "temporalio/skill-temporal-developer" },
  { repo: "microsoft/playwright-cli", only: /^skills\// },
  { repo: "cypress-io/ai-toolkit" },
  { repo: "google-labs-code/stitch-skills" },
  // Added 2026-12-19: more official company repos (GitHub search, organization accounts, open license).
  { repo: "google/skills", only: /^skills\// },
  { repo: "googleworkspace/cli", only: /^skills\// },
  { repo: "MicrosoftDocs/Agent-Skills", big: true },
  { repo: "TencentCloudBase/CloudBase-AI-Toolkit", big: true, only: /^config\/source\/skills\// },
  { repo: "firecrawl/skills", only: /^skills\/(core|build|workflows)\// }, // alexandria/: generated from their catalogue
  { repo: "LambdaTest/agent-skills" },
  { repo: "elastic/agent-skills", only: /^skills\// },
  { repo: "upstash/skills", only: /^skills\// },
  { repo: "Shopify/Shopify-AI-Toolkit", big: true, only: /^skills\// },
  { repo: "dbt-labs/dbt-agent-skills", only: /^skills\// },
  { repo: "n8n-io/skills" },
  { repo: "Kotlin/kotlin-agent-skills" },
  { repo: "pinecone-io/skills" },
  { repo: "fluxcd/agent-skills", only: /^skills\// },
  { repo: "EpicGames/unreal-engine-skills-for-claude-code-plugin" },
  { repo: "makenotion/skills" },
  { repo: "auth0/agent-skills" },
  { repo: "janestreet/agent_skills" },
  { repo: "streamlit/agent-skills" },
  { repo: "sleekdotdesign/agent-skills" },
  { repo: "vuejs-ai/skills", community: true },
  { repo: "antfu/skills", person: true },
  { repo: "addyosmani/agent-skills", person: true },
  { repo: "addyosmani/web-quality-skills", person: true },
  { repo: "mattpocock/skills", person: true, only: /^skills\/(engineering|productivity|misc)\// },
  { repo: "coreyhaines31/marketingskills", person: true },
];
