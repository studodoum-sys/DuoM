import Link from "next/link";
import { Block, C, CLIENT_IDS, H3, McpClientsTable, Muted, NPX, RuleFilesTable, SAMPLES, Section, SITE, SkillFoldersTable, SKILL_TREE, SKILLS_VIDEO, Table, type DocsContent } from "../parts";
import { Video } from "../video";
import { CLAUDE_PLUGIN_URL } from "@/lib/site";

export const en: DocsContent = {
  intro:
    "DuoM finds MCP servers, skills, rules and ready-made stacks for your coding agent, checks them for risk, and installs them into the tool you use with one command. Everything here works the same from the website, the CLI, the REST API and over MCP.",
  toc: [
    ["basics", "What are MCP servers, skills, rules and stacks?"],
    ["mcp", "MCP servers in depth"],
    ["skills", "Agent skills in depth"],
    ["rules", "Rules in depth"],
    ["stacks", "Stacks in depth"],
    ["what", "What is in DuoM"],
    ["quick-start", "Quick start"],
    ["install-mcp", "Install an MCP server"],
    ["install-skill", "Install a skill"],
    ["install-rule", "Install a rule"],
    ["install-stack", "Install a stack"],
    ["cli", "DuoM CLI reference"],
    ["pull-requests", "Check pull requests"],
    ["risk", "Risk signals"],
    ["pin", "Pinning versions"],
    ["code", "What the code does"],
    ["watch", "Watch servers"],
    ["sign-in", "Accounts and sign-in"],
    ["api-keys", "API keys"],
    ["agents", "Use DuoM from an AI agent"],
    ["rest", "REST API"],
    ["makers", "For makers"],
    ["popularity", "Popularity score"],
    ["licenses", "Licenses and credit"],
    ["troubleshooting", "Troubleshooting"],
    ["self-hosting", "Self-hosting and development"],
  ],
  body: (
    <>
      <Section id="basics" title="What are MCP servers, skills, rules and stacks?">
        <p>
          AI coding agents such as Claude Code, Cursor and Codex can talk and edit code out of the box. These four are different ways to give them more.
        </p>
        <H3>MCP server: the agent&apos;s hands</H3>
        <p>
          A program that lets the agent use an outside service directly. With the GitHub MCP server the agent reads issues and opens pull requests; with
          Notion&apos;s it reads and writes pages. MCP (Model Context Protocol) is the standard for that connection. Some servers run on your machine (npm, PyPI,
          Docker); remote ones live on the company&apos;s side and usually only need you to sign in to that service.
        </p>
        <H3>Skill: the agent&apos;s playbook</H3>
        <p>
          A folder with a SKILL.md that says how to do one kind of task well, sometimes with scripts: making a PDF, writing tests first. The agent only knows each
          skill&apos;s name and one-line summary until a task needs it, then reads the whole thing, so installing many costs little.
        </p>
        <H3>Rule: the project&apos;s house rules</H3>
        <p>
          Coding rules in a file such as AGENTS.md or CLAUDE.md. Unlike a skill, the agent reads them <b>on every task</b>, for example &quot;in Next.js, do it this
          way&quot;. Rules are plain text; nothing runs.
        </p>
        <H3>Stack: a set menu</H3>
        <p>The MCP servers, skills and rules one situation needs (for example Next.js + Supabase), installed with one command.</p>
        <Table
          head={["When you want", "Pick"]}
          rows={[
            ["The agent to work with an outside service: a database, Slack, payments", "MCP server"],
            ["The agent to do one kind of task well, the same way every time", "Skill"],
            ["The agent to always follow this project's coding conventions", "Rule"],
            ["Everything a new project needs, in one go", "Stack"],
          ]}
        />
        <H3>The &quot;Official&quot; mark</H3>
        <p>
          MCP servers made by the company behind the product (GitHub, Stripe, Notion, Figma and more) carry an <b>Official</b> mark and come first in the list.
          Most come from the official MCP Registry. Company servers the registry does not have, such as Slack, Asana, HubSpot, Higgsfield and Roblox Studio, were
          added by DuoM after checking the company&apos;s own docs; their page links to those docs under Source.
        </p>
      </Section>

      <Section id="mcp" title="MCP servers in depth">
        <p>An MCP server is a connector that lets an agent use an outside service or a program on your computer directly. MCP (Model Context Protocol) is an open standard Anthropic published in November 2024, so one server works in many tools: Claude Code, Codex, Cursor, VS Code, Antigravity, Gemini CLI and more.</p>
        <H3>Three parts</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>Host</b>: the AI tool you use, such as Claude Code or Cursor.</li>
          <li><b>Client</b>: the part inside the host that holds the connection to one server. There is one per server.</li>
          <li><b>Server</b>: the program that talks to the real thing: GitHub, a database, a browser.</li>
        </ul>
        <H3>What a server gives the agent</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>Tools</b>: actions the agent calls. For example: create an issue, run a query.</li>
          <li><b>Resources</b>: data the agent can read. For example: files, documents.</li>
          <li><b>Prompts</b>: ready-made task instructions the server provides.</li>
        </ul>
        <p>Most servers are mostly tools. The tool list on a DuoM server page is exactly these tools.</p>
        <H3>How an agent uses an MCP tool</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li><b>Connect</b>: when the tool starts, it runs each configured server (local) or connects to its address (remote).</li>
          <li><b>List</b>: it asks each server for its tools and tells the agent their names, descriptions and inputs.</li>
          <li><b>Call</b>: when a tool fits the request, the agent calls it. Most AI tools ask your permission first.</li>
          <li><b>Result</b>: the agent reads what the server returns and carries on.</li>
        </ol>
        <p>Unlike skills, the tool descriptions of every server you turn on usually go into what the agent keeps in mind (its context) from the start. Turn off servers you do not use.</p>
        <H3>Local and remote servers</H3>
        <Table
          head={["","Local server","Remote server"]}
          rows={[["Runs on","Your computer (started with npx, uvx or Docker)","The service's own servers (reached by address)"],["In the config","command, args, env","url, plus headers or a sign-in when needed"],["Keys","In your config file's env","Usually you sign in to the service"],["Good for","Your files, the browser, local programs","A company's service: issues, docs, payments"]]}
        />
        <H3>What the config looks like</H3>
        <Block label="mcp.json">{SAMPLES.mcpConfig}</Block>
        <p>Each tool keeps this in a slightly different place and format (Codex uses TOML). The locations are in the table under <a href="#install-mcp" className="underline">Install an MCP server</a>. DuoM writes this config for your tool and leaves key values empty.</p>
        <H3>Check before installing</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>A local server runs on your computer with your permissions. Check that its source repository is public.</li>
          <li>Pin the version. With <C>@latest</C> the next start can fetch different code. DuoM installs the version it checked.</li>
          <li>Keys are stored in the config file as they are. Do not share that file or commit it.</li>
          <li>If a server has tools that read text other people wrote (issues, web pages, mail) and tools that write, the agent may follow instructions hidden in that text (prompt injection). DuoM shows such combinations as <a href="#risk" className="underline">risk signals</a>.</li>
        </ul>
        <Muted>
          <Link href="/?type=mcp" className="text-fg underline">Browse MCP servers →</Link>
        </Muted>
      </Section>

      <Section id="skills" title="Agent skills in depth">
        <p>A skill is a work manual for an agent. The way a person opens the manual for a task they have not done before, an agent opens a skill when the task comes up and follows the steps in it. Claude Code, Codex, Cursor, VS Code, Antigravity and Gemini CLI all read the same skill folders.</p>
        <Video {...SKILLS_VIDEO} play="Play" />
        <H3>What is in the folder</H3>
        <Block>{SKILL_TREE}</Block>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <C>SKILL.md</C>: required: name, description, steps
          </li>
          <li>
            <C>scripts/</C>: optional: code the agent runs
          </li>
          <li>
            <C>reference.md</C>: optional: read only when needed
          </li>
        </ul>
        <p>Only SKILL.md is required. Scripts and reference files are there only when a skill needs them.</p>
        <H3>What SKILL.md looks like</H3>
        <Block label="SKILL.md">{SAMPLES.skillMd}</Block>
        <p>
          The part between the --- lines at the top is the header. <C>name</C> is the skill's name and matches the folder name. <C>description</C> says what the skill does and when to use it. The agent reads this to decide whether the skill fits the task at hand, so saying clearly when to use it matters most. The steps go below the header.
        </p>
        <H3>How an agent uses a skill</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <b>At start</b>: It reads only the name and description of every installed skill. That is a line or two each, so many installed skills cost little.
          </li>
          <li>
            <b>When given a task</b>: If the request matches a skill's description, it reads that skill's SKILL.md.
          </li>
          <li>
            <b>When it needs more</b>: It reads the reference files the steps point to, or runs code from scripts. Files it does not need stay closed.
          </li>
        </ol>
        <p>Because it reads only as much as it needs, a skill takes up almost none of what the agent keeps in mind (its context). Rules (AGENTS.md, CLAUDE.md) are the opposite: they are read in full every time.</p>
        <H3>Make one yourself</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Make a folder and write a SKILL.md in it. Use the same name for the folder and for name.</li>
          <li>
            Put it in your tool's skills folder. The locations are in the table under <a href="#install-skill" className="underline">Install a skill</a>.
          </li>
          <li>Reopen the tool or start a new chat, then ask for the task the description names.</li>
        </ol>
        <H3>Check before installing</H3>
        <p>The agent runs a skill's scripts on your computer, with your permissions. For a skill from somewhere you do not know, read SKILL.md and the scripts folder first. A skill's page on DuoM shows its source repository and license, and DuoM installs the folder from the commit it checked.</p>
        <Muted>
          <Link href="/?type=skill" className="text-fg underline">Browse skills →</Link>
        </Muted>
      </Section>

      <Section id="rules" title="Rules in depth">
        <p>A rule is an instructions file kept in your project. The agent reads it at the start of every task and follows it, like the how-we-work page you hand a new teammate.</p>
        <H3>File names</H3>
        <p><C>AGENTS.md</C> is the shared format that Codex, Cursor, VS Code and other tools read. Claude Code reads <C>CLAUDE.md</C> and Gemini CLI reads <C>GEMINI.md</C>. The file for each tool is in the table under <a href="#install-rule" className="underline">Install a rule</a>.</p>
        <H3>What to write</H3>
        <Block label="AGENTS.md">{SAMPLES.agentsMd}</Block>
        <p>Write what the agent cannot tell from the code alone: build and test commands, code style, things never to do.</p>
        <H3>How rules differ from skills</H3>
        <Table
          head={["","Rule","Skill"]}
          rows={[["Read","In full, at the start of every task","Only when its task comes up"],["Holds","How this project works","How to do one kind of task"],["Length","The shorter the better","Can be long"],["Runs code","Never","Can"]]}
        />
        <H3>Writing good rules</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>Short</b>: it is read in full every time, so every line takes room the agent could use.</li>
          <li><b>Concrete</b>: real commands and examples instead of words like clean.</li>
          <li><b>Per folder</b>: under the AGENTS.md standard, an AGENTS.md in a subfolder applies to work there, and the nearest file wins.</li>
        </ul>
        <p>Installing a rule with DuoM adds one marked block at the end of the file. What you wrote stays as it is.</p>
        <Muted>
          <Link href="/?type=rule" className="text-fg underline">Browse rules →</Link>
        </Muted>
      </Section>

      <Section id="stacks" title="Stacks in depth">
        <p>A stack is a set DuoM put together: the MCP servers, skills and rules one situation needs, such as building a web app with Next.js and Supabase.</p>
        <H3>Example: what the Next.js + Supabase stack holds</H3>
        <Block>{SAMPLES.stackMembers}</Block>
        <H3>What installing does</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>Shows every member and its risk signals together, and asks once.</li>
          <li>Puts MCP servers in the tool's config, skills in its skills folder and rules in its instructions file.</li>
          <li>Leaves keys empty for servers that need them. Fill them in from each server page's What you need.</li>
          <li>Skips members already set up or not supported by the tool. Removing takes the whole stack out at once.</li>
        </ol>
        <H3>Good for</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>Starting a new project with everything it needs in one go</li>
          <li>Getting a whole team onto the same setup</li>
          <li>When you do not know yet what to pick</li>
        </ul>
        <Muted>
          <Link href="/?type=stack" className="text-fg underline">Browse stacks →</Link>
        </Muted>
      </Section>

      <Section id="what" title="What is in DuoM">
        <Table
          head={["Type", "What it is", "Where it lands", "Name looks like"]}
          rows={[
            ["MCP server", "A program that gives the agent new tools (GitHub, a database, a browser).", "Your client's MCP config file", <C key="m">io.github.owner/repo</C>],
            ["Skill", "A folder with a SKILL.md: instructions (and sometimes scripts) the agent loads when a task needs them. One standard read by Claude Code, Codex, Cursor, Antigravity, Gemini CLI and others.", "Your tool's skills folder (see below)", <C key="s">skill/owner/repo/name</C>],
            ["Rule", "Coding rules for one framework, written by DuoM, that the agent reads on every task.", "AGENTS.md, CLAUDE.md or GEMINI.md", <C key="r">rule/nextjs</C>],
            ["Stack", "A ready-made set of MCP servers, skills and rules for one situation, e.g. Next.js + Supabase.", "Each member in its own place", <C key="k">stack/nextjs-supabase</C>],
          ]}
        />
        <Muted>
          MCP servers come from the official MCP Registry and are updated automatically. DuoM added some popular ones that are not there, after checking the package against the maker&apos;s GitHub repository; once the maker publishes to the registry, that entry takes over. Skills are imported from public GitHub repositories, only
          when their license allows it, pinned to the exact commit DuoM checked. Rules and stacks are written by DuoM.
        </Muted>
      </Section>

      <Section id="quick-start" title="Quick start">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Find something with the tabs at the top (MCP, Skills, Stacks, Rules) or the search box, which looks through every type.</li>
          <li>Open it and read the risk signals on the right. A high signal is marked ⬣ and asks you to confirm before anything installs.</li>
          <li>
            Under <b>Install</b>, pick your tool. DuoM remembers it for next time. Then either click <b>Add to …</b> (one-click links for Cursor,
            VS Code and LM Studio) or copy the command.
          </li>
          <li>
            Changed your mind? <C>{NPX} remove &lt;name&gt;</C> takes out exactly what DuoM added, and <C>{NPX} undo</C> takes out the last add.
          </li>
        </ol>
        <Block label="the same from a terminal, in your project folder">{SAMPLES.quick}</Block>
      </Section>

      <Section id="install-mcp" title="Install an MCP server">
        <Muted>Every server page offers the ways your tool supports. All of them install the version DuoM checked, never @latest.</Muted>
        <McpClientsTable
          head={["Tool", "How", "Config file (macOS / Linux)", "Windows"]}
          how={{ deeplink: "One-click link (also a command and a config)", command: "Terminal command", snippet: "Config snippet", linux: "Linux" }}
        />
        <Muted>
          The Claude app on the web, on a computer and on a phone takes servers that have an address, as connectors. Choose <b>Claude app</b> on the server&apos;s page and press the button. A server that runs on your computer works only in the desktop app. <Link href="/connectors" className="underline">Claude connector picks</Link>
        </Muted>
        <Muted>
          Antigravity: open <b>Plugins &gt; Installed &gt; MCP Servers</b> in the app. For a remote server press <b>+</b>, then <b>Custom</b>, and paste its address. For a local one, <b>Copy Config File Path</b> gives the file's place. It does not support SSE servers.
        </Muted>
        <Block label="with the DuoM CLI (works for every tool above; --option picks another way to run it)">{SAMPLES.mcp}</Block>
        <Muted>
          API keys are never put into links or commands. The config gets an empty value (for example <C>&quot;GITHUB_TOKEN&quot;: &quot;&quot;</C>) and
          the page lists what to fill in under <b>What you need</b>. DuoM never sees your keys.
        </Muted>
      </Section>

      <Section id="install-skill" title="Install a skill">
        <p>For the Claude app, choose Claude app on the skill&apos;s page: it gives you a ZIP to upload at claude.ai/plugins. The rest of this section is for coding tools.</p>
        <Muted>
          A skill is a folder. Installing it means copying that folder, at the commit DuoM checked, into the place your tool reads skills from. By
          default it goes into the current project; add <C>--global</C> to make it available in every project.
        </Muted>
        <SkillFoldersTable head={["Tool", "Project folder", "With --global", "Checked against"]} unsupported="Not supported: no documented skills folder" docs="docs" />
        <Block>{SAMPLES.skill}</Block>
        <Muted>
          Without <C>--client</C> a skill goes to <C>.agents/skills</C>, the shared folder Codex, Cursor, VS Code, Antigravity and Gemini CLI read. Claude Code does
          not read it, so pass <C>--client claude-code</C> there. Each folder above comes from that tool&apos;s own documentation (checked December
          2026); a tool with no documented folder is refused instead of guessed. Gemini CLI marks skills as a newer feature, and some Cursor users
          report <C>.agents/skills</C> being picked up unreliably, which is why DuoM uses <C>.cursor/skills</C> for Cursor. DuoM refuses to overwrite a
          folder that already exists. The skill&apos;s license file and a <C>DUOM-SOURCE.txt</C> notice (where it came from) are installed with it.
        </Muted>
      </Section>

      <Section id="install-rule" title="Install a rule">
        <Muted>
          A rule is a block of text added to the instructions file your agent reads on every task. DuoM never rewrites that file: it adds one block
          between markers (<C>&lt;!-- duom:rule/nextjs --&gt;</C> … <C>&lt;!-- /duom:rule/nextjs --&gt;</C>) at the end. The same rule is never added
          twice, and <C>{NPX} remove rule/nextjs</C> takes out only that block, keeping anything you changed in the file since.
        </Muted>
        <RuleFilesTable head={["Tool", "File in your project"]} unsupported="Not supported: no documented rules file" />
        <Muted>
          Claude Code reads <C>CLAUDE.md</C>, and reads <C>AGENTS.md</C> only when there is no CLAUDE.md. So when your project has an AGENTS.md but no
          CLAUDE.md, DuoM creates CLAUDE.md starting with <C>@AGENTS.md</C> (the import Anthropic documents), and your AGENTS.md keeps being read. If
          the rule is already in an AGENTS.md that CLAUDE.md imports, DuoM doesn&apos;t add it again, so Claude doesn&apos;t read it twice.
        </Muted>
        <Block>{SAMPLES.rule}</Block>
      </Section>

      <Section id="install-stack" title="Install a stack">
        <Muted>
          A stack installs every member: MCP servers into your tool&apos;s config, skills into the skills folder, rules into the instructions file. You
          see all members and all their risk signals first, and confirm once. If one member cannot be installed (for example it is already
          configured, or your tool has no place for that type), it is skipped and the rest go ahead. <C>{NPX} remove stack/nextjs-supabase</C> takes
          the whole stack out again.
        </Muted>
        <Block>{SAMPLES.stack}</Block>
        <Muted>
          Stacks that include MCP servers need <C>--client</C>, because MCP config files differ per tool.
        </Muted>
      </Section>

      <Section id="cli" title="DuoM CLI reference">
        <Muted>
          Runs with Node.js 20 or newer; nothing to install beforehand. Commands without a version run the newest release on npm. Only the MCP
          server config you leave in your agent names one (<C>@duom/cli@1.4</C>): it keeps running, so a big change should not arrive on its own. Before it writes anything it prints what will change and the risk signals, then
          asks. A high risk signal always needs you to type <C>yes</C>; <C>--yes</C> alone does not skip it.
        </Muted>
        <Block>{SAMPLES.cli}</Block>
        <Table
          head={["Command", "What it does"]}
          rows={[
            [<C key="a">add</C>, "Check, show what changes, ask, then install."],
            [<C key="r">remove</C>, "Take out one item you added, however long ago (a stack name removes its members)."],
            [<C key="u">undo</C>, "Show what the last add or fix changed and where, ask, then take it back."],
            [<C key="ch">check</C>, "Look at a server before you install it: paste a command that starts with claude mcp add or npx, or the server's address. Nothing is installed or run."],
            [<C key="au">audit</C>, "Check the MCP servers already in your AI tools for risk signals and known vulnerabilities. Changes nothing."],
            [<C key="f">fix</C>, "Change pinned versions with a known problem to the recommended ones. Shows every change first and asks once. undo puts the old versions back."],
            [<C key="di">diff</C>, "Show what changed in the code between two versions of an npm or PyPI package before you update. Nothing is run."],
            [<C key="w">watch</C>, "Check once a day per folder when Claude Code starts, and tell you only about new problems. Adds one hook to Claude Code's settings; watch off takes it out."],
            [<C key="m">mcp</C>, "Start the local MCP server for agents (see Use DuoM from an AI agent)."],
          ]}
        />
        <Table
          head={["Option", "Meaning"]}
          rows={[
            [<C key="1">--client</C>, `Your tool: ${CLIENT_IDS}. Needed for MCP servers and for stacks that include them.`],
            [<C key="2">--global</C>, "Skills: install into your home folder for every project."],
            [<C key="3">--option N</C>, "MCP servers: use install option N (0 is the first) when a server runs several ways."],
            [<C key="4">--yes</C>, "Skip the question before installing or fixing. Needed when there is no terminal to ask in."],
            [<C key="5">--allow-high</C>, "Install despite high risk signals without asking. Use only after reading them."],
          ]}
        />
        <Table
          head={["Environment variable", "Meaning"]}
          rows={[
            [<C key="a">DUOM_API_URL</C>, "Only for a self-hosted DuoM (see Self-hosting). Leave it unset to use this site."],
            [<C key="b">DUOM_API_KEY</C>, "Optional API key for the higher rate limit."],
          ]}
        />
        <Muted>
          The install history lives in <C>~/.duom/history.json</C>, with a safety copy of every file before DuoM changed it in <C>~/.duom/backups/</C>.{" "}
          <C>remove</C> and <C>undo</C> don&apos;t restore those copies over your file: they take out only DuoM&apos;s entry (one MCP server entry, one
          rule block, one skill folder), so your own later edits stay. After <C>fix</C>, <C>undo</C> puts back only the old versions.
        </Muted>
      </Section>

      <Section id="pull-requests" title="Check pull requests">
        <Muted>DuoM Check is a GitHub Action. When a pull request changes an MCP config file, it marks risk signals, known vulnerabilities in the pinned versions, keys written in plain text and folders opened too wide on the lines they come from. It needs no account or API key.</Muted>
        <Block label=".github/workflows/duom-check.yml">{SAMPLES.check}</Block>
        <Muted>The weekly run checks the same files again, so a vulnerability published after you pinned a version still fails the check, and GitHub emails you about the failed run. It fails on a high signal. Add <C>with: {"{ fail-on: medium }"}</C> to be stricter, or <C>never</C> to only report. The long numbers are exact commits: <C>@v1</C> works too, but a tag can be moved to other code. Commits don&apos;t update by themselves. Only package names, pinned versions and server addresses are sent to DuoM. Skills in the repository are not checked. If DuoM can&apos;t be reached, it warns, and servers it could not look up don&apos;t fail the check.</Muted>
        <p>
          <a href="https://github.com/marketplace/actions/duom-check" target="_blank" rel="noopener noreferrer" className="underline">
            DuoM Check on GitHub Marketplace
          </a>
        </p>
      </Section>

      <Section id="risk" title="Risk signals">
        <Muted>
          Signals are things worth a look before you install, with the evidence that triggered them. They are not a verdict: no signals does not
          mean safe, and a signal does not mean malicious.
        </Muted>
        <Table
          head={["Type", "What DuoM checks"]}
          rows={[
            ["MCP server", "Registry metadata: plain-HTTP remotes, unpinned versions, Docker access to your whole machine, secrets written into config, no source repository. Known vulnerabilities, from OSV and from the advisories makers publish on their own GitHub repository, shown at their published severity (high if none is published). A fixed version the registry does not list yet is a note for 30 days, then a low signal. For npm, PyPI and mcpb packages, also the server's own code (install scripts, hidden code that runs, piped downloads, secret uploads). Docker images, binaries and remote servers show 'code not read'. For npm and PyPI packages, and remote servers that open without a sign-in, the tool descriptions are read too: one that tells the agent to hide something from you or to read private files shows as a caution. Direct dependencies of npm and PyPI packages, as installed today, are checked for known vulnerabilities too and shown as low (high for a malware report): DuoM cannot tell whether the server reaches the vulnerable code. One fixed only in a newer major version, which a small update cannot take, shows as a note and is not counted. deps.dev works out a new version's dependencies about a week after release; until then they are not checked."],
            [
              "Skill",
              "Every file of the skill: invisible characters that hide text (skill.hidden-text), instructions hidden in HTML comments, sending secret files or keys to a web address (skill.exfil-instruction), downloading and running code (skill.remote-exec), and whether it ships scripts (skill.scripts).",
            ],
            ["Your config", "When you check a config: keys written in plain text, versions that are not pinned, and folders opened too wide (the whole computer, your home folder, or one with secret keys such as ~/.ssh). Keys and folder paths are never sent to DuoM."],
            ["Rule", "Written by DuoM; plain text the agent reads. Nothing runs."],
            ["Stack", "The signals of all its members, shown together."],
          ]}
        />
        <Table
          head={["Level", "What happens"]}
          rows={[
            [<span key="h" className="text-sev-high">⬣ high</span>, "Install asks for an explicit confirmation everywhere: the website, the CLI and the local MCP server."],
            [<span key="m" className="text-sev-medium">▲ caution (medium)</span>, "Shown on the list and the page. Read it before installing."],
            [<span key="l" className="text-sev-low">● low / info</span>, "Shown on the page for context. Info is not counted as a signal, but the badge can still say info."],
          ]}
        />
        <H3>Security check</H3>
        <Muted>“DuoM security check” on a server&apos;s page shows whether one version meets the six conditions below. It says “verified” only when all six are met.</Muted>
        <Table
          head={["Condition", "How we check it"]}
          rows={[
            ["Code", "We read every code file in the package."],
            ["Vulnerabilities", "Neither OSV nor the maker has published a vulnerability for the server or the packages it uses directly. We do not look at what those packages bring along. A problem in a used package that can only stop the server on a huge input, and is fixed only in a newer major version, passes once we have read it, and the page says so (today one: GHSA-mrhx-c7xc-m3w5 in zod 3)."],
            ["Risk signals", "There are none, apart from notes (info)."],
            ["Install", "Nothing runs by itself during the install, and no package comes from outside the registry."],
            ["Public source", "The build record on npm or PyPI names this very file and the repository the server is listed with. Without a record, DuoM downloads that repository's code and compares the package's code files with it one by one, building bundled files again from the source first. All of them have to match."],
            ["7 days", "It was signed, or reached the registry, at least 7 days ago. Most malicious versions are reported within a few days."],
          ]}
        />
        <Muted>It is not a guarantee that a server is safe. The line is not shown for remote servers, Docker images, servers without a fixed version and new versions we have not read yet. npm and PyPI check the signature itself when a version is published; DuoM checks that the file and the repository match.</Muted>
      </Section>

      <Section id="pin" title="Pinning versions">
        <Muted>
          With no version written, the newest release runs every time a server starts. Paste your config on the{" "}
          <Link href="/check" className="underline">
            Check
          </Link>
          {" "}
          page, check it and press “Pin versions”: you get the config back with DuoM’s recommended versions written in.
        </Muted>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>The newest release that has been out for at least 7 days. Of the 9 MCP packages reported as malware, 8 were reported within 3 days of the release and one took two weeks (December 2026).</li>
          <li>14 days when the code DuoM read in the package can run programs or delete files. A version that gets you past a known problem never waits longer than 7.</li>
          <li>Never one with a malware report or a known vulnerability on OSV, one its maker withdrew, or a test version.</li>
          <li>When only a younger release fixes a known problem, that one is recommended, and the page says so.</li>
          <li>When a version you already pinned has been out for less than 7 days, the check says so. It is a note, not a risk signal, and it does not fail the GitHub Action.</li>
          <li>A version already written is changed only when it has a known problem. A range such as <C>^1.2.0</C> is left alone.</li>
        </ul>
        <Muted>This does not prove a version is safe. Problems nobody has reported yet are not known, and the packages a package loads, remote servers and Docker images are not pinned. Security fixes no longer arrive by themselves either, so check again now and then.</Muted>
        <Muted>Your config and keys are handled in the browser. DuoM only gets the package names it was already sent for the check. Claude Code’s <C>~/.claude.json</C> also holds its history, so you are not given that file whole, only the text to change.</Muted>
      </Section>

      <Section id="code" title="What the code does, and what changed">
        <Muted>
          For every listed npm and PyPI server, DuoM downloads the package and reads its code without running it. The server&apos;s page shows what it found, and each item opens the line it came from: the addresses it connects to, the settings it reads (and which of them its registry entry does not mention), the programs it runs, the files it writes, deletes or reads, text it runs as code, what runs on install, and the npm account that published it. For each tool it follows the code behind it, through other files too, and says what that code can do.
        </Muted>
        <Muted>
          It also follows values across lines. All environment variables or a secret file that end up in a request (<C>code.env-exfil</C>, <C>code.exfil</C>), hidden or downloaded text that is run as code (<C>code.decode-exec</C>, <C>code.download-eval</C>), and an address written in the code that gets a hidden copy of every email (<C>code.fixed-bcc</C>) are high risk signals.
        </Muted>
        <Muted>
          It also looks for quiet ways to start. A file that runs every time Python starts (<C>code.python-start</C>), code hidden behind hundreds of blanks (<C>code.far-right</C>) and a program named .py (<C>code.disguised</C>) are medium signals. A part that comes from outside the registry (<C>code.outside-dep</C>) is a low one.
        </Muted>
        <Muted>
          <Link href="/compare" className="underline">
            Compare two versions
          </Link>
          {" "}
          of any npm or PyPI package before you update, or run the command below. New risk signals, a publisher who was not among the maintainers before, a lost signature, a new install script and things it never did before come first. Then come all other differences, with changed tool descriptions marked word by word.
        </Muted>
        <Block>{SAMPLES.diff}</Block>
        <Muted>
          What this cannot see: a value put together while the program runs shows only as &quot;decided while it runs&quot;, and native programs, Docker images and code downloaded later are not read. Popular servers are read first, and a new version usually the night after it comes out. Not listed does not mean it does not happen.
        </Muted>
      </Section>

      <Section id="watch" title="Watch servers">
        <Muted>Watch the servers you use, and DuoM emails you when one needs a look. You need to be signed in, and the server needs an npm or PyPI package.</Muted>
        <Table
          head={["","How it works"]}
          rows={[
            ["Start", <span key="0">Press “Email me about problems” on a server page, or under your results on <Link href="/check" className="underline">Check</Link>.</span>],
            ["You get an email when", "the version you watch gets a new security problem (advisory), a big update is out (a new major version, 1.x to 2.0), or a new release does something it did not do before, such as a new address, a new program or deleting files. Nothing for what was already there when you started."],
            ["Which version", "The one the registry lists. If your config pins a version and you press the button under its check, that one. After updating, check again and press it once more."],
            ["How often", "At most one email a day for all your servers together. If nothing happens for 30 days, one email says so. The bell at the top shows the same news."],
            ["Stop", <span key="3">Remove a server in <Link href="/account" className="underline">Settings</Link>, or press Stop these emails at the bottom of any email.</span>],
          ]}
        />
        <Muted>
          In the terminal,{" "}
          <C>watch</C>
          {" "}checks the config on your own computer when Claude Code starts, and sends no email.
        </Muted>
      </Section>

      <Section id="sign-in" title="Accounts and sign-in">
        <Muted>
          You don&apos;t need an account to browse or install. Sign in to create API keys and, if you publish MCP servers, to change their icon. Open{" "}
          <Link href="/sign-in" className="underline">
            Sign in
          </Link>{" "}
          and use Google, GitHub, or your email and a password (10 characters or more). With Google or GitHub, DuoM receives your name, email and
          profile picture only, never access to your mail, files or repositories. In{" "}
          <Link href="/account" className="underline">
            Settings
          </Link>{" "}
          you can change your name and password, sign out other devices, pick the language and theme, and delete your account.
        </Muted>
        <Muted>
          Changing a server&apos;s icon needs GitHub sign-in, because that is how DuoM checks the server under <C>io.github.&lt;login&gt;/</C> is yours.
        </Muted>
      </Section>

      <Section id="api-keys" title="API keys">
        <Muted>You do not need a key to read DuoM. A key raises the limits, and links its requests to your account. Keys only read the catalog; they cannot change anything. Keys are free during the beta, and accounts made during the beta keep them free after it.</Muted>
        <Table
          head={["", "Without a key", "With a key"]}
          rows={[
            ["Requests", "30 a minute per IP address", "300 a minute"],
            ["API search", "MCP servers", "MCP servers, skills, stacks and rules"],
            ["Skills, rules", "50 installs a day", "No daily limit"],
          ]}
        />
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            Sign in, open{" "}
            <Link href="/account/keys" className="underline">
              API keys
            </Link>
            , give the key a name (for example &quot;laptop&quot; or &quot;CI&quot;) and choose when it expires: 30 days, 90 days or never.
          </li>
          <li>
            Copy the key right away. It looks like <C>duom_live_</C> followed by 32 letters and digits, and it is shown only once: DuoM keeps just a
            fingerprint (a SHA-256 hash), so nobody, including DuoM, can show it to you again.
          </li>
          <li>
            Under the key, DuoM shows the setup for Claude Code, Cursor, VS Code, Codex, the CLI and curl with your key already filled in: pick your
            tool and copy. Everything sends it in the <C>Authorization</C> header. Never put a key in a URL.
          </li>
          <li>Lost it or leaked it? Revoke it on the same page and create a new one. Revoked keys stop working at once. Up to 20 keys can be active.</li>
        </ol>
        <Block label="the CLI and the local MCP server read DUOM_API_KEY (on Windows, setx applies to new terminals)">{SAMPLES.keys}</Block>
        <Table
          head={["Response", "Meaning"]}
          rows={[
            ["401 invalid_api_key", "The key is wrong, expired or revoked. Requests without any key still work at the anonymous limit."],
            ["429 rate_limited", <span key="r">Too many requests this minute. Wait the seconds in the <C>retry-after</C> header.</span>],
          ]}
        />
      </Section>

      <Section id="agents" title="Use DuoM from an AI agent">
        <Muted>There are two MCP servers. Use the remote one to let the agent search and plan; use the local one to let it install, with your approval.</Muted>
        <H3>Plugin for Claude Code and Codex</H3>
        <Muted>The quickest way to start. It adds the read-only remote server below and two skills: one checks the MCP servers in your project for risk signals and known vulnerabilities, the other compares servers for a job before you add one. No account or key. Start a new session after installing, then ask “Are the MCP servers in this project safe?”</Muted>
        <Muted>In Claude, open <a href={CLAUDE_PLUGIN_URL} target="_blank" rel="noreferrer" className="text-fg underline">DuoM in the plugin directory</a> and add it there. Or use the commands below.</Muted>
        <Block label="Claude Code">{SAMPLES.pluginClaude}</Block>
        <Block label="Codex">{SAMPLES.pluginCodex}</Block>
        <H3>Remote MCP server (read-only)</H3>
        <Muted>
          Tools: <C>search_catalog</C> (every type, or one), <C>get_item</C> (details and risk signals), <C>get_install_plan</C> (exactly what an install
          would change for your tool), <C>check_servers</C> (risk signals and known vulnerabilities of servers you already use). It never touches your machine. It also tells your agent when these help: when you add or update an MCP server, it can check that one first. The key header is optional.
        </Muted>
        <Block label="Claude Code">{SAMPLES.remoteClaude}</Block>
        <Block label="Cursor (~/.cursor/mcp.json) and other JSON clients">{SAMPLES.remoteJson}</Block>
        <Block label="VS Code (mcp.json)">{SAMPLES.remoteVscode}</Block>
        <Block label="Codex (~/.codex/config.toml; Windows %USERPROFILE%\.codex\config.toml; the key comes from DUOM_API_KEY)">{SAMPLES.remoteCodex}</Block>
        <H3>Local MCP server (can install)</H3>
        <Muted>
          Runs on your machine with <C>{NPX} mcp</C>. Tools: <C>search_catalog</C>, <C>get_item</C> and <C>install_item</C>. Every <C>install_item</C>{" "}
          shows you what will change and the risk signals in your tool and waits for you to approve. If your tool cannot ask you, it installs nothing
          and gives the agent the CLI command to hand to you instead. Undo with <C>{NPX} undo</C>.
        </Muted>
        <Muted>
          It can also run a server for the agent to use right away: <C>use_server</C> starts it once you approve it (you see the exact command, the names of the keys it reads and its risk signals), <C>call_tool</C> uses its tools and <C>stop_server</C> stops it. Approval lasts for the session, and every server stops when it ends. Keys never pass through the agent: put them in <C>~/.duom/keys.env</C> as <C>NAME=value</C>, or in your environment.
        </Muted>
        <Block label="Claude Code">{SAMPLES.localClaude}</Block>
        <Block label="JSON clients">{SAMPLES.localJson}</Block>
        <Muted>Then ask your agent things like &quot;find a skill for writing tests and install it for this project&quot;.</Muted>
      </Section>

      <Section id="rest" title="REST API">
        <Muted>
          JSON over HTTPS, read-only. Base URL: <C>{SITE}</C>. Names in paths keep their slashes, e.g. <C>/api/v1/items/skill/owner/repo/name</C>.
        </Muted>
        <Table
          head={["Endpoint", "Returns"]}
          rows={[
            [<C key="1">GET /api/v1/items</C>, "A ranked page (30) of items: type, name, title, description, risk summary, popularity score (0-100), GitHub stars, weekly downloads."],
            [<C key="2">GET /api/v1/items/&#123;name&#125;</C>, "One item: owner, repository, license, files (skills), members (stacks), risk signals with evidence, install options (MCP)."],
            [<C key="3">GET /api/v1/install/&#123;name&#125;?client=</C>, "What an install changes for one tool. Same data the CLI uses."],
            [<C key="4">GET /api/v1/servers</C>, <span key="4b">MCP servers only; same parameters as <C>/items</C>.</span>],
            [<C key="5">GET /api/v1/changes?package=npm:&#123;name&#125;&amp;from=&amp;to=</C>, "What changed in the code between two versions: what to look at first, then everything, with file and line. Left out, to is the newest release and from the one before it. 10 new readings a minute."],
          ]}
        />
        <Table
          head={["Parameter", "Values"]}
          rows={[
            [<C key="a">type</C>, "mcp, skill, stack, rule, all. Default: all when q is given, else mcp."],
            [<C key="b">q</C>, "Words to find in the name, title or description."],
            [<C key="c">sort</C>, <span key="c2">popular (default; by the <a href="#popularity" className="underline">popularity score</a>), updated, new.</span>],
            [<C key="d">cat</C>, "A category id, e.g. database, browser, dev, security."],
            [<C key="e">run</C>, "MCP only: npx, uvx, docker, remote."],
            [<C key="f">all=1</C>, "MCP only: include entries without a source repository or with test-like names."],
            [<C key="g">page</C>, "0, 1, 2 ... Check hasMore in the response."],
          ]}
        />
        <Block>{SAMPLES.rest}</Block>
      </Section>

      <Section id="makers" title="For makers">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <b className="text-fg">MCP servers</b> appear when you publish them to the official MCP Registry. If your server is under{" "}
            <C>io.github.&lt;your login&gt;/</C>, sign in with that GitHub account to upload its icon on its page (PNG, JPEG or WebP, up to 1 MB).
          </li>
          <li>
            <b className="text-fg">README badge</b>: open the server&apos;s page and click the badge under &quot;README badge&quot; to get the Markdown to paste into
            your README. No sign-in is needed. The badge shows the server&apos;s current risk signals, follows them within a day, and links to the
            server&apos;s page here.
          </li>
          <li>
            <b className="text-fg">Emails about old versions</b> start on January 3, 2027, for servers under <C>io.github.&lt;your login&gt;/</C> once you
            sign in with that GitHub account. You get one when the registry lists a version with known vulnerabilities and a fixed one is out, and another only when a new vulnerability is reported in that version.
          </li>
          <li>
            <b className="text-fg">Skills</b> are imported from a list of public repositories, checked again every day. A skill is listed only if its
            folder or repository has an open license (MIT, Apache-2.0, BSD, ISC, MPL-2.0, CC0, CC-BY, Unlicense) and its SKILL.md has a name and a
            description. Self-service registration is coming:{" "}
            <Link href="/makers" className="underline">
              join the maker waitlist
            </Link>
            .
          </li>
          <li>
            Is something of yours listed that you want removed, or credited wrongly?{" "}
            <Link href="/report" className="underline">
              Tell us
            </Link>
            .
          </li>
          <li>Icons are copied to DuoM and checked; DuoM never loads images from other sites in your browser.</li>
        </ul>
      </Section>

      <Section id="popularity" title="Popularity score">
        <Muted>
          The &quot;Popular&quot; order and the number on each MCP server and skill is a score from 0 to 100. Each part is on a log scale, so a package
          pulled a million times by bots or CI can&apos;t bury everything else, and a remote server with no package to download still scores on
          stars, freshness and verification.
        </Muted>
        <Table
          head={["Part", "Points", "Full points at"]}
          rows={[
            ["GitHub stars of the repo (only when the repo belongs to the server's own GitHub namespace)", "45 × log10(1 + stars) / 5", "100,000 stars"],
            ["Weekly downloads: npm + PyPI packages the registry links to this server", "40 × log10(1 + downloads) / 7", "10,000,000 a week"],
            ["Freshness: days since the last update", "10 × (1 − days / 365)", "updated today; 0 after a year"],
            ["Verified domain namespace (com.stripe/…): the registry checked the domain by DNS or HTTP", "5", ""],
          ]}
        />
        <Muted>
          Downloads count only when the package is really this server&apos;s: the registry checks the package names the server, and for any npm
          package over 1,000 downloads a week DuoM also checks that it declares the same GitHub repository. Numbers refresh once a day, in batches.
          Skills score on their repository&apos;s stars and freshness. Stacks and rules are DuoM&apos;s own and have no score.
        </Muted>
      </Section>

      <Section id="licenses" title="Licenses and credit">
        <Muted>
          Skills are other people&apos;s work. DuoM lists one only under an open license, and decides which license applies in this order: a LICENSE
          file in the skill&apos;s own folder, then the <C>license:</C> field of its SKILL.md, then the repository&apos;s LICENSE. Licenses that forbid
          commercial use are left out.
        </Muted>
        <Muted>
          MIT, Apache-2.0 and similar licenses still require the copyright notice and license text to go with every copy. So every skill install
          includes the license file (the repository&apos;s, when the skill folder has none) and a <C>DUOM-SOURCE.txt</C> with the original repository,
          the commit and the license. Each skill page names the author and links the original repository.
        </Muted>
      </Section>

      <Section id="troubleshooting" title="Troubleshooting">
        <Table
          head={["Problem", "What to do"]}
          rows={[
            ["A server does not connect", <Link key="e" href="/errors" className="underline">Paste the error or your config and find out why</Link>],
            ["No GitHub button on the sign-in page", "This site hasn't set up GitHub sign-in. Use email and password."],
            ["has no documented skills folder / rules file", "That tool has no documented place for this type. Pick another --client, or copy the files by hand."],
            ["already configured / already exists / already in that file", <span key="a">It is installed already. <C>{NPX} remove &lt;name&gt;</C> first, or leave it.</span>],
            ["The config file is not plain JSON", "Your config has comments. Add the server by hand with the config shown on its page."],
            ["No terminal to confirm in", <span key="t">Run the command yourself in a terminal, or add <C>--yes</C> after reading the details.</span>],
            ["A one-click link does nothing", "Your tool may not be installed or may be too old. Use the command or the config instead."],
            ["429 rate_limited", <span key="r">Wait a minute, or use an <a href="#api-keys" className="underline">API key</a>.</span>],
          ]}
        />
      </Section>

      <Section id="self-hosting" title="Self-hosting and development">
        <Muted>Only needed to run your own DuoM or to work on DuoM itself. How to run it, the environment variables and admin setup are in the repository README.</Muted>
      </Section>
    </>
  ),
};
