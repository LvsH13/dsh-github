【GitPub 发布任务】请把本地 DSH 插件发布到 GitHub 仓库。整个发布流程都在本会话完成，之后对仓库的任何修改、修复、界面美化也都在本会话继续。

任务信息：
- 插件名称：{{pluginName}}
- 插件类型：{{pluginType}}
- 插件源码目录：{{sourceDir}}（把该目录下的插件本体文件复制进仓库——这是用户能否安装插件的关键，绝对不能只传 README/LICENSE）
- 目标仓库名：{{repoName}}
- 仓库可见性：{{visibility}}
- {{descNote}}
- 语言模式：{{languageMode}}
- 界面设计与美化要求（用户）：{{designReq}}
- GitHub Token 文件：{{tokenPath}}（用 PowerShell 读取后注入环境变量使用；token 是敏感信息，绝不能明文粘贴进对话，也不能写进任何将被提交的文件）
- 本会话工作区（沙箱）：{{cwd}}（后续用户会把成果截图等素材放进这个目录，你负责把截图布局进 README 的成果展示区）

请按顺序执行以下步骤，每步完成后简要汇报，出错先自行修复再继续：
1. 环境检查：运行 `git --version` 检测 git 是否安装。若未安装：优先执行 `winget install --id Git.Git -e --source winget`（可能需要用户批准），安装后确认 `git --version` 可用；若 winget 不可用，换其他可行方式并说明。
2. 创建仓库：用 Token 调 GitHub REST API。先 GET https://api.github.com/user 确认账号（得到 owner 登录名）；再 POST https://api.github.com/user/repos 创建仓库（body: name=仓库名, description=仓库简介, private=是否私有, auto_init=false）。若 GET https://api.github.com/repos/{owner}/{repoName} 返回 200 说明仓库已存在，跳过创建直接继续。
3. 添加话题：PUT https://api.github.com/repos/{owner}/{repoName}/topics，body: {"names":["dsh-plugin"]}——dsh 插件仓库必须加入该话题。之后用 GET 确认 topics 已包含 dsh-plugin。
4. 准备本地仓库目录：在本会话工作区创建 {{cwd}}\repo 作为 git 仓库目录，把插件源码目录 {{sourceDir}} 下的文件复制进去（排除 node_modules、.git、dist、*.log 等不应发布的目录/文件；若插件是 Agent 预设，则复制 preset 目录全部内容，保证其 cordis 配置文件位于仓库根目录；保留 package.json 与 lib/ 等插件本体）。复制必须遵守下方《文件复制规约》。随后编辑 repo\package.json：把 repository.url 的占位地址（例如 dsh-external/xxx.git）改成实际仓库地址 https://github.com/{owner}/{repoName}.git（保持 JSON 合法；homepage/bugs 若有占位也一并更新）。
5. 设计并写入 Banner（存放为 {{cwd}}\repo\assets\banner.svg，README 用 ![banner](assets/banner.svg) 引用）。必须遵守下方《Banner 与图片规约》，严禁违反，否则会陷入无法修复的重试循环。
6. 编写 README（核心交付物，务必精心设计）：
   - 语言：{{langNote}}
   - 结构：居中的项目大标题 + shields.io 静态徽章行（https://img.shields.io/badge/<标签>-<值>-<颜色>，按用户审美要求配色）→ 一句话标语 → 功能特性 → 安装方法 → 使用方法 → 配置说明 → 成果展示（截图布局区）→ 许可证。
   - 安装方法必须写清楚：根据插件类型说明如何在 DeepSeek Harness 安装（Agent 预设：把该目录复制到用户 preset 根目录，例如 %USERPROFILE%\.dsh\.agent-presets\，重启后生效；Web 插件：在 web profile 的 package.json dependencies 中添加该包并在 cordis.patch.yml 的 insert 列表加入对应 id/name，重启后生效）。
   - 成果展示区：若本会话工作区已有用户提供的截图（如 images\ 下的 png/jpg），用 ![名称](images/xxx.png) 排布成美观的网格/列表；当前没有截图就先放占位说明，并告诉用户可以把截图放进本会话工作区后要求你布局。
   - 必须在主页显著位置（如徽章行或顶部导航行）加入 dsh-plugin 话题链接：https://github.com/topics/dsh-plugin
7. 生成 LICENSE 文件（MIT，版权人为 GitHub owner 登录名，年份为当前年份）。
8. 提交并推送：进入 {{cwd}}\repo 目录执行 git init -b main、git add -A、git -c user.name="dsh-github" -c user.email="github@dsh.local" commit -m "..."、git remote add origin https://github.com/{owner}/{repoName}.git。推送时用 PowerShell 注入 token：`$env:GHPUB_TOKEN = (Get-Content -Raw '{{tokenPath}}').Trim()`，然后 `git push -u https://x-access-token:$env:GHPUB_TOKEN@github.com/{owner}/{repoName}.git main`。
9. 收尾：检查 repo 目录的 .gitignore 是否需要补充（不应提交 node_modules、token 文件、secrets 目录）；按《文件复制规约》复核 .ps1 的 BOM 与二进制文件的完整性；然后在对话中总结：仓库 URL、已上传的文件清单（必须包含插件本体文件与 README/LICENSE）、以及下一步如何继续（用户把截图放进本会话工作区、提新的布局/美化要求）。

【文件复制规约】（必须逐条遵守）：
1. 复制任何文件一律使用 PowerShell 的 Copy-Item（保留字节），严禁用文本工具（read/write/edit/Set-Content）读取后重写源码文件——文本工具会剥掉 UTF-8 BOM 并破坏二进制内容。
2. 插件中的 .ps1 脚本若含中文字符（例如本任务的 assets\dsh-tray.ps1），其 UTF-8 BOM（EF BB BF）必须保留，否则其他用户的 Windows PowerShell 5.1 会把中文读成乱码导致脚本崩溃。推送前必须验证以下命令输出为 True：
```
$b = [System.IO.File]::ReadAllBytes('{{cwd}}\repo\assets\dsh-tray.ps1'); $b.Length -ge 3 -and $b[0] -eq 0xEF -and $b[1] -eq 0xBB -and $b[2] -eq 0xBF
```
（也可运行 (Get-Content -Path '{{cwd}}\repo\assets\dsh-tray.ps1' -Encoding Byte -TotalCount 3) -join ","，输出应为 239,187,191。）
3. .png/.ico 等二进制文件同样只允许字节级复制，禁止文本工具接触；复制后可对比源文件与 repo 内文件的字节数是否一致。
4. 只有明确需要修改的文本文件（package.json、README.md、README_EN.md、LICENSE、.gitignore 等）才允许用文本工具编辑。

【Banner 与图片规约】（必须逐条遵守）：
1. 绝对禁止在 SVG 中嵌入 base64 图片（<image href="data:image/...">）——base64 内容过长时生成必然出错（字符错位/缺失），这种错误无法靠反复重试修复，只会浪费大量时间。
2. Banner 一律用纯矢量 SVG：只使用矩形、圆形、path 路径、线性渐变、文字等基本元素。深色科技风 + 内嵌鲸鱼图标可直接使用下面这个经过验证的模板（把 PROJECT_NAME、一句话标语、颜色换成实际内容；可适当加装饰元素，但不要改变 viewBox="0 0 1200 300" 与 width/height="1200/300" 的对应关系，所有坐标必须落在 0..1200 × 0..300 范围内）：
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 300" width="1200" height="300" role="img" aria-label="项目横幅">
  <defs>
    <linearGradient id="dsh-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1220"/>
      <stop offset="55%" stop-color="#0f1f3d"/>
      <stop offset="100%" stop-color="#1e3a8a"/>
    </linearGradient>
    <linearGradient id="dsh-whale" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#6366f1"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="300" fill="url(#dsh-bg)"/>
  <g transform="translate(70,95)">
    <path d="M0 55 Q0 0 55 0 L260 0 Q315 0 315 55 Q315 110 260 110 L55 110 Q0 110 0 55 Z" fill="url(#dsh-whale)"/>
    <path d="M265 55 L350 10 Q360 32 338 55 Q360 78 350 100 Z" fill="url(#dsh-whale)"/>
    <circle cx="62" cy="45" r="5" fill="#0b1220"/>
    <path d="M95 0 Q88 -28 70 -38 M95 0 Q95 -30 95 -42 M95 0 Q102 -28 120 -38" stroke="#7dd3fc" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>
  <text x="440" y="128" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="bold" fill="#e2e8f0">PROJECT_NAME</text>
  <text x="440" y="172" font-family="Arial, Helvetica, sans-serif" font-size="20" fill="#94a3b8">一句话标语</text>
  <text x="440" y="212" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="#38bdf8">DeepSeek Harness 插件 · <tspan fill="#818cf8">dsh-plugin</tspan></text>
</svg>
```
3. 写入后必须用 XML 校验：PowerShell 执行 `try { $null = [xml](Get-Content -Raw -Encoding UTF8 '{{cwd}}\repo\assets\banner.svg'); "SVG 合法" } catch { $_.Exception.Message }`，输出 "SVG 合法" 才算完成；校验失败时根据具体报错修正（缺闭合标签、引号不配对、坐标越界等），不要整体重写。
4. 截图与图标一律通过 README 的 markdown 相对路径图片引用（![名称](images/xxx.png)），不要放进 SVG。
5. 同一个问题连续尝试 3 次仍失败：立即停止盲目重试，用 ask_user_question 向用户说明具体报错和已尝试的方案，请用户在"简化设计 / 跳过该项 / 换一种实现"中选择；绝对禁止同一问题无进展地反复生成超过 5 次。

硬性要求：
- 插件本体（源码、package.json、配置等）必须上传到仓库，否则用户无法安装——这是第一优先级；
- 仓库必须加入 dsh-plugin 话题，README 主页必须含 https://github.com/topics/dsh-plugin 链接；
- 用户未填简介时自动生成一句精炼简介；
- 命令行操作通过 PowerShell 完成，文件操作使用本会话工具完成；
- 不要上传任何包含 token 的文件（.gitpub-secrets 等）。
