<div align="center" style="background-color:#0b1220; border:1px solid #1e3a8a; border-radius:16px; padding:28px 20px;">

<img src="assets/icons/whale.svg" width="48" height="48" alt="dsh whale" />

# dsh-github

[中文](./README.md) | [**English**] | [dsh-plugin topic](https://github.com/topics/dsh-plugin)

[![platform](https://img.shields.io/badge/platform-Web%20Plugin-38bdf8)](https://github.com/LvsH13/dsh-github)
[![for](https://img.shields.io/badge/for-DeepSeek%20Harness-6366f1)](https://github.com/deepseek-ai)
[![install](https://img.shields.io/badge/one--command-install-0ea5e9)](#installation)
[![version](https://img.shields.io/badge/version-1.1.1-34d399)](https://github.com/LvsH13/dsh-github/releases)
[![license](https://img.shields.io/badge/license-MIT-94a3b8)](LICENSE)
[![dsh-plugin](https://img.shields.io/badge/topic-dsh-plugin-22d3ee)](https://github.com/topics/dsh-plugin)

**Publish your DeepSeek Harness plugins to GitHub with a single command.**

Built specifically for DeepSeek Harness — **smarter · more convenient · auto-polished**.
Post-publish tweaks, UI refinements and beautification all happen in the same session.

![GitHub Cover](assets/cover.png)

</div>

---

## <img src="assets/icons/sparkles.svg" width="22" height="22" alt="features" /> Features

|  | Feature | Description |
| :---: | :--- | :--- |
| <img src="assets/icons/rocket.svg" width="20" height="20" alt="one-command" /> | One-command publish | Triggered from the DeepSeek Harness settings page — one command uploads your complete local plugin source to a GitHub repository |
| <img src="assets/icons/bot.svg" width="20" height="20" alt="ai session" /> | Smart AI session | Publishing spawns a dedicated AI session that handles repo creation, source upload and push automatically |
| <img src="assets/icons/tag.svg" width="20" height="20" alt="topic" /> | Auto topic tagging | The repository is tagged with the [`dsh-plugin`](https://github.com/topics/dsh-plugin) topic so the DSH plugin ecosystem can find it |
| <img src="assets/icons/globe.svg" width="20" height="20" alt="bilingual" /> | Bilingual README | Auto-generates a bilingual README (Chinese & English) plus a dark-tech banner for a global audience |
| <img src="assets/icons/palette.svg" width="20" height="20" alt="polish" /> | Ongoing polish | Post-publish fixes, UI detail tweaks and beautification continue in the same session — no need to republish |
| <img src="assets/icons/lock.svg" width="20" height="20" alt="secure" /> | Secure by design | Your GitHub token is only injected via environment variables and never written into any committed file |

---

## <img src="assets/icons/package.svg" width="22" height="22" alt="install" /> Installation

> This is a **Web plugin** — the one-command install below is the recommended path.

### <img src="assets/icons/zap.svg" width="20" height="20" alt="one-command" /> Option 1: One-command install (recommended)

Run this in any terminal:

```bash
dsh plugin --profile web add github:LvsH13/dsh-github
```

The command runs `pnpm add` inside your web profile directory, adding `dsh-github` to its dependencies automatically.
Then add the plugin to the `insert` list of `cordis.patch.yml` as described in the [Configuration](#configuration) section, and restart `dsh web`.

> <img src="assets/icons/bulb.svg" width="16" height="16" alt="tip" /> If `dsh` is not found, install DeepSeek Harness first — the `dsh` CLI becomes globally available afterwards.

### <img src="assets/icons/wrench.svg" width="20" height="20" alt="manual" /> Option 2: Manual install

1. Open your web profile directory (default `%USERPROFILE%\.dsh\profiles\web`, customizable via the `DSH_HOME` environment variable);
2. Add the package to `dependencies` in `package.json`:

   ```json
   "dsh-github": "github:LvsH13/dsh-github"
   ```

3. Add the plugin to the `insert` list of `cordis.patch.yml` (see the [Configuration](#configuration) section);
4. Restart DeepSeek Harness (`dsh web`).

### <img src="assets/icons/puzzle.svg" width="20" height="20" alt="preset" /> Note on Agent-preset plugins

For **Agent-preset** plugins: copy the plugin directory into your preset root
(e.g. `%USERPROFILE%\.dsh\.agent-presets\`) and restart — it takes effect immediately.
This plugin is a **Web plugin**, so it uses the install methods above instead.

---

## <img src="assets/icons/compass.svg" width="22" height="22" alt="usage" /> Usage

1. Start DeepSeek Harness (`dsh web`) and open the **settings page** — find the **Git 发布 / Git Pub** (GitPub) entry;
2. Fill in the publish details: plugin source directory, repository name, description, design requirements, language mode and visibility — then paste your Personal Access Token (see the tutorial below);
3. Click **Publish** — a **dedicated AI session** is created automatically;
4. The session automatically: creates the GitHub repo → uploads the plugin source → adds the `dsh-plugin` topic → generates the bilingual README & cover → pushes to GitHub;
5. After publishing, keep requesting fixes, UI polish or beautification in the same session — no need to leave the harness.

### <img src="assets/icons/key.svg" width="20" height="20" alt="token" /> Getting a Personal Access Token (step-by-step)

Publishing plugins requires a GitHub **Personal Access Token** — think of it as a "publish-only key". The whole process takes about 2 minutes:

1. **Open GitHub and sign in**: visit <https://github.com/login> in your browser and sign in (create an account first via **Sign up** if you don't have one);
2. **Open settings**: click **your avatar** in the top-right corner → choose **Settings** from the dropdown menu;
3. **Find Developer settings**: scroll **all the way down** the left-hand settings menu and click **Developer settings** at the very bottom;
4. **Open the tokens page**: click **Personal access tokens** in the left menu to expand it, then click **Tokens (classic)**;
   > Direct link: <https://github.com/settings/tokens> (open it while signed in to jump straight there)
5. **Create a token**: click the green **Generate new token** button in the top-right, then choose **Generate new token (classic)**;
6. **Add a note**: in the **Note** field, type something like `dsh-github-publish` so you can recognize it later;
7. **Set an expiration**: in **Expiration**, pick a duration — `30 days` is recommended (plenty for one publish, and shorter is safer);
8. **Select scopes**: tick **`repo`** in the **Select scopes** area (the whole repo group, including `repo:status`, `repo_deployment`, `public_repo`, etc., is selected automatically) — this permission is **required** to publish repositories;
9. **Generate the token**: click the green **Generate token** button at the bottom of the page;
10. **Copy the token**: a string starting with **`ghp_`** appears at the top of the page — click the **copy button** on its right;
    > <img src="assets/icons/warning.svg" width="16" height="16" alt="warning" /> **Important**: this string is shown **only once**. Once you close or refresh the page it is gone forever — copy and store it safely right away;
11. **Paste it into the plugin**: return to DeepSeek Harness → Settings → **Git 发布 / Git Pub**, and paste the token into the **Personal Access Token** field (used for this session only, never saved);
12. **Publish**: fill in the remaining details and click Publish — the AI session automatically handles repo creation, upload, polish and push;
13. **Delete it afterwards (recommended)**: once publishing is done, go back to <https://github.com/settings/tokens> and click **Delete** next to the token to eliminate any risk of leakage.

**Quick path**: `github.com → avatar → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic)`

> **Troubleshooting**:
> - **401/403 or insufficient permissions**: check that the `repo` scope is selected and the token hasn't expired; simply generate a fresh token;
> - **Token rejected**: make sure you didn't copy extra spaces or miss characters — copy and paste again;
> - **Security**: treat the token like a password — never share it, never put it in code or chat logs. This plugin only uses it to access your own repositories, and only via environment variables — it is never written to disk.

---

## <img src="assets/icons/gear.svg" width="22" height="22" alt="config" /> Configuration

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

> <img src="assets/icons/bulb.svg" width="16" height="16" alt="tip" /> The anchor row id depends on the current composed tree — run `dsh --profile web --dump-config` to inspect it.

**Token safety**: your GitHub token is only injected through environment variables
(e.g. `$env:GHPUB_TOKEN = (Get-Content -Raw <path>).Trim()`), never written into any committed file, and never shown in plain text in conversations.

---

## <img src="assets/icons/camera.svg" width="22" height="22" alt="screenshots" /> Screenshots

| Settings page — Git Pub entry | One-command publish session |
| :---: | :---: |
| ![Settings page Git Pub entry](images/settings.png) | ![Publish session](images/publish-session.png) |

**The result: your GitHub repository page** — bilingual README + dark-tech cover + dsh-plugin topic

![Published GitHub repository page](images/repo-result.png)

> Want more screenshots (installation steps, token setup, before/after polish)? Drop them into the `images\` folder of this session's workspace and they will be laid out here automatically.

---

## <img src="assets/icons/scroll.svg" width="22" height="22" alt="license" /> License

[MIT](./LICENSE) © 2026 [LvsH13](https://github.com/LvsH13)

<div align="center">

<sub>Made for [DeepSeek Harness](https://github.com/deepseek-ai) · [dsh-plugin topic](https://github.com/topics/dsh-plugin)</sub>

</div>
