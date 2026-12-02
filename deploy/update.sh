#!/usr/bin/env bash
# Yangilash: sudo bash update.sh <portfolio.tgz>
set -euo pipefail

ARCHIVE="$(realpath "${1:?Arxiv kerak: sudo bash update.sh portfolio.tgz}")"
APP=/opt/portfolio
WWW=/var/www/portfolio
ENV="$APP/backend/.env"
BK="/root/backups/portfolio/$(date +%F-%H%M)"
as_app() { sudo -u portfolio -H bash -c "$1"; }

echo "== Zaxira: $BK"
mkdir -p "$BK"
MONGO_URI="$(grep -E '^MONGO_URI=' "$ENV" | cut -d= -f2- | tr -d "\"'")"
mongodump --uri="$MONGO_URI" --archive="$BK/db.archive.gz" --gzip --quiet
tar -czf "$BK/uploads.tgz" -C "$APP/backend" uploads 2>/dev/null || true
tar -czf "$BK/www.tgz" -C "$WWW" .

echo "== Kod: $APP"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
tar -xzf "$ARCHIVE" -C "$TMP"
rsync -a --delete --exclude='.env' --exclude='uploads/' --exclude='node_modules/' --exclude='dist/' "$TMP/" "$APP/"
chown -R portfolio:portfolio "$APP"
chmod 600 "$ENV"

echo "== Backend bog'liqliklari"
as_app "cd $APP/backend && npm ci --omit=dev --no-audit --no-fund"
# chala yuklangan Chrome papkasi qolsa, puppeteer qayta yuklamaydi
as_app 'for d in ~/.cache/puppeteer/chrome/linux-*; do [ -x "$d/chrome-linux64/chrome" ] || rm -rf "$d"; done'
as_app "cd $APP/backend && npx puppeteer browsers install chrome --retry 3"

for d in site admin; do
  echo "== Build: $d"
  as_app "cd $APP/$d && npm ci --no-audit --no-fund && npm run build"
  rsync -a --delete "$APP/$d/dist/" "$WWW/$d/"
done

# ko'p kishilik xona (WebSocket): 2026-12-02 gacha o'rnatilgan serverlarda bu blok yo'q
NGINX=/etc/nginx/sites-available/portfolio
if [ -f "$NGINX" ] && ! grep -q 'location /ws' "$NGINX"; then
  echo "== nginx: /ws qo'shilmoqda"
  cp "$NGINX" "$BK/nginx-portfolio"
  perl -0pi -e 's|\n([ \t]*)location /api/ \{|\n$1location /ws {\n$1    proxy_pass http://127.0.0.1:5050;\n$1    proxy_http_version 1.1;\n$1    proxy_set_header Upgrade \$http_upgrade;\n$1    proxy_set_header Connection "upgrade";\n$1    proxy_set_header Host \$host;\n$1    proxy_read_timeout 120s;\n$1}\n\n$1location /api/ {|' "$NGINX"
  if nginx -t; then systemctl reload nginx; else cp "$BK/nginx-portfolio" "$NGINX"; echo "nginx xato berdi, eski fayl qaytarildi"; exit 1; fi
fi

echo "== Qayta ishga tushirish"
systemctl restart portfolio
for i in $(seq 1 20); do
  curl -fsS http://127.0.0.1:5050/api/health >/dev/null 2>&1 && break
  sleep 1
done
systemctl is-active portfolio
curl -fsS http://127.0.0.1:5050/api/health || { journalctl -u portfolio -n 40 --no-pager; exit 1; }
echo
echo "== Tayyor. Zaxira: $BK"
