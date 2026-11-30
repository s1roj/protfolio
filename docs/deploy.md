# VPS'ga joylash

Bitta domen: `/` — 3D sayt, `/admin/` — admin panel, `/api` va `/uploads` — backend.
Hammasi bitta domenda bo'lgani uchun CORS kerak emas.

## 1. Serverga kerakli dasturlar (Ubuntu)

```bash
# Node.js 22+ va MongoDB o'rnatilgan deb hisoblanadi (ELMS serveridagidek)
sudo apt install -y nginx
# Puppeteer'ning Chrome'i uchun tizim kutubxonalari
sudo apt install -y libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
  libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2 fonts-noto
```

`fonts-noto` — skrinshotda kirill, arab va boshqa harflar kvadrat bo'lib chiqmasligi uchun.

## 2. Kod va build

```bash
cd /var/www/portfolio
cd backend && npm ci --omit=dev && cp .env.example .env   # .env ni to'ldiring
cd ../site && npm ci && npm run build
cd ../admin && npm ci && npm run build
```

`backend/.env` (prod):
- `NODE_ENV=production`, `HOST=127.0.0.1`, `PORT=5050`
- `MONGO_URI=mongodb://127.0.0.1:27017/portfolio`
- `JWT_SECRET=` — yangi tasodifiy qiymat (48 bayt hex)
- `SITE_ORIGIN=https://<domen>` — iframe tekshiruvi shu manzil bo'yicha
- `CHROME_NO_SANDBOX=false` (backend root emas, alohida foydalanuvchi ostida ishlasin)

Admin yaratish (parolni o'zingiz yozasiz): `cd backend && npm run admin`

## 3. systemd

`/etc/systemd/system/portfolio.service`:

```ini
[Unit]
Description=Portfolio backend
After=network.target mongod.service

[Service]
User=portfolio
WorkingDirectory=/var/www/portfolio/backend
ExecStart=/usr/bin/node index.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo useradd -r -m -s /usr/sbin/nologin portfolio   # Puppeteer Chrome'ni ~/.cache ga yuklaydi
sudo chown -R portfolio /var/www/portfolio/backend
sudo -u portfolio bash -c 'cd /var/www/portfolio/backend && npx puppeteer browsers install chrome'
sudo systemctl enable --now portfolio
```

## 4. nginx

```nginx
server {
  server_name <domen>;
  root /var/www/portfolio/site/dist;
  client_max_body_size 6m;

  location /api/     { proxy_pass http://127.0.0.1:5050; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }
  location /uploads/ { proxy_pass http://127.0.0.1:5050; }

  location /admin/ {
    alias /var/www/portfolio/admin/dist/;
    try_files $uri $uri/ /admin/index.html;
    add_header X-Frame-Options DENY;
  }

  location /models/ { expires 30d; }
  location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
  location / { try_files $uri /index.html; }
}
```

So'ng `sudo certbot --nginx -d <domen>` bilan HTTPS.

## 5. Tekshiruv ro'yxati

- [ ] `https://<domen>/api/health` → `{"ok":true}`
- [ ] Admin'ga kirish, bo'sh joyga sayt qo'shish — 10-30 soniyada rasm chiqadi
- [ ] 3D xonada plakat ko'rinadi, kirganda sayt ochiladi
- [ ] Zaxira: `mongodump --db portfolio` va `backend/uploads/` papkasi
