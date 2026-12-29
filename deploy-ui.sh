#!/bin/bash
# Download the latest GitHub build and swap it into Jellyfin
set -euo pipefail
W=/usr/share/jellyfin/web
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
curl -fL -o "$tmp/web.tar.gz" https://github.com/Havoczt/jellyfin-web/releases/download/ui-latest/web.tar.gz
mkdir "$tmp/web"
tar -xzf "$tmp/web.tar.gz" -C "$tmp/web"
test -f "$tmp/web/index.html"
# keep the stock UI the first time only
if [ ! -e "$W.orig" ]; then sudo cp -a "$W" "$W.orig"; fi
sudo rm -rf "$W"
sudo cp -r "$tmp/web" "$W"
sudo chmod -R a+rX "$W"
sudo systemctl restart jellyfin
echo DEPLOYED
