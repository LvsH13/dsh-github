/**
 * dsh-github — GitPub host half.
 *
 * Exposes a same-origin JSON route (`/_dsh/github`) that the Settings page
 * uses to publish a local plugin to GitHub.
 *
 * Flow: the panel lists local plugins (agent presets + web plugins), then
 * "发布到 GitHub" calls `gitpub.start`, which:
 *   1. validates the GitHub token (fast fail in the panel);
 *   2. resolves the selected plugin's source directory;
 *   3. probes git availability (`gitpub.checkGit` is also exposed);
 *   4. creates a dedicated session workspace under `<workspace>\.gitpub\<repo>`,
 *      writes the token into a secrets file there (kept out of chat logs);
 *   5. creates a NEW DSH session (default agent preset, current default
 *      model) whose first user message is a complete task brief; the AI in
 *      that session then owns the whole publish pipeline — repo creation,
 *      `dsh-plugin` topic, copying the plugin source, bilingual README
 *      design, LICENSE, git commit/push — and every later iteration
 *      (screenshots, layout tweaks, fixes) happens in that same session.
 *
 * The harness process itself has working TLS (Node/OpenSSL), so GitHub REST
 * calls use global fetch directly. git itself is probed here but installed
 * (if missing) by the AI session, not by this process.
 */

const ROUTE = '/_dsh/github';

// ---------------------------------------------------------------- helpers

function quotePs(s) {
  return "'" + String(s).replace(/'/g, "''") + "'";
}

async function runShell(ctx, command, opts) {
  const shell = ctx.get('shell');
  if (!shell) throw new Error('shell 服务不可用');
  const request = { command, timeoutMs: 180000, stdoutMaxBytes: 1048576 };
  if (opts && opts.workdir) request.workdir = opts.workdir;
  if (opts && opts.env) request.env = opts.env;
  const spec = shell.resolve(request);
  const res = await shell.run(spec);
  const out = (res.stdout && res.stdout.text) || '';
  const err = (res.stderr && res.stderr.text) || '';
  if (res.exitCode !== 0) {
    throw new Error('命令执行失败(exit ' + res.exitCode + '): ' + (err || out).slice(0, 600));
  }
  return out;
}

/** Run a shell command without throwing; returns { ok, out, err }. */
async function softRunShell(ctx, command, opts) {
  const shell = ctx.get('shell');
  if (!shell) return { ok: false, out: '', err: 'shell 服务不可用' };
  const request = { command, timeoutMs: 30000, stdoutMaxBytes: 262144 };
  if (opts && opts.workdir) request.workdir = opts.workdir;
  try {
    const spec = shell.resolve(request);
    const res = await shell.run(spec);
    const out = (res.stdout && res.stdout.text) || '';
    const err = (res.stderr && res.stderr.text) || '';
    return { ok: res.exitCode === 0, out, err, exitCode: res.exitCode };
  } catch (e) {
    return { ok: false, out: '', err: String((e && e.message) || e) };
  }
}

async function workspaceRoot(ctx) {
  const fs = ctx.get('fs');
  if (!fs) throw new Error('fs 服务不可用');
  const root = await fs.resolve('.');
  return fs.processPath(root);
}

function newId(prefix) {
  const rand = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID()
    : (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + Math.random().toString(36).slice(2, 10));
  return prefix + rand;
}

async function ghApi(method, path, token, body) {
  const hasBody = body !== undefined && body !== null;
  const res = await fetch('https://api.github.com' + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + token,
      'User-Agent': 'dsh-github',
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: hasBody ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  const text = await res.text();
  if (res.status < 200 || res.status >= 300) {
    throw new Error('GitHub API ' + method + ' ' + path + ' 失败(' + res.status + '): ' + String(text || '').slice(0, 400));
  }
  if (!text) return null;
  return JSON.parse(text);
}

// ------------------------------------------------------------ plugin list

async function listPlugins(ctx) {
  const out = [];
  const ap = ctx.get('agentPresets');
  if (ap && typeof ap.list === 'function') {
    try {
      const presets = await ap.list();
      for (const p of presets) {
        out.push({ id: 'preset:' + p.id, name: p.name || p.id, kind: 'Agent 预设', description: p.description || p.path || '' });
      }
    } catch (e) { /* 忽略单个来源失败 */ }
  }
  const cm = ctx.get('clientModules');
  if (cm && typeof cm.graph === 'function') {
    try {
      const graph = cm.graph();
      if (graph && Array.isArray(graph.entries)) {
        for (const e of graph.entries) {
          out.push({ id: 'client:' + e.id, name: e.id, kind: 'Web 插件', description: '' });
        }
      }
    } catch (e) { /* 忽略 */ }
  }
  return out;
}

/** Resolve a plugin's source directory + display info. */
async function resolvePluginSource(ctx, id) {
  if (id.startsWith('preset:')) {
    const pid = id.slice(7);
    const ap = ctx.get('agentPresets');
    if (!ap) throw new Error('agentPresets 服务不可用');
    const p = await ap.resolve(pid);
    if (p.broken) throw new Error('预设 ' + pid + ' 无法使用: ' + p.broken);
    const dir = String(p.path).replace(/[\\/]+[^\\/]*$/, '');
    return { type: 'Agent 预设', name: p.name || p.id, description: p.description || '', dir, sourceId: pid };
  }
  if (id.startsWith('client:')) {
    const cid = id.slice(7);
    const cm = ctx.get('clientModules');
    if (!cm) throw new Error('clientModules 服务不可用');
    const bundle = cm.clientPath(cid);
    if (!bundle) throw new Error('找不到客户端插件 ' + cid + ' 的构建产物');
    const root = await packageRootOf(ctx, bundle);
    if (!root) throw new Error('无法定位插件 ' + cid + ' 的包目录（bundle: ' + bundle + '）');
    return { type: 'Web 插件', name: cid, description: '', dir: root, sourceId: cid };
  }
  throw new Error('未知插件类型: ' + id);
}

/** Walk up from a bundle file until a directory containing package.json is found. */
async function packageRootOf(ctx, bundlePath) {
  const r = await softRunShell(ctx,
    "$p = " + quotePs(bundlePath) + "; while ($p -and -not (Test-Path (Join-Path $p 'package.json'))) { $p = Split-Path $p -Parent }; if ($p) { $p } else { '' }");
  if (!r.ok) return null;
  const out = r.out.trim();
  return out || null;
}

// ---------------------------------------------------------------- actions

async function actionList(ctx, args) {
  return listPlugins(ctx);
}

async function actionCheckGit(ctx, args) {
  const r = await softRunShell(ctx, 'git --version');
  if (r.ok) {
    const m = /git version\s+(.+)/i.exec(r.out.trim());
    return { installed: true, version: m ? m[1] : r.out.trim() };
  }
  return { installed: false, version: '' };
}

/**
 * The full task brief handed to the AI session that owns the publish.
 *
 * Primary source: `lib/task-prompt.md` next to this module (read fresh on
 * every publish, so prompt fixes apply without a harness restart). Falls back
 * to the embedded brief below when the file is unreadable.
 */
async function buildTaskPrompt(ctx, o) {
  const text = await readTaskPromptFile(ctx);
  if (text !== null) {
    const vars = {
      '{{pluginName}}': o.pluginName,
      '{{pluginType}}': o.pluginType,
      '{{sourceDir}}': o.sourceDir,
      '{{repoName}}': o.repoName,
      '{{visibility}}': o.visibility,
      '{{descNote}}': o.descNote,
      '{{languageMode}}': o.languageMode,
      '{{designReq}}': o.designReq,
      '{{tokenPath}}': o.tokenPath,
      '{{cwd}}': o.cwd,
      '{{langNote}}': o.langNote,
    };
    let out = text;
    for (const key of Object.keys(vars)) out = out.split(key).join(String(vars[key]));
    return out;
  }
  return embeddedTaskPrompt(o);
}

/** Try to read lib/task-prompt.md next to this plugin's client bundle. */
async function readTaskPromptFile(ctx) {
  try {
    const cm = ctx.get('clientModules');
    if (!cm) return null;
    const bundle = cm.clientPath('dsh-github');
    if (!bundle) return null;
    const libDir = String(bundle).replace(/[\\/][^\\/]*$/, '');
    const fs = ctx.get('fs');
    if (!fs) return null;
    const target = await fs.resolve(libDir + '\\task-prompt.md');
    return await fs.readText(target);
  } catch (e) {
    return null;
  }
}

/** Embedded fallback brief (kept in sync with task-prompt.md). */
function embeddedTaskPrompt(o) {
  const langNote = o.langNote;
  // 纯矢量鲸鱼 banner 模板。禁止在 SVG 里嵌入 base64 图片：base64 过长时模型几乎必然写错
  // （字符错位/缺失），且无法靠重试修复，是卡死重试循环的头号原因。模板只使用矢量 path/渐变/文字。
  const whaleBannerTemplate = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" width="1200" height="300" role="img" aria-label="项目横幅">',
    '  <defs>',
    '    <linearGradient id="dsh-bg" x1="0" y1="0" x2="1" y2="1">',
    '      <stop offset="0%" stop-color="#0b1220"/>',
    '      <stop offset="55%" stop-color="#0f1f3d"/>',
    '      <stop offset="100%" stop-color="#1e3a8a"/>',
    '    </linearGradient>',
    '    <linearGradient id="dsh-whale" x1="0" y1="0" x2="1" y2="1">',
    '      <stop offset="0%" stop-color="#38bdf8"/>',
    '      <stop offset="100%" stop-color="#6366f1"/>',
    '    </linearGradient>',
    '  </defs>',
    '  <rect width="1200" height="300" fill="url(#dsh-bg)"/>',
    '  <g transform="translate(70,95)">',
    '    <path d="M0 55 Q0 0 55 0 L260 0 Q315 0 315 55 Q315 110 260 110 L55 110 Q0 110 0 55 Z" fill="url(#dsh-whale)"/>',
    '    <path d="M265 55 L350 10 Q360 32 338 55 Q360 78 350 100 Z" fill="url(#dsh-whale)"/>',
    '    <circle cx="62" cy="45" r="5" fill="#0b1220"/>',
    '    <path d="M95 0 Q88 -28 70 -38 M95 0 Q95 -30 95 -42 M95 0 Q102 -28 120 -38" stroke="#7dd3fc" stroke-width="5" fill="none" stroke-linecap="round"/>',
    '  </g>',
    '  <text x="440" y="128" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="bold" fill="#e2e8f0">PROJECT_NAME</text>',
    '  <text x="440" y="172" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#94a3b8">一句话标语</text>',
    '  <text x="440" y="212" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="#38bdf8">DeepSeek Harness 插件 · <tspan fill="#818cf8">dsh-plugin</tspan></text>',
    '</svg>',
  ].join('\n');
  return [
    '【GitPub 发布任务】请把本地 DSH 插件发布到 GitHub 仓库。整个发布流程都在本会话完成，之后对仓库的任何修改、修复、界面美化也都在本会话继续。',
    '',
    '任务信息：',
    '- 插件名称：' + o.pluginName,
    '- 插件类型：' + o.pluginType,
    '- 插件源码目录：' + o.sourceDir + '（把该目录下的插件本体文件复制进仓库——这是用户能否安装插件的关键，绝对不能只传 README/LICENSE）',
    '- 目标仓库名：' + o.repoName,
    '- 仓库可见性：' + o.visibilityText,
    '- ' + o.descNote,
    '- 语言模式：' + o.languageModeText,
    '- 界面设计与美化要求（用户）：' + (o.designReq || '简洁专业、现代感'),
    '- GitHub Token 文件：' + o.tokenPath + '（用 PowerShell 读取后注入环境变量使用；token 是敏感信息，绝不能明文粘贴进对话，也不能写进任何将被提交的文件）',
    '- 本会话工作区（沙箱）：' + o.cwd + '（后续用户会把成果截图等素材放进这个目录，你负责把截图布局进 README 的成果展示区）',
    '',
    '请按顺序执行以下步骤，每步完成后简要汇报，出错先自行修复再继续：',
    '1. 环境检查：运行 `git --version` 检测 git 是否安装。若未安装：优先执行 `winget install --id Git.Git -e --source winget`（可能需要用户批准），安装后确认 `git --version` 可用；若 winget 不可用，换其他可行方式并说明。',
    '2. 创建仓库：用 Token 调 GitHub REST API。先 GET https://api.github.com/user 确认账号（得到 owner 登录名）；再 POST https://api.github.com/user/repos 创建仓库（body: name=仓库名, description=仓库简介, private=是否私有, auto_init=false）。若 GET https://api.github.com/repos/{owner}/{repoName} 返回 200 说明仓库已存在，跳过创建直接继续。',
    '3. 添加话题：PUT https://api.github.com/repos/{owner}/{repoName}/topics，body: {"names":["dsh-plugin"]}——dsh 插件仓库必须加入该话题。之后用 GET 确认 topics 已包含 dsh-plugin。',
    '4. 准备本地仓库目录：在本会话工作区创建 ' + o.cwd + '\\repo 作为 git 仓库目录，把插件源码目录 ' + o.sourceDir + ' 下的文件复制进去（排除 node_modules、.git、dist、*.log 等不应发布的目录/文件；若插件是 Agent 预设，则复制 preset 目录全部内容，保证其 cordis 配置文件位于仓库根目录；保留 package.json 与 lib/ 等插件本体）。复制必须遵守下方《文件复制规约》。随后编辑 repo\\package.json：把 repository.url 的占位地址（例如 dsh-external/xxx.git）改成实际仓库地址 https://github.com/{owner}/{repoName}.git（保持 JSON 合法；homepage/bugs 若有占位也一并更新）。',
    '5. 设计并写入 Banner（存放为 ' + o.cwd + '\\repo\\assets\\banner.svg，README 用 ![banner](assets/banner.svg) 引用）。必须遵守下方《Banner 与图片规约》，严禁违反，否则会陷入无法修复的重试循环。',
    '6. 编写 README（核心交付物，务必精心设计）：',
    '   - 语言：' + o.langNote,
    '   - 结构：居中的项目大标题 + shields.io 静态徽章行（https://img.shields.io/badge/<标签>-<值>-<颜色>，按用户审美要求配色）→ 一句话标语 → 功能特性 → 安装方法 → 使用方法 → 配置说明 → 成果展示（截图布局区）→ 许可证。',
    '   - 安装方法必须写清楚：根据插件类型说明如何在 DeepSeek Harness 安装（Agent 预设：把该目录复制到用户 preset 根目录，例如 %USERPROFILE%\\.dsh\\.agent-presets\\，重启后生效；Web 插件：在 web profile 的 package.json dependencies 中添加该包并在 cordis.patch.yml 的 insert 列表加入对应 id/name，重启后生效）。',
    '   - 成果展示区：若本会话工作区已有用户提供的截图（如 images\\ 下的 png/jpg），用 ![名称](images/xxx.png) 排布成美观的网格/列表；当前没有截图就先放占位说明，并告诉用户可以把截图放进本会话工作区后要求你布局。',
    '   - 必须在主页显著位置（如徽章行或顶部导航行）加入 dsh-plugin 话题链接：https://github.com/topics/dsh-plugin',
    '7. 生成 LICENSE 文件（MIT，版权人为 GitHub owner 登录名，年份为当前年份）。',
    '8. 提交并推送：进入 ' + o.cwd + '\\repo 目录执行 git init -b main、git add -A、git -c user.name="dsh-github" -c user.email="github@dsh.local" commit -m "..."、git remote add origin https://github.com/{owner}/{repoName}.git。推送时用 PowerShell 注入 token：`$env:GHPUB_TOKEN = (Get-Content -Raw ' + quotePs(o.tokenPath) + ').Trim()`，然后 `git push -u https://x-access-token:$env:GHPUB_TOKEN@github.com/{owner}/{repoName}.git main`。',
    '9. 收尾：检查 repo 目录的 .gitignore 是否需要补充（不应提交 node_modules、token 文件、secrets 目录）；按《文件复制规约》复核 .ps1 的 BOM 与二进制文件的完整性；然后在对话中总结：仓库 URL、已上传的文件清单（必须包含插件本体文件与 README/LICENSE）、以及下一步如何继续（用户把截图放进本会话工作区、提新的布局/美化要求）。',
    '',
    '【文件复制规约】（必须逐条遵守）：',
    '1. 复制任何文件一律使用 PowerShell 的 Copy-Item（保留字节），严禁用文本工具（read/write/edit/Set-Content）读取后重写源码文件——文本工具会剥掉 UTF-8 BOM 并破坏二进制内容。',
    '2. 插件中的 .ps1 脚本若含中文字符（例如本任务的 assets\\dsh-tray.ps1），其 UTF-8 BOM（EF BB BF）必须保留，否则其他用户的 Windows PowerShell 5.1 会把中文读成乱码导致脚本崩溃。推送前必须验证以下命令输出为 True：`$b = [System.IO.File]::ReadAllBytes(' + quotePs(o.cwd + '\\repo\\assets\\dsh-tray.ps1') + '); $b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF`（也可运行 (Get-Content -Path ' + quotePs(o.cwd + '\\repo\\assets\\dsh-tray.ps1') + ' -Encoding Byte -TotalCount 3) -join ","，输出应为 239,187,191）。',
    '3. .png/.ico 等二进制文件同样只允许字节级复制，禁止文本工具接触；复制后可对比源文件与 repo 内文件的字节数是否一致。',
    '4. 只有明确需要修改的文本文件（package.json、README.md、README_EN.md、LICENSE、.gitignore 等）才允许用文本工具编辑。',
    '',
    '【Banner 与图片规约】（必须逐条遵守）：',
    '1. 绝对禁止在 SVG 中嵌入 base64 图片（<image href="data:image/...">）——base64 内容过长时生成必然出错（字符错位/缺失），这种错误无法靠反复重试修复，只会浪费大量时间。',
    '2. Banner 一律用纯矢量 SVG：只使用矩形、圆形、path 路径、线性渐变、文字等基本元素。深色科技风 + 内嵌鲸鱼图标可直接使用下面这个经过验证的模板（把 PROJECT_NAME、一句话标语、颜色换成实际内容；可适当加装饰元素，但不要改变 viewBox="0 0 1200 300" 与 width/height="1200/300" 的对应关系，所有坐标必须落在 0..1200 × 0..300 范围内）：',
    '```xml',
    whaleBannerTemplate,
    '```',
    '3. 写入后必须用 XML 校验：PowerShell 执行 `try { $null = [xml](Get-Content -Raw -Encoding UTF8 ' + quotePs(o.cwd + '\\repo\\assets\\banner.svg') + '); "SVG 合法" } catch { $_.Exception.Message }`，输出 "SVG 合法" 才算完成；校验失败时根据具体报错修正（缺闭合标签、引号不配对、坐标越界等），不要整体重写。',
    '4. 截图与图标一律通过 README 的 markdown 相对路径图片引用（![名称](images/xxx.png)），不要放进 SVG。',
    '5. 同一个问题连续尝试 3 次仍失败：立即停止盲目重试，用 ask_user_question 向用户说明具体报错和已尝试的方案，请用户在"简化设计 / 跳过该项 / 换一种实现"中选择；绝对禁止同一问题无进展地反复生成超过 5 次。',
    '',
    '硬性要求：',
    '- 插件本体（源码、package.json、配置等）必须上传到仓库，否则用户无法安装——这是第一优先级；',
    '- 仓库必须加入 dsh-plugin 话题，README 主页必须含 https://github.com/topics/dsh-plugin 链接；',
    '- 用户未填简介时自动生成一句精炼简介；',
    '- 命令行操作通过 PowerShell 完成，文件操作使用本会话工具完成；',
    '- 不要上传任何包含 token 的文件（.gitpub-secrets 等）。',
  ].join('\n');
}

async function actionStart(ctx, args) {
  const logs = [];
  try {
    const pluginId = String((args && args.pluginId) || '');
    const repoName = String((args && args.repoName) || '').trim().toLowerCase();
    const description = String((args && args.description) || '').trim();
    const designReq = String((args && args.designReq) || '').trim();
    const languageMode = String((args && args.languageMode) || 'dual');
    const visibility = String((args && args.visibility) || 'public');
    const token = String((args && args.token) || '').trim();
    if (!pluginId) throw new Error('请先选择一个插件');
    if (!/^[a-z0-9][a-z0-9._-]{0,99}$/.test(repoName)) throw new Error('仓库名不合法：只能包含小写字母、数字、.、_、-，且不能以 . 开头');
    if (!designReq) throw new Error('请填写界面设计要求');
    if (!token) throw new Error('请填写 GitHub Personal Access Token（需要 repo 权限）');

    // 1. Validate token up front so the user can fix it in the panel.
    logs.push('正在验证 GitHub Token…');
    const user = await ghApi('GET', '/user', token, null);
    const owner = user.login;
    logs.push('Token 有效，用户：' + owner);

    // 2. Resolve the plugin source directory.
    logs.push('正在解析插件源码…');
    const plugin = await resolvePluginSource(ctx, pluginId);
    logs.push('插件「' + plugin.name + '」（' + plugin.type + '）源码目录：' + plugin.dir);

    // 3. Probe git (the AI session will install it when missing).
    const git = await actionCheckGit(ctx);
    logs.push(git.installed
      ? 'git 已安装：' + git.version
      : '未检测到 git：新会话中的 AI 会自动尝试安装（可能需要你在会话中批准）');

    // 4. Prepare the dedicated session workspace + token file.
    const root = await workspaceRoot(ctx);
    const cwd = root + '\\.gitpub\\' + repoName;
    const secretDir = cwd + '\\.gitpub-secrets';
    logs.push('正在准备会话工作区…');
    await runShell(ctx, 'New-Item -ItemType Directory -Force -Path ' + quotePs(cwd));
    await runShell(ctx, 'New-Item -ItemType Directory -Force -Path ' + quotePs(secretDir));
    const fs = ctx.get('fs');
    const tokenPath = secretDir + '\\token.txt';
    await fs.writeText(await fs.resolve(tokenPath), token);
    logs.push('Token 已存入工作区 ' + tokenPath + '（不会出现在对话记录中）');

    // 5. Create a new DSH session (default preset + current default model).
    const agents = ctx.get('agents');
    if (!agents) throw new Error('agents 服务不可用');
    const sessionId = newId('session-');
    const presets = ctx.get('agentPresets');
    let presetId;
    if (presets) {
      try {
        presetId = (await presets.resolve(undefined)).id;
      } catch (e) {
        presetId = undefined;
      }
    }
    const adm = ctx.get('agentDefaultModel');
    let agentOptions = {};
    if (adm && typeof adm.currentSelection === 'function') {
      const sel = adm.currentSelection();
      if (sel && sel.provider && sel.model) agentOptions = { provider: sel.provider, model: sel.model };
    }
    const handle = await agents.create({
      sessionId,
      agentOptions,
      meta: Object.assign({ cwd }, presetId ? { agentPreset: presetId } : {}),
      setup: async (agentCtx) => {
        if (presets && presetId) await presets.mount(agentCtx, presetId);
      },
    });
    logs.push('新会话已创建：' + sessionId);

    // 6. Register the workspace (sidebar grouping) + attach the session.
    const wsr = ctx.get('workspaceRegistry');
    if (wsr) {
      try {
        let ws = await wsr.resolveByPath(cwd);
        if (!ws) ws = await wsr.create(cwd, 'GitPub: ' + repoName);
        if (ws && typeof ws.attachSession === 'function') await ws.attachSession(sessionId);
      } catch (e) { /* 工作区登记失败不影响发布 */ }
    }

    // 7. Give the session a recognizable title.
    const st = ctx.get('sessionTitle');
    if (st && typeof st.rename === 'function') {
      try { st.rename(handle.agent.session, 'GitPub 发布：' + repoName); } catch (e) { /* 标题可选 */ }
    }

    // 8. Hand the whole task to the AI in that session and wake the driver.
    const langNote = languageMode === 'dual'
      ? '中英双语：生成 README.md（简体中文）和 README_EN.md（地道英文），两个文件顶部互相切换——README.md 顶部放 [中文] | [English](./README_EN.md)，README_EN.md 顶部放 [中文](./README.md) | [English]'
      : languageMode === 'zh'
        ? '仅中文：生成 README.md（简体中文）'
        : '仅英文：生成 README.md（English）';
    const descNote = description
      ? '仓库简介（用户填写）：' + description
      : '仓库简介：用户未填写，请根据插件功能自动生成一句精炼简介（中英双语模式下中英文各一句），创建仓库与 README 均使用它';
    const prompt = await buildTaskPrompt(ctx, {
      pluginName: plugin.name,
      pluginType: plugin.type,
      sourceDir: plugin.dir,
      repoName,
      visibility: visibility === 'private' ? '私有 private' : '公开 public',
      visibilityText: visibility === 'private' ? '私有 private' : '公开 public',
      descNote,
      languageMode: languageMode === 'dual' ? '中英双语' : languageMode === 'zh' ? '仅中文' : '仅英文',
      languageModeText: languageMode === 'dual' ? '中英双语' : languageMode === 'zh' ? '仅中文' : '仅英文',
      designReq,
      tokenPath,
      cwd,
      langNote,
    });
    handle.agent.followup({
      id: newId('msg-'),
      role: 'user',
      content: [{ type: 'text', text: prompt }],
      source: { kind: 'user' },
    });
    logs.push('AI 已在新会话中开始发布 ' + repoName + ' …');
    return {
      ok: true,
      sessionId,
      owner,
      repo: repoName,
      url: 'https://github.com/' + owner + '/' + repoName,
      workspace: cwd,
      gitPresent: git.installed,
      gitVersion: git.version,
      logs,
    };
  } catch (e) {
    return { ok: false, error: String((e && e.message) || e), logs };
  }
}

async function dispatch(ctx, method, args) {
  if (method === 'gitpub.list') return actionList(ctx, args);
  if (method === 'gitpub.checkGit') return actionCheckGit(ctx, args);
  if (method === 'gitpub.start') return actionStart(ctx, args);
  throw new Error('未知方法: ' + method);
}

// ------------------------------------------------------------ HTTP route

function responseJson(res, status, body) {
  const bytes = Buffer.from(JSON.stringify(body));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', String(bytes.length));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.writeHead(status);
  res.end(bytes);
}

function requestError(res, status, code, message) {
  responseJson(res, status, { ok: false, error: { code, message } });
}

function sameOriginPost(req) {
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite === 'cross-site') return false;
  const origin = req.headers.origin;
  if (origin === undefined) {
    return fetchSite === 'same-origin' || fetchSite === 'same-site' || fetchSite === 'none';
  }
  const host = req.headers.host;
  if (host === undefined) return false;
  try {
    const parsed = new URL(origin);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.host === host;
  } catch {
    return false;
  }
}

async function readJson(req, maxBytes = 64 * 1024) {
  const contentType = req.headers['content-type'] ? String(req.headers['content-type']).split(';', 1)[0].trim().toLowerCase() : '';
  if (contentType !== 'application/json') throw new TypeError('Content-Type must be application/json');
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += part.length;
    if (bytes > maxBytes) throw new RangeError('request body exceeds ' + maxBytes + ' bytes');
    chunks.push(part);
  }
  if (chunks.length === 0) throw new TypeError('request body is empty');
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function handle(ctx, req, res) {
  if (req.method === 'GET') {
    responseJson(res, 200, { ok: true, value: { status: 'ok' } });
    return;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    requestError(res, 405, 'method-not-allowed', 'Use GET or POST');
    return;
  }
  if (!sameOriginPost(req)) {
    requestError(res, 403, 'origin-rejected', 'The request must originate from this DSH Web application');
    return;
  }
  let parsed;
  try {
    parsed = await readJson(req);
  } catch (error) {
    requestError(res, error instanceof RangeError ? 413 : 400, 'invalid-request', String((error && error.message) || error));
    return;
  }
  try {
    const value = await dispatch(ctx, parsed.method, parsed.args);
    responseJson(res, 200, { ok: true, value });
  } catch (error) {
    requestError(res, 400, 'gitpub-action-rejected', String((error && error.message) || error));
  }
}

// ------------------------------------------------------------- plugin entry

export const name = 'dsh-github';

export async function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: ROUTE,
      handler: (req, res) => handle(ctx, req, res),
    }), 'dsh-github: Web route');
  });
}
