<div align="center" style="background-color:#0b1220; border:1px solid #1e3a8a; border-radius:16px; padding:28px 20px;">

# 🐋 dsh-github

[**中文**] | [English](./README_EN.md) | [dsh-plugin 话题](https://github.com/topics/dsh-plugin)

![dsh-github banner](assets/banner.svg)

[![platform](https://img.shields.io/badge/platform-Web%20Plugin-38bdf8)](https://github.com/LvsH13/dsh-github)
[![for](https://img.shields.io/badge/for-DeepSeek%20Harness-6366f1)](https://github.com/deepseek-ai)
[![install](https://img.shields.io/badge/one--command-install-0ea5e9)](#-安装方法)
[![version](https://img.shields.io/badge/version-1.1.1-34d399)](https://github.com/LvsH13/dsh-github/releases)
[![license](https://img.shields.io/badge/license-MIT-94a3b8)](LICENSE)
[![dsh-plugin](https://img.shields.io/badge/topic-dsh-plugin-22d3ee)](https://github.com/topics/dsh-plugin)

**一条命令，把 DeepSeek Harness 插件发布到 GitHub。**

专为 DeepSeek Harness 而生 —— **更便捷 · 更智能 · 自动美化**，发布后的界面细节优化与美化也都在同一会话中持续完成。

</div>

---

## ✨ 功能特性

| 特性 | 说明 |
| :--- | :--- |
| 🚀 一键发布 | 在 DeepSeek Harness 设置页发起，一条指令即可把本地插件源码完整发布到 GitHub 仓库 |
| 🤖 智能 AI 会话 | 发布即生成专用 AI 会话，自动完成建仓、上传插件本体、推送等全部流程 |
| 🏷️ 自动打话题 | 仓库自动加入 [`dsh-plugin`](https://github.com/topics/dsh-plugin) 话题，便于被 DSH 插件生态发现 |
| 🌐 中英双语 README | 自动生成中英双语 README 与深色科技风 Banner，面向全球用户 |
| 🎨 持续美化 | 发布后的修改、界面细节优化与界面美化，都在同一会话内继续完成，无需重新发布 |
| 🔒 安全设计 | GitHub Token 仅经环境变量注入使用，绝不写入任何将被提交的文件 |

---

## 📦 安装方法

> 本插件是 **Web 插件**，推荐使用 DeepSeek Harness 自带的一条命令安装。

### ⚡ 方式一：一条命令安装（推荐）

在任意终端执行：

```bash
dsh plugin --profile web add github:LvsH13/dsh-github
```

该命令会在 web profile 目录中执行 `pnpm add`，自动把 `dsh-github` 写入依赖；
再按下方「[配置说明](#-配置说明)」在 `cordis.patch.yml` 的 `insert` 列表加入插件后，重启 `dsh web` 即可生效。

> 💡 若提示找不到 `dsh` 命令，请先安装 DeepSeek Harness 本体，安装后 `dsh` 即全局可用。

### 🛠️ 方式二：手动安装

1. 打开 web profile 目录（默认 `%USERPROFILE%\.dsh\profiles\web`，可用 `DSH_HOME` 环境变量自定义）；
2. 在 `package.json` 的 `dependencies` 中加入：

   ```json
   "dsh-github": "github:LvsH13/dsh-github"
   ```

3. 在 `cordis.patch.yml` 的 `insert` 列表加入该插件（参考「[配置说明](#-配置说明)」）；
4. 重启 DeepSeek Harness（`dsh web`）。

### 🧩 Agent 预设插件说明

若你安装的是 **Agent 预设类**插件：把插件目录完整复制到用户预设根目录
（如 `%USERPROFILE%\.dsh\.agent-presets\`），重启后即可生效。
本插件属于 **Web 插件**，不适用该方式，请使用上方安装方法。

---

## 🚗 使用方法

1. 启动 DeepSeek Harness（`dsh web`），进入 **设置页**，找到 GitPub（dsh-github）入口；
2. 填写发布信息：插件源码目录、仓库名、仓库可见性、语言模式（中英双语）等；
3. 点击「发布」，系统自动创建一个**专用 AI 会话**；
4. 该会话自动完成：创建 GitHub 仓库 → 上传插件本体 → 添加 `dsh-plugin` 话题 → 生成中英双语 README 与 Banner → 推送到 GitHub；
5. 发布完成后，继续在该会话中提出修改、修复、界面美化需求即可，全程无需离开 Harness。

---

## ⚙️ 配置说明

| 配置项 | 位置 | 说明 |
| :--- | :--- | :--- |
| `DSH_HOME` | 环境变量 | DSH 数据根目录，默认 `%USERPROFILE%\.dsh` |
| web profile | `$DSH_HOME\profiles\web\` | Web 插件依赖与补丁所在的 profile 目录 |
| `package.json` | web profile 内 | `dependencies` 声明插件包 |
| `cordis.patch.yml` | web profile 内 | 用户补丁层，在 `insert` 列表加入插件的 id/name |

`cordis.patch.yml` 示例（把 `dsh-github` 插入到某个现有行之后）：

```yaml
- id: <现有行 id>
  insert:
    - dsh-github
```

> 💡 锚点行 id 以当前组合树为准，可运行 `dsh --profile web --dump-config` 查看。

**Token 安全**：GitHub Token 只通过环境变量注入（如 `$env:GHPUB_TOKEN = (Get-Content -Raw 路径).Trim()`），
绝不写入任何会被提交的文件，也不会在对话中明文出现。

---

## 📸 成果展示

<!--
  截图布局区：把使用截图放入本会话工作区的 images\ 目录（如 settings.png、publish.png、repo.png），
  我会把它们复制到仓库 images\ 目录，并用 ![名称](images/xxx.png) 在这里排布成美观的网格。
-->

<div align="center">

> 🖼️ **截图占位** —— 将使用截图（设置页入口、一键发布流程、生成的仓库效果等）放入本会话工作区
> `F:\Deepseek_Harness\.gitpub\dsh-github\images\` 目录后，即可在这里自动布局展示。

</div>

---

## 📄 许可证

[MIT](./LICENSE) © 2026 [LvsH13](https://github.com/LvsH13)

<div align="center">

<sub>Made for [DeepSeek Harness](https://github.com/deepseek-ai) · [dsh-plugin 话题](https://github.com/topics/dsh-plugin)</sub>

</div>
