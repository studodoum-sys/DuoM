// Public repositories DUOM imports skills from. Each is checked per skill for an open license on import.
// `big: true`: an archive over 60 MB, imported by the GitHub Actions runner (scripts/job.ts skills-big), not by a Vercel function.
// `person: true` marks a personal account: its avatar is someone's photo, so no icon is taken from it.
// `icon`: the project's own logo, used instead of the account avatar.
// shortcut: hand-picked list; replace with maker registration (v0.3) plus a GitHub code search for SKILL.md.
import type { SkillSource } from "./skills";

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
];
