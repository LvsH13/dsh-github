<div align="center" style="background-color:#0b1220; border:1px solid #1e3a8a; border-radius:16px; padding:28px 20px;">

# 🐋 dsh-github

[中文](./README.md) | [**English**] | [dsh-plugin topic](https://github.com/topics/dsh-plugin)

![dsh-github banner](assets/banner.svg)

[![platform](https://img.shields.io/badge/platform-Web%20Plugin-38bdf8)](https://github.com/LvsH13/dsh-github)
[![for](https://img.shields.io/badge/for-DeepSeek%20Harness-6366f1)](https://github.com/deepseek-ai)
[![install](https://img.shields.io/badge/one--command-install-0ea5e9)](#-installation)
[![version](https://img.shields.io/badge/version-1.1.1-34d399)](https://github.com/LvsH13/dsh-github/releases)
[![license](https://img.shields.io/badge/license-MIT-94a3b8)](LICENSE)
[![dsh-plugin](https://img.shields.io/badge/topic-dsh-plugin-22d3ee)](https://github.com/topics/dsh-plugin)

**Publish your DeepSeek Harness plugins to GitHub with a single command.**

Built specifically for DeepSeek Harness — **smarter · more convenient · auto-polished**.
Post-publish tweaks, UI refinements and beautification all happen in the same session.

</div>

---

## ✨ Features

| Feature | Description |
| :--- | :--- |
| 🚀 One-command publish | Triggered from the DeepSeek Harness settings page — one command uploads your complete local plugin source to a GitHub repository |
| 🤖 Smart AI session | Publishing spawns a dedicated AI session that handles repo creation, source upload and push automatically |
| 🏷️ Auto topic tagging | The repository is tagged with the [`dsh-plugin`](https://github.com/topics/dsh-plugin) topic so the DSH plugin ecosystem can find it |
| 🌐 Bilingual README | Auto-generates a bilingual README (Chinese & English) plus a dark-tech banner for a global audience |
| 🎨 Ongoing polish | Post-publish fixes, UI detail tweaks and beautification continue in the same session — no need to republish |
| 🔒 Secure by design | Your GitHub token is only injected via environment variables and never written into any committed file |

---

## 📦 Installation

> This is a **Web plugin** — the one-command install below is the recommended path.

### ⚡ Option 1: One-command install (recommended)

Run this in any terminal:

```bash
dsh plugin --profile web add github:LvsH13/dsh-github
```

The command runs `pnpm add` inside your web profile directory, adding `dsh-github` to its dependencies automatically.
Then add the plugin to the `insert` list of `cordis.patch.yml` as described in the [Configuration](#-configuration) section, and restart `dsh web`.

> 💡 If `dsh` is not found, install DeepSeek Harness first — the `dsh` CLI becomes globally available afterwards.

### 🛠️ Option 2: Manual install

1. Open your web profile directory (default `%USERPROFILE%\.dsh\profiles\web`, customizable via the `DSH_HOME` environment variable);
2. Add the package to `dependencies` in `package.json`:

   ```json
   "dsh-github": "github:LvsH13/dsh-github"
   ```

3. Add the plugin to the `insert` list of `cordis.patch.yml` (see the [Configuration](#-configuration) section);
4. Restart DeepSeek Harness (`dsh web`).

### 🧩 Note on Agent-preset plugins

For **Agent-preset** plugins: copy the plugin directory into your preset root
(e.g. `%USERPROFILE%\.dsh\.agent-presets\`) and restart — it takes effect immediately.
This plugin is a **Web plugin**, so it uses the install methods above instead.

---

## 🚗 Usage

1. Start DeepSeek Harness (`dsh web`) and open the **settings page** — find the GitPub (dsh-github) entry;
2. Fill in the publish details: plugin source directory, repository name, visibility, language mode (bilingual), etc.;
3. Click **Publish** — a **dedicated AI session** is created automatically;
4. The session automatically: creates the GitHub repo → uploads the plugin source → adds the `dsh-plugin` topic → generates the bilingual README & banner → pushes to GitHub;
5. After publishing, keep requesting fixes, UI polish or beautification in the same session — no need to leave the harness.

---

## ⚙️ Configuration

| Setting | Location | Description |
| :--- | :--- | :--- |
| `DSH_HOME` | Environment variable | DSH data root, defaults to `%USERPROFILE%\.dsh` |
| web profile | `$DSH_HOME\profiles\web\` | The profile directory holding web-plugin dependencies and patches |
| `package.json` | inside the web profile | Declares plugin packages under `dependencies` |
| `cordis.patch.yml` | inside the web profile | The user patch layer — add the plugin's id/name to the `insert` list |

Example `cordis.patch.yml` (inserting `dsh-github` after an existing row):

```yaml
- id: <existing-row-id>
  insert:
    - dsh-github
```

> 💡 The anchor row id depends on the current composed tree — run `dsh --profile web --dump-config` to inspect it.

**Token safety**: your GitHub token is only injected through environment variables
(e.g. `$env:GHPUB_TOKEN = (Get-Content -Raw <path>).Trim()`), never written into any committed file, and never shown in plain text in conversations.

---

## 📸 Screenshots

<!--
  Screenshot area: drop screenshots into the images\ folder of this session's workspace
  (e.g. settings.png, publish.png, repo.png). I will copy them into the repo's images\
  folder and lay them out here as a grid with ![name](images/xxx.png).
-->

<div align="center">

> 🖼️ **Placeholder** — drop usage screenshots (settings page, one-command publish flow, the resulting repo, etc.) into
> `F:\Deepseek_Harness\.gitpub\dsh-github\images\` in this session's workspace, and they will be laid out here automatically.

</div>

---

## 📄 License

[MIT](./LICENSE) © 2026 [LvsH13](https://github.com/LvsH13)

<div align="center">

<sub>Made for [DeepSeek Harness](https://github.com/deepseek-ai) · [dsh-plugin topic](https://github.com/topics/dsh-plugin)</sub>

</div>
