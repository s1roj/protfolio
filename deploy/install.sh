#!/usr/bin/env bash
# Birinchi o'rnatish: sudo bash install.sh <portfolio.tgz> <domen>
# Qayta ishga tushirsa bo'ladi: bor narsani (foydalanuvchi, .env, nginx fayli) qayta yaratmaydi.
set -euo pipefail

ARCHIVE="$(realpath "${1:?Arxiv kerak: sudo bash install.sh portfolio.tgz domen.uz}")"
DOMAIN="${2:?Domen kerak: sudo bash install.sh portfolio.tgz domen.uz}"
SERVER_IP=95.182.117.244
APP=/opt/portfolio
WWW=/var/www/portfolio
ENV="$APP/backend/.env"
PORT=5050
NGINX=/etc/nginx/sites-available/portfolio
as_app() { sudo -u portfolio -H bash -c "$1"; }

[ "$(id -u)" = 0 ] || { echo "sudo bilan ishga tushiring"; exit 1; }

echo "== 1. Xotira va disk"
free -h | head -2
df -h / | tail -1

echo "== 2. Chrome kutubxonalari"
apt-get install -y -qq libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
  libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2 fonts-noto unzip >/dev/null

echo "== 3. Foydalanuvchi va papkalar"
id portfolio >/dev/null 2>&1 || useradd -r -m -s /usr/sbin/nologin portfolio
mkdir -p "$APP" "$WWW/site" "$WWW/admin"

echo "== 4. Kod: $APP"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
tar -xzf "$ARCHIVE" -C "$TMP"
rsync -a --delete --exclude='.env' --exclude='uploads/' --exclude='node_modules/' --exclude='dist/' "$TMP/" "$APP/"

if [ ! -f "$ENV" ]; then
  echo "== 5. MongoDB: portfolio bazasi va portfolio_app foydalanuvchisi"
  # /root/.surxon-mongo-admin bitta qator: login:parol
  IFS=: read -r MADMIN MPASS < /root/.surxon-mongo-admin || true
  if [ -z "${MADMIN:-}" ] || [ -z "${MPASS:-}" ]; then
    read -rp "   MongoDB administrator login: " MADMIN
    read -rsp "   MongoDB administrator paroli (ko'rinmaydi): " MPASS
    echo
  fi
  DBPASS="$(openssl rand -hex 24)"
  # parollar buyruq qatoriga emas, muhit orqali beriladi: `ps` da ko'rinmaydi
  MADMIN="$MADMIN" MPASS="$MPASS" DBPASS="$DBPASS" mongosh --quiet mongodb://127.0.0.1:27017/admin --eval '
    db.getSiblingDB("admin").auth(process.env.MADMIN, process.env.MPASS);
    const d = db.getSiblingDB("portfolio");
    const roles = [{ role: "readWrite", db: "portfolio" }];
    if (d.getUser("portfolio_app")) d.updateUser("portfolio_app", { pwd: process.env.DBPASS, roles });
    else d.createUser({ user: "portfolio_app", pwd: process.env.DBPASS, roles });
    print("   portfolio_app tayyor");'
  unset MPASS

  cat > "$ENV" <<EOF
NODE_ENV=production
HOST=127.0.0.1
PORT=$PORT
MONGO_URI=mongodb://portfolio_app:$DBPASS@127.0.0.1:27017/portfolio?authSource=portfolio
JWT_SECRET=$(openssl rand -hex 48)
SITE_ORIGIN=https://$DOMAIN
CORS_ORIGINS=
CHROME_NO_SANDBOX=false
ALLOW_PRIVATE_URLS=false
JOBS=
EOF
  unset DBPASS
  echo "   .env yaratildi"
else
  echo "== 5. .env bor, tegilmadi"
fi
chown -R portfolio:portfolio "$APP"
chmod 600 "$ENV"

echo "== 6. Backend bog'liqliklari va Chrome"
as_app "cd $APP/backend && npm ci --omit=dev --no-audit --no-fund"
# chala yuklangan Chrome papkasi qolsa, puppeteer qayta yuklamaydi
as_app 'for d in ~/.cache/puppeteer/chrome/linux-*; do [ -x "$d/chrome-linux64/chrome" ] || rm -rf "$d"; done'
as_app "cd $APP/backend && npx puppeteer browsers install chrome --retry 3"

for d in site admin; do
  echo "== 7. Build: $d"
  as_app "cd $APP/$d && npm ci --no-audit --no-fund && npm run build"
  rsync -a --delete "$APP/$d/dist/" "$WWW/$d/"
done

echo "== 8. Chrome uchun AppArmor profili (Ubuntu 24.04 sandbox)"
cat > /etc/apparmor.d/portfolio-chrome <<'EOF'
abi <abi/4.0>,
include <tunables/global>

profile portfolio-chrome /home/portfolio/.cache/puppeteer/chrome/*/chrome-linux64/chrome flags=(unconfined) {
  userns,
}
EOF
apparmor_parser -r /etc/apparmor.d/portfolio-chrome
as_app "cd $APP/backend && node -e \"require('puppeteer').launch().then(async b => { const p = await b.newPage(); await p.setContent('<h1>ok</h1>'); console.log('   Chrome ishladi:', await b.version()); await b.close(); })\""

echo "== 9. systemd: portfolio"
cat > /etc/systemd/system/portfolio.service <<'EOF'
[Unit]
Description=Portfolio backend
After=network.target mongod.service
Requires=mongod.service

[Service]
User=portfolio
WorkingDirectory=/opt/portfolio/backend
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable portfolio >/dev/null 2>&1
systemctl restart portfolio
for i in $(seq 1 20); do
  curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && break
  sleep 1
done
curl -fsS "http://127.0.0.1:$PORT/api/health" || { journalctl -u portfolio -n 40 --no-pager; exit 1; }
echo

resolves() { getent ahostsv4 "$1" | awk '{print $1}' | grep -qx "$SERVER_IP"; }
NAMES="$DOMAIN www.$DOMAIN"

echo "== 10. nginx: $NAMES"
if [ ! -f "$NGINX" ]; then
  cat > "$NGINX" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name $NAMES;
    client_max_body_size 6m;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml model/gltf-binary;

    location /ws {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_read_timeout 120s;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    location /uploads/ {
        proxy_pass http://127.0.0.1:$PORT;
    }

    location = /admin {
        return 301 /admin/;
    }

    location = /admin/index.html {
        root $WWW;
        expires -1;
        add_header X-Frame-Options DENY;
    }

    location /admin/assets/ {
        root $WWW;
        expires 1y;
        try_files \$uri =404;
    }

    location /admin/ {
        root $WWW;
        try_files \$uri \$uri/ /admin/index.html;
        add_header X-Frame-Options DENY;
    }

    location = /index.html {
        root $WWW/site;
        expires -1;
    }

    location /assets/ {
        root $WWW/site;
        expires 1y;
        try_files \$uri =404;
    }

    location /models/ {
        root $WWW/site;
        expires 30d;
        try_files \$uri =404;
    }

    location / {
        root $WWW/site;
        try_files \$uri \$uri/ /index.html;
    }
}
EOF
  ln -sf "$NGINX" /etc/nginx/sites-enabled/portfolio
  nginx -t
  systemctl reload nginx
else
  echo "   nginx fayli bor, tegilmadi (certbot o'zgartirgan bo'lishi mumkin)"
fi

echo "== 11. SSL"
# DNS hali tarqalmagan bo'lsa, cron har 15 daqiqada tekshiradi, sertifikat olingach o'zini o'chiradi
SSL_SCRIPT=/usr/local/sbin/portfolio-ssl
cat > "$SSL_SCRIPT" <<EOF
#!/usr/bin/env bash
resolves() { getent ahostsv4 "\$1" | awk '{print \$1}' | grep -qx "$SERVER_IP"; }
resolves "$DOMAIN" || exit 0
ARGS="-d $DOMAIN"
resolves "www.$DOMAIN" && ARGS="\$ARGS -d www.$DOMAIN"
certbot --nginx -n \$ARGS --redirect && rm -f /etc/cron.d/portfolio-ssl
EOF
chmod 700 "$SSL_SCRIPT"
if certbot certificates 2>/dev/null | grep -q "Domains: .*\b$DOMAIN\b"; then
  echo "   sertifikat bor"
elif resolves "$DOMAIN"; then
  "$SSL_SCRIPT"
else
  echo "*/15 * * * * root $SSL_SCRIPT >> /var/log/portfolio-ssl.log 2>&1" > /etc/cron.d/portfolio-ssl
  echo "   $DOMAIN hali $SERVER_IP ga qaramayapti. DNS o'tgach SSL avtomatik olinadi (/var/log/portfolio-ssl.log)."
fi

echo "== 12. Admin"
if as_app "cd $APP/backend && node -e \"require('dotenv').config({quiet:true});const m=require('mongoose');m.connect(process.env.MONGO_URI).then(()=>require('./models/admin').countDocuments()).then(n=>{process.exitCode=n?0:1}).finally(()=>m.disconnect())\""; then
  echo "   admin bor"
else
  echo "   Admin yo'q, yarating (parol kamida 8 belgi, harf va raqam):"
  as_app "cd $APP/backend && npm run --silent admin"
fi

echo "== 13. Tekshiruv"
curl -fsS "https://$DOMAIN/api/health" && echo "   https://$DOMAIN ishlayapti" || echo "   https hali ishlamayapti (DNS yoki SSL)"
curl -fsS -o /dev/null -w "   surxon-migrant.uz: %{http_code}\n" https://surxon-migrant.uz/ || true
echo "== Tayyor: https://$DOMAIN  admin: https://$DOMAIN/admin/"
