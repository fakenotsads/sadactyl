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

## Fully working standalone backend (v1.0.0)

`npm start` now runs a real Node backend (zero dependencies, port 3000)
serving the UI plus a JSON API, with data persisted to `data/db.json`:

- Auth: register/login/logout, sessions (cookie + Bearer), scrypt
  password hashing, own math captcha, Google/Discord/GitHub OAuth code
  paths (set `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, etc. in env to
  enable; without keys they return a clear "not configured" error).
- Billing: plans, orders, invoices. Support: tickets, help center/FAQ,
  community forum, announcements, ads manager, AI assistant.
- Hosting: databases, subdomains, allocation pools, free servers,
  storage, Proxmox/VPS records, watchdog, activity log, recycle bin
  (soft-delete + restore), local backups with restore, status page,
  resource alerts, log doctor.
- Servers: CRUD, start/stop/restart, console commands (help/list/tps/
  say/stop), egg switcher and transfer records.
- Game managers: plugins, mods, versions, modpacks, worlds, players,
  configs, FiveM, Rust (mods/wipes/players), DayZ, Hytale.
- Theme editor settings (312-setting catalogue) and 64 addon
  enable/disable states persist server-side. Cookie consent and
  security toggles (shield, DB guard, captcha, provider status).
- Generic CRUD API: `/api/collections/<name>` for every module above.

## Buy SADACTYL

SADACTYL is a commercial product by Sad (fakenotsads) — see LICENSE.
Buyers get the full package, updates for the version they bought, and
support through the store page where they purchased.

Suggested pricing (seller may adjust):

| Tier | Price | For |
|---|---|---|
| Starter | $19.99 | 1 panel, theme + backend, community support |
| Pro | $34.99 | 1 panel, all 64 modules, priority support |
| Host | $59.99 | Up to 3 panels, all modules, priority support |

For comparison, similar all-in-one Pterodactyl themes sell around
$44.98. SADACTYL Pro undercuts that while including a working
standalone backend, not just a front-end skin.

Install after purchase:

```bash
unzip sadactyl-v1.0.0.zip && cd sadactyl
npm start            # standalone panel on http://localhost:3000
# or install the theme layer on a real panel:
sudo bash install.sh /var/www/pterodactyl
```

Support terms (placeholder — seller to finalize): support covers
installation help and bug fixes for the purchased version; it does not
cover custom development, third-party panel/Wings issues, or refunds
after download except where the store's policy requires them.

## Honest limits for buyers — read before buying

- The standalone backend above is fully working on its own.
- Connecting SADACTYL to a **live Pterodactyl panel + Wings** still
  requires your own panel, Wings node and API keys; SADACTYL does not
  magically integrate with a panel you do not have, and game-server
  actions (real console, real files, real players) run against the
  standalone backend's data until that integration is configured.
- Social sign-in, reCAPTCHA/Turnstile, Google Drive backups, Discord
  bot and external billing need your own API keys/accounts.
- Always keep your own backups before installing on a production panel.
