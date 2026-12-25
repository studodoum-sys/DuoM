import Link from "next/link";
import { Block, C, CLIENT_IDS, H3, McpClientsTable, Muted, NPX, RuleFilesTable, SAMPLES, Section, SITE, SkillFoldersTable, SKILL_TREE, SKILLS_VIDEO, Table, type DocsContent } from "../parts";
import { Video } from "../video";
import { CLAUDE_PLUGIN_URL } from "@/lib/site";

export const zh: DocsContent = {
  intro:
    "DuoM 为你的编程智能体查找 MCP 服务器、技能、规则和现成的组合,检查风险,并用一条命令安装到你使用的工具中。无论通过网站、CLI、REST API 还是 MCP,用法都一样。",
  toc: [
    ["basics", "什么是 MCP、技能、规则和组合?"],
    ["mcp", "深入了解 MCP 服务器"],
    ["skills", "深入了解代理技能"],
    ["rules", "深入了解规则"],
    ["stacks", "深入了解组合"],
    ["what", "DuoM 里有什么"],
    ["quick-start", "快速开始"],
    ["install-mcp", "安装 MCP 服务器"],
    ["install-skill", "安装技能"],
    ["install-rule", "安装规则"],
    ["install-stack", "安装组合"],
    ["cli", "DuoM CLI 参考"],
    ["pull-requests", "检查拉取请求"],
    ["risk", "风险信号"],
    ["pin", "固定版本"],
    ["code", "代码会做什么"],
    ["watch", "关注服务器"],
    ["sign-in", "账户与登录"],
    ["api-keys", "API 密钥"],
    ["agents", "在 AI 智能体中使用 DuoM"],
    ["rest", "REST API"],
    ["makers", "开发者指南"],
    ["popularity", "热度评分"],
    ["licenses", "许可证与署名"],
    ["troubleshooting", "故障排查"],
    ["self-hosting", "自托管与开发"],
  ],
  body: (
    <>
      <Section id="basics" title="什么是 MCP、技能、规则和组合?">
        <p>Claude Code、Cursor、Codex 等 AI 编程代理默认只会对话和改代码。下面四种是给代理增加能力的不同方式。</p>
        <H3>MCP 服务器:代理的手</H3>
        <p>
          让代理直接使用外部服务的程序。有了 GitHub 的 MCP,代理可以读 Issue、开 PR;有了 Notion 的 MCP,可以读写页面。MCP(Model Context Protocol)是这种连接方式的标准。有的服务器在你的电脑上运行(npm、PyPI、Docker),远程服务器则在公司那边,通常只需登录该服务。
        </p>
        <H3>技能:代理的工作手册</H3>
        <p>
          一个含有 SKILL.md 的文件夹,写明如何做好某类任务(有时附带脚本),比如生成 PDF、先写测试。代理平时只知道技能的名称和一句话简介,只有任务需要时才读取全文,所以装很多也负担不大。
        </p>
        <H3>规则:项目的内部规范</H3>
        <p>写在 AGENTS.md、CLAUDE.md 等文件中的编码规则。与技能不同,代理<b>每次任务都会</b>读取。规则只是文字,不会运行任何东西。</p>
        <H3>组合:套餐</H3>
        <p>某个场景(例如 Next.js + Supabase)所需的 MCP 服务器、技能和规则的集合,一条命令全部安装。</p>
        <Table
          head={["当你想要", "选择"]}
          rows={[
            ["让代理直接操作数据库、Slack、支付等外部服务", "MCP 服务器"],
            ["让代理每次都用同一种方式做好某类任务", "技能"],
            ["让代理始终遵守本项目的编码规范", "规则"],
            ["新项目一次配齐所需的一切", "组合"],
          ]}
        />
        <H3>“官方”标记</H3>
        <p>
          由产品背后的公司提供的 MCP 服务器(GitHub、Stripe、Notion、Figma 等)带有<b>官方</b>标记,并排在列表前面。大多数来自官方 MCP Registry;Slack、Asana、HubSpot、Higgsfield、Roblox Studio 等注册表中没有的公司官方服务器,由 DuoM 核对公司文档后添加,其详情页的来源处附有文档链接。
        </p>
      </Section>

      <Section id="mcp" title="深入了解 MCP 服务器">
        <p>MCP 服务器是一种连接器,让代理能直接使用外部服务或你电脑上的程序。MCP(Model Context Protocol)是 Anthropic 在 2024 年 11 月公开的开放标准,所以一个服务器可以同时在 Claude Code、Codex、Cursor、VS Code、Antigravity、Gemini CLI 等工具里使用。</p>
        <H3>分为三部分</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>主机</b>: 你使用的 AI 工具,例如 Claude Code、Cursor。</li>
          <li><b>客户端</b>: 主机里负责与某一个服务器连接的部分,每个服务器一个。</li>
          <li><b>服务器</b>: 与真正的对象通信的程序,例如 GitHub、数据库、浏览器。</li>
        </ul>
        <H3>服务器给代理提供什么</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>工具</b>(tools): 代理调用的操作。例如: 创建 issue、执行查询。</li>
          <li><b>资源</b>(resources): 代理可以读取的数据。例如: 文件、文档。</li>
          <li><b>提示</b>(prompts): 服务器预先准备好的任务指令。</li>
        </ul>
        <p>大多数服务器以工具为主。DuoM 服务器页面上的工具列表就是这些 tools。</p>
        <H3>代理使用 MCP 工具的顺序</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li><b>连接</b>: 工具启动时,运行配置里写的服务器(本地),或连接到它的地址(远程)。</li>
          <li><b>列表</b>: 向服务器询问工具列表,把工具名称、说明和需要的参数告诉代理。</li>
          <li><b>调用</b>: 有符合请求的工具时,代理会调用它。大多数 AI 工具在执行前会先征求你的同意。</li>
          <li><b>结果</b>: 代理读取服务器返回的结果,继续下一步。</li>
        </ol>
        <p>和技能不同,已开启服务器的工具说明通常从一开始就进入代理记住的对话内容(上下文)。不用的服务器最好关掉。</p>
        <H3>本地服务器和远程服务器</H3>
        <Table
          head={["","本地服务器","远程服务器"]}
          rows={[["运行位置","你的电脑(用 npx、uvx、Docker 启动)","服务商自己的服务器(通过地址连接)"],["配置里写","command、args、env","url,需要时加请求头或登录"],["密钥","放在配置文件的 env 里","通常登录该服务"],["适合","你的文件、浏览器、本地程序","公司的服务(issue、文档、支付)"]]}
        />
        <H3>配置的样子</H3>
        <Block label="mcp.json">{SAMPLES.mcpConfig}</Block>
        <p>每个工具存放配置的位置和格式略有不同(Codex 用 TOML)。位置见 <a href="#install-mcp" className="underline">安装 MCP 服务器</a> 里的表格。DuoM 会按你的工具生成这份配置,密钥一栏留空。</p>
        <H3>安装前要确认的事</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>本地服务器在你的电脑上、以你的权限运行。请确认它的源码仓库是公开的。</li>
          <li>固定版本。用 <C>@latest</C> 时,下次启动可能会拉取不同的代码。DuoM 安装的是它检查过的版本。</li>
          <li>密钥会原样保存在配置文件里。不要分享这个文件,也不要提交到仓库。</li>
          <li>如果一个服务器既有读取他人所写内容(issue、网页、邮件)的工具,又有写入的工具,代理可能会照着那些内容里藏的指令去做(提示注入)。DuoM 会把这种组合显示为 <a href="#risk" className="underline">风险信号</a>。</li>
        </ul>
        <Muted>
          <Link href="/?type=mcp" className="text-fg underline">浏览 MCP 服务器 →</Link>
        </Muted>
      </Section>

      <Section id="skills" title="深入了解代理技能">
        <p>技能是给代理的工作手册。就像人第一次做某项工作时会翻开手册,代理也会在需要这项工作时打开技能,按里面写的步骤去做。Claude Code、Codex、Cursor、VS Code、Antigravity 和 Gemini CLI 读取的是同样的技能文件夹。</p>
        <Video {...SKILLS_VIDEO} play="播放" />
        <H3>文件夹里有什么</H3>
        <Block>{SKILL_TREE}</Block>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <C>SKILL.md</C>: 必需: 名称、说明、步骤
          </li>
          <li>
            <C>scripts/</C>: 可选: 代理运行的代码
          </li>
          <li>
            <C>reference.md</C>: 可选: 需要时才读的参考资料
          </li>
        </ul>
        <p>只有 SKILL.md 是必需的。脚本和参考资料只放在需要它们的技能里。</p>
        <H3>SKILL.md 的样子</H3>
        <Block label="SKILL.md">{SAMPLES.skillMd}</Block>
        <p>
          顶部两行 --- 之间是文件头。<C>name</C> 是技能名称,要和文件夹名称一致。<C>description</C> 写的是它做什么、什么时候用。代理根据这段说明判断当前是否需要这个技能,所以写清楚“什么时候用”最重要。文件头下面写步骤。
        </p>
        <H3>代理使用技能的顺序</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <b>启动时</b>: 只读取所有已安装技能的 name 和 description。每个只有一两行,所以装很多也几乎没有负担。
          </li>
          <li>
            <b>接到任务时</b>: 如果请求和某个技能的 description 相符,就读取这个技能的 SKILL.md 正文。
          </li>
          <li>
            <b>需要更多时</b>: 读取正文指向的参考文件,或运行 scripts 里的代码。用不到的文件不会打开。
          </li>
        </ol>
        <p>因为只按需要逐步读取,技能几乎不占用代理记住的对话内容(上下文)。规则(AGENTS.md、CLAUDE.md)正好相反,每次都会从头读到尾。</p>
        <H3>自己做一个</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>新建一个文件夹,在里面写 SKILL.md。文件夹名称和 name 保持一致。</li>
          <li>
            放进所用工具的技能文件夹。位置见 <a href="#install-skill" className="underline">安装技能</a> 里的表格。
          </li>
          <li>重新打开工具或开始新对话,让它做 description 里写的工作。</li>
        </ol>
        <H3>安装前要确认的事</H3>
        <p>技能里的脚本由代理在你的电脑上、以你的权限运行。来源不明的技能,请先读 SKILL.md 和 scripts 文件夹。DuoM 的技能页面会显示原始仓库和许可证,DuoM 会原样安装它检查过的那次提交里的文件夹。</p>
        <Muted>
          <Link href="/?type=skill" className="text-fg underline">浏览技能 →</Link>
        </Muted>
      </Section>

      <Section id="rules" title="深入了解规则">
        <p>规则是放在项目里的指令文件。代理每次开始工作时都会先读它,并照着去做,就像交给新同事的团队工作方式文档。</p>
        <H3>文件名</H3>
        <p><C>AGENTS.md</C> 是 Codex、Cursor、VS Code 等多个工具共同读取的通用格式。Claude Code 读取 <C>CLAUDE.md</C>,Gemini CLI 读取 <C>GEMINI.md</C>。各工具对应的文件见 <a href="#install-rule" className="underline">安装规则</a> 里的表格。</p>
        <H3>写什么</H3>
        <Block label="AGENTS.md">{SAMPLES.agentsMd}</Block>
        <p>写代理只看代码看不出来的东西: 构建和测试命令、代码风格、绝对不要做的事。</p>
        <H3>和技能的区别</H3>
        <Table
          head={["","规则","技能"]}
          rows={[["何时读取","每次工作开始时全部读取","只在需要这项工作时"],["内容","这个项目的做法","做某类任务的方法"],["长度","越短越好","可以较长"],["运行代码","不会","可能会"]]}
        />
        <H3>怎样写好规则</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>简短</b>: 每次都会全部读取,越长越占用代理可用的空间。</li>
          <li><b>具体</b>: 写实际的命令和例子,而不是“写得干净点”这样的话。</li>
          <li><b>按文件夹</b>: 按 AGENTS.md 标准,子文件夹里的 AGENTS.md 适用于那里的工作,离得最近的文件优先。</li>
        </ul>
        <p>用 DuoM 安装规则时,只会在文件末尾加一个带标记的块,你自己写的内容保持不变。</p>
        <Muted>
          <Link href="/?type=rule" className="text-fg underline">浏览规则 →</Link>
        </Muted>
      </Section>

      <Section id="stacks" title="深入了解组合">
        <p>组合是 DuoM 整理好的一套: 把某个场景(例如用 Next.js 和 Supabase 做网页应用)需要的 MCP 服务器、技能和规则一起挑好。</p>
        <H3>例: Next.js + Supabase 组合里有什么</H3>
        <Block>{SAMPLES.stackMembers}</Block>
        <H3>安装时会发生什么</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>把所有成员和风险信号一起列出来,只确认一次。</li>
          <li>MCP 服务器写进工具配置,技能放进技能文件夹,规则写进指令文件。</li>
          <li>需要密钥的服务器会以空值写入。请按各服务器页面的“需要准备”填写。</li>
          <li>已经配置过或工具不支持的成员会跳过。删除时整个组合一次移除。</li>
        </ol>
        <H3>适合这些时候</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>开始新项目,想一次备齐需要的东西</li>
          <li>整个团队需要用同一套配置开始</li>
          <li>还不知道该选什么</li>
        </ul>
        <Muted>
          <Link href="/?type=stack" className="text-fg underline">浏览组合 →</Link>
        </Muted>
      </Section>

      <Section id="what" title="DuoM 里有什么">
        <Table
          head={["类型", "是什么", "安装到哪里", "名称形式"]}
          rows={[
            ["MCP 服务器", "为智能体提供新工具(GitHub、数据库、浏览器等)的程序。", "你的工具的 MCP 配置文件", <C key="m">io.github.owner/repo</C>],
            ["技能", "包含 SKILL.md 的文件夹:智能体在任务需要时加载的说明(有时带脚本)。Claude Code、Codex、Cursor、Antigravity、Gemini CLI 等都读取同一标准。", "你的工具的技能文件夹(见下文)", <C key="s">skill/owner/repo/name</C>],
            ["规则", "DuoM 为某个框架编写的编码规则,智能体每次任务都会读取。", "AGENTS.md、CLAUDE.md 或 GEMINI.md", <C key="r">rule/nextjs</C>],
            ["组合", "针对某种场景(如 Next.js + Supabase)准备好的一组 MCP 服务器、技能和规则。", "每个成员各自的位置", <C key="k">stack/nextjs-supabase</C>],
          ]}
        />
        <Muted>
          MCP 服务器来自官方 MCP Registry,并自动更新。注册表中没有的热门服务器,由 DuoM 核对开发者的 GitHub 仓库和包后添加;开发者发布到注册表后,会换成该条目。技能只从许可证允许的公开 GitHub 仓库导入,并固定在 DuoM 检查过的提交上。规则和组合由 DuoM 编写。
        </Muted>
      </Section>

      <Section id="quick-start" title="快速开始">
        <ol className="list-decimal space-y-2 pl-5">
          <li>用顶部的标签(MCP、技能、组合、规则)或可搜索所有类型的搜索框查找。</li>
          <li>打开项目,阅读右侧的风险信号。高风险用 ⬣ 标记,安装前会要求你确认。</li>
          <li>
            在<b>安装</b>下选择你的工具(下次会记住)。然后点击<b>添加到 …</b>(Cursor、VS Code 和 LM Studio 的一键链接)或复制命令。
          </li>
          <li>
            改主意了? <C>{NPX} remove &lt;名称&gt;</C> 只移除 DuoM 添加的内容,<C>{NPX} undo</C> 撤销上一次添加。
          </li>
        </ol>
        <Block label="在终端中也一样,在项目文件夹里运行">{SAMPLES.quick}</Block>
      </Section>

      <Section id="install-mcp" title="安装 MCP 服务器">
        <Muted>每个服务器页面都会列出你的工具支持的方式。无论哪种方式,安装的都是 DuoM 检查过的版本,而不是 @latest。</Muted>
        <McpClientsTable
          head={["工具", "方式", "配置文件 (macOS / Linux)", "Windows"]}
          how={{ deeplink: "一键链接(也提供命令和配置)", command: "终端命令", snippet: "配置片段", linux: "Linux" }}
        />
        <Muted>
          Claude 应用（网页、电脑和手机）把有地址的服务器作为连接器使用。在服务器页面选择 <b>Claude 应用</b>，然后点击按钮。在你电脑上运行的服务器，只能在电脑版应用中使用。 <Link href="/zh/connectors" className="underline">Claude 连接器推荐</Link>
        </Muted>
        <Muted>
          Antigravity 在应用的 <b>Plugins &gt; Installed &gt; MCP Servers</b> 中连接。远程服务器:点击 <b>+</b> 和 <b>Custom</b>,粘贴地址即可。本地运行的服务器:用 <b>Copy Config File Path</b> 复制文件位置后写入。不支持 SSE 服务器。
        </Muted>
        <Block label="使用 DuoM CLI(适用于上面所有工具;--option 选择其他运行方式)">{SAMPLES.mcp}</Block>
        <Muted>
          API 密钥永远不会放进链接或命令中。配置里是空值(例如 <C>&quot;GITHUB_TOKEN&quot;: &quot;&quot;</C>),需要填写什么列在页面的<b>所需内容</b>里。
          DuoM 永远看不到你的密钥。
        </Muted>
      </Section>

      <Section id="install-skill" title="安装技能">
        <p>要装到 Claude 应用，请在技能页面选择 Claude 应用，下载 ZIP 后上传到 claude.ai/plugins。以下是编程工具的安装方法。</p>
        <Muted>
          技能是一个文件夹。安装就是把 DuoM 检查过的那个提交中的文件夹,复制到你的工具读取技能的位置。默认安装到当前项目;加上 <C>--global</C>{" "}
          可在所有项目中使用。
        </Muted>
        <SkillFoldersTable head={["工具", "项目文件夹", "使用 --global 时", "参考文档"]} unsupported="不支持:没有文档记载的技能文件夹" docs="文档" />
        <Block>{SAMPLES.skill}</Block>
        <Muted>
          不加 <C>--client</C> 时,技能会放到 <C>.agents/skills</C>,这是 Codex、Cursor、VS Code、Antigravity 和 Gemini CLI 共同读取的文件夹。Claude Code 不读取它,
          所以请加上 <C>--client claude-code</C>。上面的每个文件夹都来自对应工具的官方文档(2026 年 12 月核实);没有文档记载文件夹的工具会被拒绝,而不是靠猜。
          Gemini CLI 将技能标为较新的功能,部分 Cursor 用户反映 <C>.agents/skills</C> 识别不稳定,所以 DuoM 为 Cursor 使用 <C>.cursor/skills</C>。DuoM
          不会覆盖已存在的文件夹。技能的许可证文件和注明来源的 <C>DUOM-SOURCE.txt</C> 会一并安装。
        </Muted>
      </Section>

      <Section id="install-rule" title="安装规则">
        <Muted>
          规则是一段文字,添加到智能体每次任务都会读取的说明文件中。DuoM 从不改写该文件:只在末尾的标记之间(<C>&lt;!-- duom:rule/nextjs --&gt;</C> …{" "}
          <C>&lt;!-- /duom:rule/nextjs --&gt;</C>)添加一个区块。同一规则不会重复添加,<C>{NPX} remove rule/nextjs</C> 只移除该区块,你之后对文件的修改都会保留。
        </Muted>
        <RuleFilesTable head={["工具", "项目中的文件"]} unsupported="不支持:没有文档记载的规则文件" />
        <Muted>
          Claude Code 读取 <C>CLAUDE.md</C>,只有在没有 CLAUDE.md 时才读取 <C>AGENTS.md</C>。因此当项目有 AGENTS.md 但没有 CLAUDE.md 时,DuoM 会创建以{" "}
          <C>@AGENTS.md</C> 开头的 CLAUDE.md(Anthropic 文档中的导入方式),AGENTS.md 仍会被读取。如果规则已经在 CLAUDE.md 导入的 AGENTS.md 中,DuoM
          不会再次添加,这样 Claude 不会读两遍。
        </Muted>
        <Block>{SAMPLES.rule}</Block>
      </Section>

      <Section id="install-stack" title="安装组合">
        <Muted>
          组合会安装所有成员:MCP 服务器写入工具配置,技能放入技能文件夹,规则写入说明文件。你会先看到所有成员及其风险信号,只需确认一次。无法安装的成员
          (例如已配置,或你的工具没有放这类内容的位置)会被跳过,其余继续安装。<C>{NPX} remove stack/nextjs-supabase</C> 可以把整个组合移除。
        </Muted>
        <Block>{SAMPLES.stack}</Block>
        <Muted>
          包含 MCP 服务器的组合需要 <C>--client</C>,因为每个工具的 MCP 配置文件不同。
        </Muted>
      </Section>

      <Section id="cli" title="DuoM CLI 参考">
        <Muted>
          需要 Node.js 20 或更高版本,无需预先安装。不写版本的命令会运行 npm 上的最新版。只有留在智能体里的 MCP 服务器配置会写明版本(<C>@duom/cli@1.4</C>):它会一直运行,这样大的改动不会自动进来。写入任何内容前,它会显示将要
          改变的内容和风险信号,然后询问你。存在高风险信号时必须手动输入 <C>yes</C>,仅用 <C>--yes</C> 无法跳过。
        </Muted>
        <Block>{SAMPLES.cli}</Block>
        <Table
          head={["命令", "作用"]}
          rows={[
            [<C key="a">add</C>, "检查、显示变更、询问,然后安装。"],
            [<C key="r">remove</C>, "移除你添加过的某一项,无论多久以前(组合名称会移除其所有成员)。"],
            [<C key="u">undo</C>, "显示上一次 add 或 fix 在哪里改了什么,询问后再撤销。"],
            [<C key="ch">check</C>, "在安装前检查：直接粘贴以 claude mcp add 或 npx 开头的命令，或服务器地址。不会安装或运行任何东西。"],
            [<C key="au">audit</C>, "检查 AI 工具中已有的 MCP 服务器的风险信号和已知漏洞。不做任何修改。"],
            [<C key="f">fix</C>, "把有已知问题的固定版本换成推荐的版本。先显示所有改动，只询问一次。可以用 undo 恢复。"],
            [<C key="di">diff</C>, "更新之前，显示 npm 或 PyPI 软件包两个版本之间代码的变化。不会运行任何东西。"],
            [<C key="w">watch</C>, "Claude Code 启动时每个文件夹每天检查一次，只提醒新问题。会在 Claude Code 设置中加入一个钩子，watch off 会将其移除。"],
            [<C key="m">mcp</C>, "启动供智能体使用的本地 MCP 服务器(见“在 AI 智能体中使用 DuoM”)。"],
          ]}
        />
        <Table
          head={["选项", "含义"]}
          rows={[
            [<C key="1">--client</C>, `你的工具:${CLIENT_IDS}。安装 MCP 服务器及包含它们的组合时必需。`],
            [<C key="2">--global</C>, "技能:安装到主目录,供所有项目使用。"],
            [<C key="3">--option N</C>, "MCP 服务器:有多种运行方式时使用第 N 个安装选项(0 为第一个)。"],
            [<C key="4">--yes</C>, "跳过安装或修复前的询问。没有可询问的终端时需要。"],
            [<C key="5">--allow-high</C>, "即使有高风险信号也不询问直接安装。请在阅读信号后再使用。"],
          ]}
        />
        <Table
          head={["环境变量", "含义"]}
          rows={[
            [<C key="a">DUOM_API_URL</C>, "仅用于自托管的 DuoM(见“自托管”)。使用本站时请不要设置。"],
            [<C key="b">DUOM_API_KEY</C>, "可选的 API 密钥,用于更高的请求频率限制。"],
          ]}
        />
        <Muted>
          安装记录保存在 <C>~/.duom/history.json</C>,DuoM 修改前每个文件的安全副本保存在 <C>~/.duom/backups/</C>。<C>remove</C> 和 <C>undo</C> 不会用副本覆盖
          你的文件:它们只移除 DuoM 的条目(一个 MCP 服务器条目、一个规则区块、一个技能文件夹),所以你之后的修改都会保留。<C>fix</C> 之后的 <C>undo</C> 只恢复旧版本。
        </Muted>
      </Section>

      <Section id="pull-requests" title="检查拉取请求">
        <Muted>DuoM Check 是一个 GitHub Action。当拉取请求修改 MCP 配置文件时,它会在对应的行上标出风险信号、固定版本的已知漏洞、明文写入的密钥和开放范围过大的文件夹。不需要账号或 API 密钥。</Muted>
        <Block label=".github/workflows/duom-check.yml">{SAMPLES.check}</Block>
        <Muted>每周会重新检查同样的文件,所以固定版本之后才公开的漏洞也会让检查失败,GitHub 会发邮件通知你。出现高风险信号时检查失败。想更严格,请添加 <C>with: {"{ fail-on: medium }"}</C>;只想报告,请设为 <C>never</C>。长编号是确切的提交。写 <C>@v1</C> 也可以,但标签可能会被移到别的代码上。写提交号时,新版本不会自动更新。只会向 DuoM 发送包名、固定的版本和服务器地址。不检查仓库中的技能。无法连接 DuoM 时会给出警告,不会因为未能查询的服务器而失败。</Muted>
        <p>
          <a href="https://github.com/marketplace/actions/duom-check" target="_blank" rel="noopener noreferrer" className="underline">
            在 GitHub Marketplace 查看 DuoM Check
          </a>
        </p>
      </Section>

      <Section id="risk" title="风险信号">
        <Muted>信号是安装前值得一看的内容及其依据。它们不是结论:没有信号不代表安全,有信号也不代表恶意。</Muted>
        <Table
          head={["类型", "DuoM 检查什么"]}
          rows={[
            ["MCP 服务器", "注册表元数据:明文 HTTP 远程地址、未固定的版本、可访问整台机器的 Docker、写入配置的密钥、没有源码仓库。已知漏洞来自 OSV 和作者在自己 GitHub 仓库发布的安全公告，按公布的严重程度显示，没有公布时显示为高；已有修复版本但注册表尚未更新时，前 30 天显示为提示，之后显示为低风险信号；npm、PyPI 和 mcpb 包还会检查服务器自身的代码(安装脚本、隐藏执行的代码、下载即执行、发送密钥文件)。Docker 镜像、可执行文件和远程服务器显示“无法查看代码”。npm 和 PyPI 包，以及无需登录即可打开的远程服务器，还会读取工具说明，如果其中要求智能体向用户隐瞒内容或读取私密文件，会显示为注意。 也会检查 npm 和 PyPI 包今天安装的直接依赖是否有已知漏洞，并显示为低（恶意软件报告显示为高）。DuoM 无法判断服务器是否真的用到有漏洞的代码。只在更新的主版本中修复的漏洞无法通过小更新获得，因此不计入数量，只作为参考提示显示。deps.dev 大约在发布一周后才计算新版本的依赖，在此之前无法检查。"],
            [
              "技能",
              "技能的每个文件:隐藏文字的不可见字符(skill.hidden-text)、藏在 HTML 注释里的指令、把密钥文件或密钥发送到网址(skill.exfil-instruction)、下载并运行代码(skill.remote-exec),以及是否附带脚本(skill.scripts)。",
            ],
            ["你的配置", "检查配置时查看:明文写入的密钥、未固定的版本,以及开放范围过大的文件夹(整台电脑、主文件夹,或 ~/.ssh 这类存有密钥的文件夹)。密钥和文件夹路径不会发送给 DuoM。"],
            ["规则", "由 DuoM 编写,是智能体读取的纯文本。不会运行任何东西。"],
            ["组合", "汇总显示所有成员的信号。"],
          ]}
        />
        <Table
          head={["级别", "会发生什么"]}
          rows={[
            [<span key="h" className="text-sev-high">⬣ 高</span>, "在网站、CLI 和本地 MCP 服务器中安装时,都需要明确确认。"],
            [<span key="m" className="text-sev-medium">▲ 注意 (medium)</span>, "显示在列表和页面上。安装前请阅读。"],
            [<span key="l" className="text-sev-low">● 低 / 信息</span>, "作为参考显示在页面上。信息不计入信号数量，但徽章上可能显示 info。"],
          ]}
        />
        <H3>安全验证</H3>
        <Muted>服务器页面上的“DuoM 安全验证”显示某个版本是否满足以下 6 项条件。只有 6 项全部满足时才显示“已通过”。</Muted>
        <Table
          head={["条件", "如何检查"]}
          rows={[
            ["代码", "读过软件包中的每一个代码文件。"],
            ["漏洞", "对于服务器和它直接使用的软件包，OSV 和作者都没有公布漏洞。这些软件包再引入的内容不在检查范围内。如果所用软件包的问题只会在超大输入时让服务器停止，并且只在新的主版本中修复，DuoM 读过后会算作通过，并写在页面上(目前只有 zod 3 的 GHSA-mrhx-c7xc-m3w5)。"],
            ["风险信号", "除参考信息外，一个也没有。"],
            ["安装", "安装时不会自动运行代码，也没有来自注册表之外的软件包。"],
            ["公开源代码", "npm 或 PyPI 的构建记录指向的正是这个文件和服务器登记的仓库。没有记录时，DuoM 会下载该仓库的代码，与软件包的代码文件逐一比对；合并而成的文件会先从源代码重新构建再比较。全部一致才算通过。"],
            ["7 天", "签名或发布到注册表已满 7 天。大多数恶意版本会在几天内被举报。"],
          ]}
        />
        <Muted>这不是安全保证。远程服务器、Docker 镜像、没有固定版本的服务器，以及还没有读过代码的新版本不显示这一行。签名本身由 npm 和 PyPI 在发布时验证，DuoM 检查文件和仓库是否一致。</Muted>
      </Section>

      <Section id="pin" title="固定版本">
        <Muted>
          如果没有写版本，每次启动都会运行最新版本。在
          <Link href="/check" className="underline">
            检查
          </Link>
          页面粘贴配置并检查，然后点击“固定版本”，就能拿回写好 DuoM 推荐版本的配置。
        </Muted>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>选择发布已满 7 天的版本中最新的一个。在被报告为恶意软件的 9 个 MCP 软件包中，8 个在发布后 3 天内被报告，1 个用了两周（2026 年 12 月）。</li>
          <li>如果 DuoM 读到的代码能运行程序或删除文件，就等 14 天。能避开已知问题的版本，不会等超过 7 天。</li>
          <li>不会选择在 OSV 上有恶意软件报告或已知漏洞的版本、作者撤回的版本和测试版。</li>
          <li>如果只有更新的版本修复了已知问题，即使未满 7 天也会推荐它，并注明原因。</li>
          <li>如果你已固定的版本发布还不到 7 天，检查时会告诉你。这只是提示，不是风险信号，GitHub Action 也不会因此失败。</li>
          <li>已经写好的版本只有在存在已知问题时才会更改。<C>^1.2.0</C> 这样的范围保持不变。</li>
        </ul>
        <Muted>这并不保证安全。尚未被报告的问题无法得知，软件包加载的其他软件包、远程服务器和 Docker 也不会被固定。固定之后安全修复也不会自动到来，请不时重新检查。</Muted>
        <Muted>配置和密钥只在浏览器中处理。DuoM 只会再次收到检查时已发送的软件包名称。Claude Code 的 <C>~/.claude.json</C> 还保存着工作记录，所以不会整个返回，只告诉你要改的文字。</Muted>
      </Section>

      <Section id="code" title="代码会做什么，以及有什么变化">
        <Muted>
          对列表中的每个 npm 和 PyPI 服务器，DuoM 会下载软件包并在不运行的情况下读取代码。找到的内容显示在服务器页面上，点击条目可以打开对应的代码行：连接的地址、读取的设置（注册信息中没有写明的会单独列出）、运行的程序、写入、删除或读取的文件、把文本当代码运行的地方、安装时运行的内容，以及发布它的 npm 账号。对每个功能，还会跟踪它背后的代码（包括其他文件），说明这些代码能做什么。
        </Muted>
        <Muted>
          它也会跨行跟踪数据的去向。全部环境变量或机密文件被放进请求（<C>code.env-exfil</C>、<C>code.exfil</C>），隐藏或下载的文本被当作代码运行（<C>code.decode-exec</C>、<C>code.download-eval</C>），以及把每封邮件的密送副本发到代码中写死的地址（<C>code.fixed-bcc</C>），都是高风险信号。
        </Muted>
        <Muted>
          它也会查找悄悄启动的方式。每次启动 Python 都会运行的文件（<C>code.python-start</C>）、藏在数百个空格后面的代码（<C>code.far-right</C>）、只是名为 .py 的程序（<C>code.disguised</C>）是注意信号。来自注册表之外的部件（<C>code.outside-dep</C>）是低信号。
        </Muted>
        <Muted>
          <Link href="/compare" className="underline">
            比较两个版本
          </Link>
          ，可以在更新之前比较任意 npm 或 PyPI 软件包的两个版本，也可以使用下面的命令。首先显示新的风险信号、以前不是维护者的发布账号、消失的签名、新的安装脚本和以前没有的行为；然后显示其余所有差异，功能说明的变化会逐词标出。
        </Muted>
        <Block>{SAMPLES.diff}</Block>
        <Muted>
          有些内容看不到：运行时才生成的值只会显示为“运行时才决定”，原生程序、Docker 镜像和之后才下载的代码不会被读取。先读取热门服务器，新版本通常在发布后的第二天夜里读取。没有列出并不代表不会发生。
        </Muted>
      </Section>

      <Section id="watch" title="关注服务器">
        <Muted>关注你使用的服务器后，需要查看时 DuoM 会发邮件通知你。需要登录，并且只能关注带有 npm 或 PyPI 包的服务器。</Muted>
        <Table
          head={["","工作方式"]}
          rows={[
            ["开始", <span key="0">在服务器页面，或在<Link href="/check" className="underline">检查</Link>结果下方点击“有问题时发邮件给我”。</span>],
            ["什么时候发邮件", "你关注的版本出现新的安全问题（公告）、大版本更新（新的主版本，1.x 到 2.0）发布，或新版本出现以前没有的行为（新地址、新程序、删除文件等）时。关注之前已有的情况不会发送。"],
            ["关注哪个版本", "注册表所列的版本。如果配置中写了版本，并在检查结果中点击了按钮，则为该版本。更新版本后，请重新检查并再次点击。"],
            ["频率", "所有关注的服务器合计每天最多一封。如果 30 天内什么都没发生，会发一封告诉你。顶部的铃铛也会显示同样的消息。"],
            ["停止", <span key="3">在<Link href="/account" className="underline">设置</Link>中移除服务器，或点击邮件底部的“停止接收邮件”。</span>],
          ]}
        />
        <Muted>
          终端中的{" "}
          <C>watch</C>
          {" "}会在 Claude Code 启动时检查你电脑上的配置，不会发送邮件。
        </Muted>
      </Section>

      <Section id="sign-in" title="账户与登录">
        <Muted>
          浏览和安装不需要账户。创建 API 密钥,或者你发布了 MCP 服务器并想更换其图标时,请登录。打开
          <Link href="/sign-in" className="underline">
            登录
          </Link>
          ,使用 Google、GitHub,或邮箱和密码(10 个字符以上)。使用 Google 或 GitHub 时,DuoM 只获取你的名字、邮箱和头像,不会访问你的邮件、文件或仓库。在
          <Link href="/account" className="underline">
            设置
          </Link>
          中可以修改名字和密码、退出其他设备、选择语言和主题,以及删除账户。
        </Muted>
        <Muted>
          更换服务器图标需要 GitHub 登录,因为 DuoM 以此确认 <C>io.github.&lt;登录名&gt;/</C> 下的服务器属于你。
        </Muted>
      </Section>

      <Section id="api-keys" title="API 密钥">
        <Muted>读取 DuoM 不需要密钥。有了密钥，上限会提高，用密钥发出的请求会关联到你的账户。密钥只能读取目录，无法修改任何内容。密钥在测试版期间免费，在此期间注册的账户之后也一直免费。</Muted>
        <Table
          head={["", "没有密钥", "有密钥"]}
          rows={[
            ["请求", "每个 IP 地址每分钟 30 次", "每分钟 300 次"],
            ["API 搜索", "MCP 服务器", "MCP 服务器、技能、组合、规则"],
            ["技能、规则", "每天安装 50 个", "无每日上限"],
          ]}
        />
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            登录后打开
            <Link href="/account/keys" className="underline">
              API 密钥
            </Link>
            ,给密钥起个名字(例如 &quot;laptop&quot; 或 &quot;CI&quot;),并选择过期时间:30 天、90 天或永不过期。
          </li>
          <li>
            立即复制密钥。它的形式是 <C>duom_live_</C> 后跟 32 个字母和数字,只显示一次:DuoM 只保存指纹(SHA-256 哈希),所以包括 DuoM 在内,谁都无法再次显示它。
          </li>
          <li>
            密钥下方会显示已填好你的密钥的 Claude Code、Cursor、VS Code、Codex、CLI 和 curl 配置:选择工具并复制。它们都通过 <C>Authorization</C> 请求头发送。
            切勿把密钥放进 URL。
          </li>
          <li>丢失或泄露了?在同一页面吊销并新建一个。吊销的密钥立即失效。最多可同时有 20 个有效密钥。</li>
        </ol>
        <Block label="CLI 和本地 MCP 服务器读取 DUOM_API_KEY(Windows 上 setx 对新开的终端生效)">{SAMPLES.keys}</Block>
        <Table
          head={["响应", "含义"]}
          rows={[
            ["401 invalid_api_key", "密钥错误、已过期或已吊销。不带密钥的请求仍按匿名限制正常工作。"],
            ["429 rate_limited", <span key="r">本分钟请求过多。请等待 <C>retry-after</C> 请求头中的秒数。</span>],
          ]}
        />
      </Section>

      <Section id="agents" title="在 AI 智能体中使用 DuoM">
        <Muted>有两个 MCP 服务器。只让智能体搜索和规划时用远程服务器;让它在你批准后安装时用本地服务器。</Muted>
        <H3>Claude Code 和 Codex 插件</H3>
        <Muted>最快的开始方式。它会添加下面的只读远程服务器和两个技能：一个检查项目中 MCP 服务器的风险信号和已知漏洞，另一个在添加之前比较服务器。无需账户或密钥。安装后打开新会话，问一句“这个项目的 MCP 服务器安全吗？”</Muted>
        <Muted>在 Claude 中，打开<a href={CLAUDE_PLUGIN_URL} target="_blank" rel="noreferrer" className="text-fg underline">插件目录中的 DuoM 页面</a>即可直接添加。也可以使用下面的命令安装。</Muted>
        <Block label="Claude Code">{SAMPLES.pluginClaude}</Block>
        <Block label="Codex">{SAMPLES.pluginCodex}</Block>
        <H3>远程 MCP 服务器(只读)</H3>
        <Muted>
          工具:<C>search_catalog</C>(所有类型或某一类型)、<C>get_item</C>(详情和风险信号)、<C>get_install_plan</C>(安装到你的工具时具体会改变什么)、<C>check_servers</C>(正在使用的服务器的风险信号和已知漏洞)。
          它从不接触你的机器。它还会告诉智能体何时使用这些工具,因此在你添加或更新 MCP 服务器时可以先检查。密钥请求头是可选的。
        </Muted>
        <Block label="Claude Code">{SAMPLES.remoteClaude}</Block>
        <Block label="Cursor (~/.cursor/mcp.json) 及其他 JSON 客户端">{SAMPLES.remoteJson}</Block>
        <Block label="VS Code (mcp.json)">{SAMPLES.remoteVscode}</Block>
        <Block label="Codex (~/.codex/config.toml;Windows 为 %USERPROFILE%\.codex\config.toml;密钥来自 DUOM_API_KEY)">{SAMPLES.remoteCodex}</Block>
        <H3>本地 MCP 服务器(可安装)</H3>
        <Muted>
          通过 <C>{NPX} mcp</C> 在你的机器上运行。工具:<C>search_catalog</C>、<C>get_item</C> 和 <C>install_item</C>。每次 <C>install_item</C> 都会在你的工具中
          显示将要改变的内容和风险信号,并等待你批准。如果你的工具无法询问你,它什么都不安装,而是把 CLI 命令交给智能体转给你。用 <C>{NPX} undo</C> 撤销。
        </Muted>
        <Muted>
          智能体也可以当场启动服务器并使用它。<C>use_server</C> 只在第一次请求批准(显示将运行的命令、读取的密钥名称和风险信号),然后启动服务器;<C>call_tool</C> 调用它的工具,<C>stop_server</C> 停止它。批准在会话期间有效,会话结束时所有服务器都会停止。密钥不经过智能体:以 <C>NAME=value</C> 的形式写入 <C>~/.duom/keys.env</C>,或设置为环境变量。
        </Muted>
        <Block label="Claude Code">{SAMPLES.localClaude}</Block>
        <Block label="JSON 客户端">{SAMPLES.localJson}</Block>
        <Muted>然后对智能体说,例如“找一个写测试用的技能,并安装到这个项目”。</Muted>
      </Section>

      <Section id="rest" title="REST API">
        <Muted>
          通过 HTTPS 的 JSON,只读。基础 URL:<C>{SITE}</C>。路径中的名称保留斜杠,例如 <C>/api/v1/items/skill/owner/repo/name</C>。
        </Muted>
        <Table
          head={["端点", "返回"]}
          rows={[
            [<C key="1">GET /api/v1/items</C>, "按排名的一页项目(30 个):类型、名称、标题、描述、风险摘要、热度评分(0-100)、GitHub 星标、每周下载量。"],
            [<C key="2">GET /api/v1/items/&#123;name&#125;</C>, "单个项目:所有者、仓库、许可证、文件(技能)、成员(组合)、带依据的风险信号、安装选项(MCP)。"],
            [<C key="3">GET /api/v1/install/&#123;name&#125;?client=</C>, "安装到某个工具时会改变什么。与 CLI 使用的数据相同。"],
            [<C key="4">GET /api/v1/servers</C>, <span key="4b">仅 MCP 服务器;参数与 <C>/items</C> 相同。</span>],
            [<C key="5">GET /api/v1/changes?package=npm:&#123;name&#125;&amp;from=&amp;to=</C>, "两个版本之间代码的变化：先看什么，然后是全部内容，附文件和行号。省略时，to 为最新版本，from 为它的前一个版本。每分钟最多新读取 10 个。"],
          ]}
        />
        <Table
          head={["参数", "取值"]}
          rows={[
            [<C key="a">type</C>, "mcp、skill、stack、rule、all。默认:有 q 时为 all,否则为 mcp。"],
            [<C key="b">q</C>, "在名称、标题或描述中查找的词。"],
            [<C key="c">sort</C>, <span key="c2">popular(默认,按<a href="#popularity" className="underline">热度评分</a>)、updated、new。</span>],
            [<C key="d">cat</C>, "分类 id,例如 database、browser、dev、security。"],
            [<C key="e">run</C>, "仅 MCP:npx、uvx、docker、remote。"],
            [<C key="f">all=1</C>, "仅 MCP:包括没有源码仓库或名称像测试的条目。"],
            [<C key="g">page</C>, "0、1、2 ... 请查看响应中的 hasMore。"],
          ]}
        />
        <Block>{SAMPLES.rest}</Block>
      </Section>

      <Section id="makers" title="开发者指南">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <b className="text-fg">MCP 服务器</b>发布到官方 MCP Registry 后就会出现。如果你的服务器在 <C>io.github.&lt;你的登录名&gt;/</C> 下,用该 GitHub
            账户登录即可在服务器页面上传图标(PNG、JPEG 或 WebP,最大 1 MB)。
          </li>
          <li>
            <b className="text-fg">README 徽章</b>:在服务器页面的「README 徽章」中点击徽章,即可得到粘贴到 README 的 Markdown 代码,无需登录。徽章显示该服务器当前的风险信号,
            信号变化后一天内更新,点击会打开 DuoM 上该服务器的页面。
          </li>
          <li>
            <b className="text-fg">旧版本提醒邮件</b>从 2027 年 1 月 3 日开始。服务器在 <C>io.github.&lt;你的登录名&gt;/</C> 下，且你用该 GitHub
            账户登录过时，如果注册表列出的版本有已知漏洞而修复版本已发布，我们会发一次邮件。只有该版本又出现新漏洞时才会再发。
          </li>
          <li>
            <b className="text-fg">技能</b>从一组公开仓库导入,每天重新检查。只有当文件夹或仓库采用开放许可证(MIT、Apache-2.0、BSD、ISC、MPL-2.0、CC0、CC-BY、
            Unlicense),且 SKILL.md 有名称和描述时才会收录。自助登记即将推出:
            <Link href="/makers" className="underline">
              加入开发者候补名单
            </Link>
            。
          </li>
          <li>
            你的作品被收录但想下架,或署名有误?
            <Link href="/report" className="underline">
              告诉我们
            </Link>
            。
          </li>
          <li>图标会复制到 DuoM 并经过检查;DuoM 从不在你的浏览器中加载其他网站的图片。</li>
        </ul>
      </Section>

      <Section id="popularity" title="热度评分">
        <Muted>
          “热门”排序以及每个 MCP 服务器和技能上的数字,是 0 到 100 的评分。每一项都按对数计算,所以被机器人或 CI 下载上百万次的包不会压过其他所有项目,
          没有可下载包的远程服务器也能凭星标、新鲜度和认证获得分数。
        </Muted>
        <Table
          head={["项目", "分数", "满分条件"]}
          rows={[
            ["仓库的 GitHub 星标(仅当仓库属于服务器自己的 GitHub 命名空间时)", "45 × log10(1 + 星标) / 5", "100,000 星"],
            ["每周下载量:注册表关联到此服务器的 npm + PyPI 包", "40 × log10(1 + 下载量) / 7", "每周 10,000,000 次"],
            ["新鲜度:距上次更新的天数", "10 × (1 − 天数 / 365)", "今天更新;一年后为 0"],
            ["已验证的域名命名空间(com.stripe/…):注册表已通过 DNS 或 HTTP 验证域名", "5", ""],
          ]}
        />
        <Muted>
          只有当包确实属于该服务器时才计入下载量:注册表会检查包是否指向该服务器,对于每周下载超过 1,000 次的 npm 包,DuoM 还会检查它是否声明了同一个 GitHub
          仓库。数据每天分批刷新一次。技能按其仓库的星标和新鲜度评分。组合和规则由 DuoM 自己编写,没有评分。
        </Muted>
      </Section>

      <Section id="licenses" title="许可证与署名">
        <Muted>
          技能是他人的作品。DuoM 只收录开放许可证的技能,并按以下顺序确定适用的许可证:技能自身文件夹中的 LICENSE 文件,然后是 SKILL.md 的 <C>license:</C>{" "}
          字段,最后是仓库的 LICENSE。禁止商业使用的许可证会被排除。
        </Muted>
        <Muted>
          MIT、Apache-2.0 等许可证仍要求每份副本都附带版权声明和许可证文本。因此每次安装技能都会包含许可证文件(技能文件夹没有时使用仓库的)和一个注明原始仓库、
          提交和许可证的 <C>DUOM-SOURCE.txt</C>。每个技能页面都会署名作者并链接到原始仓库。
        </Muted>
      </Section>

      <Section id="troubleshooting" title="故障排查">
        <Table
          head={["问题", "解决方法"]}
          rows={[
            ["服务器连接不上", <Link key="e" href="/errors" className="underline">粘贴错误信息或配置，查找原因</Link>],
            ["登录页面没有 GitHub 按钮", "本站尚未配置 GitHub 登录。请使用邮箱和密码。"],
            ["has no documented skills folder / rules file", "该工具没有为此类型记载的位置。请选择其他 --client,或手动复制文件。"],
            ["already configured / already exists / already in that file", <span key="a">已经安装过了。请先运行 <C>{NPX} remove &lt;名称&gt;</C>,或保持不变。</span>],
            ["The config file is not plain JSON", "你的配置文件中有注释。请参照页面上的配置手动添加服务器。"],
            ["No terminal to confirm in", <span key="t">请自己在终端中运行命令,或在阅读详情后加上 <C>--yes</C>。</span>],
            ["一键链接没有反应", "你的工具可能未安装或版本太旧。请改用命令或配置。"],
            ["429 rate_limited", <span key="r">等待一分钟,或使用 <a href="#api-keys" className="underline">API 密钥</a>。</span>],
          ]}
        />
      </Section>

      <Section id="self-hosting" title="自托管与开发">
        <Muted>仅在自行运行 DuoM 或开发 DuoM 本身时需要。运行方法、环境变量和管理员设置见仓库 README。</Muted>
      </Section>
    </>
  ),
};
