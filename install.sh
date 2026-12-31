#!/usr/bin/env bash
# SADACTYL installer for a real Pterodactyl v2 panel (front-end theme assets).
set -e
PANEL_DIR="${1:-/var/www/pterodactyl}"
if [ ! -d "$PANEL_DIR" ]; then echo "Panel dir not found: $PANEL_DIR"; echo "Usage: sudo bash install.sh /var/www/pterodactyl"; exit 1; fi
DEST="$PANEL_DIR/public/themes/sadactyl"
echo "Installing SADACTYL theme assets to $DEST"
sudo mkdir -p "$DEST"
sudo cp -r theme/* "$DEST/"
echo "Done. Now add to your panel layout/head:"
echo '  <link rel="stylesheet" href="/themes/sadactyl/assets/sadactyl.css">'
echo '  <script src="/themes/sadactyl/assets/sadactyl.js"></script>'
echo "Then clear panel cache and hard-refresh. Backend features (billing, tickets, game managers) need their own addons - see README."
