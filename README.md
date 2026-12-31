# SADACTYL

A Pterodactyl v2 panel theme by Sad (fakenotsads) — own branding and design, with a live theme editor concept, 312 theme settings, 12 layout presets and a 64-module feature catalogue.

## Run the demo in GitHub Codespaces (easiest)

1. Open https://github.com/fakenotsads/sadactyl
2. Click the green **Code** button -> **Codespaces** tab -> **Create codespace on main**
3. Wait for it to start. The demo auto-starts on port 3000 and Codespaces forwards it — click the port/preview popup, or open the **Ports** tab and open port 3000.

Direct link: https://github.com/codespaces/new?repo=fakenotsads/sadactyl

## Run locally

```bash
npm start
# open http://localhost:3000
```

## Install on a real Pterodactyl v2 panel

```bash
git clone https://github.com/fakenotsads/sadactyl.git
cd sadactyl
sudo bash install.sh /var/www/pterodactyl
```

Then add the two asset tags the installer prints to your panel layout/head, clear the panel cache and hard-refresh.

## Honest limits — read this

- **Installable now:** the front-end theme layer — `theme/assets/sadactyl.css`, `theme/assets/sadactyl.js`, `theme/theme.json` (312 settings catalogue + 12 layout presets) and the standalone demo (`index.html`).
- **UI-only in this package:** most of the 64 feature modules (billing, tickets, AI assistant, plugin/mod/FiveM/Rust/DayZ managers, backups to Google Drive, Proxmox, social sign-in, captcha providers, etc.) are presented in the demo/catalogue (`theme/features.json`) but need real backend addons, API keys and panel-side code to work on a live panel. This package does **not** make those backend features work by itself.
- Pterodactyl v2 theming hooks differ by panel build; if your panel does not load `/themes/...` assets, include the CSS/JS through your panel's custom head/layout mechanism instead.

## Structure

- `index.html` — standalone interactive demo (what Codespaces runs)
- `theme/theme.json` — settings catalogue and presets
- `theme/features.json` — the 64 feature modules by group
- `theme/assets/` — installable CSS/JS
- `install.sh` — copies theme assets into a panel directory
- `.devcontainer/` — Codespaces config, auto-starts demo on port 3000
