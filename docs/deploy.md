# Server va joylash

Bitta VPS'da bir nechta loyiha ishlaydi. Bu hujjatda:

1. **Umumiy server**: kirish, o'rnatilgan dasturlar, kim qaysi port va papkani band qilgan, yangi loyiha qo'shish qoidalari.
2. **Surxon Migrant**: serverda turgan loyiha, qisqacha. To'liq yo'riqnoma `E:\surxon-migrant\docs\deploy.md` da.
3. **Portfolio**: shu loyihani shu serverga joylash.

Parollar, kalitlar va `.env` qiymatlari bu hujjatga yozilmaydi. Ular faqat serverda turadi.

---

## 1. Umumiy server

### Asosiy ma'lumot

| Nima | Qiymat |
|---|---|
| IP | `95.182.117.244` |
| Joylashuv | O'zbekiston (Surxon Migrant uchun majburiy: O'RQ-547, shaxsiy ma'lumotlar) |
| OS | Ubuntu 24.04 |
| Dasturlar | Node.js 24 (`/usr/bin/node`), MongoDB 8.0, nginx, certbot (Let's Encrypt, avtomatik yangilanadi), rsync, curl |
| Kirish foydalanuvchisi | `ubuntu`. SSH kalit bilan kiradi, `sudo` esa **`ubuntu` parolini so'raydi** |
| Ish kompyuteridagi kalit | `C:\Users\User\.ssh\surxon_deploy` (passphrase'siz, 2026-11-09 da serverning `authorized_keys` ga qo'shilgan) |
| Ochiq portlar | 22 (SSH), 80, 443. Backendlar faqat `127.0.0.1` da tinglaydi, tashqariga nginx orqali chiqadi |
| MongoDB | Faqat `127.0.0.1:27017`, **avtorizatsiya yoqilgan**. Har loyihaning o'z bazasi va o'z foydalanuvchisi bor. Administrator login va paroli `/root/.surxon-mongo-admin` da |

### Kirish

PowerShell'dan:

```powershell
ssh -t -i C:\Users\User\.ssh\surxon_deploy ubuntu@95.182.117.244
```

Git Bash'da kalit yo'li `~/.ssh/surxon_deploy` bo'ladi.

- `sudo` buyrug'i parol so'raydi. Parol yozish uchun terminal kerak, shuning uchun `sudo` li buyruqlar **o'z PowerShell oynangizda** `ssh -t ...` bilan ishga tushiriladi. Claude Code'dagi `!` buyrug'ida terminal yo'q, u yerda `sudo` xato beradi. Claude sandbox'idan SSH ulanishi umuman bloklanishi ham mumkin.
- Fayl yuklash: `scp -i C:\Users\User\.ssh\surxon_deploy fayl ubuntu@95.182.117.244:~/`. Fayllar avval `/home/ubuntu/` ga tushadi, keyin skript `sudo` bilan joyiga ko'chiradi.
- FileZilla ham `/home/ubuntu` ni ochadi. Boshqa papkaga o'tish uchun "Удаленный сайт" maydoniga yo'lni yozib Enter bosiladi. `/opt` va `/var/www` ga FileZilla bilan yozib bo'lmaydi: ular `root` yoki loyiha foydalanuvchisiga tegishli.

### Band qilingan joylar

Yangi loyiha qo'shishdan oldin shu jadvalni tekshiring. Qo'shilgandan keyin unga yangi qator yozing.

| | Surxon Migrant | Portfolio |
|---|---|---|
| Domen | `surxon-migrant.uz`, `www.surxon-migrant.uz` | `s1roj.uz`, `www.s1roj.uz` |
| Backend porti | `5000` | `5050` |
| Tizim foydalanuvchisi | `surxon` | `portfolio` |
| Kod | `/opt/surxon-migrant/` | `/opt/portfolio/` |
| Tayyor frontend (`dist`) | `/var/www/surxon-migrant/{site,admin}/` | `/var/www/portfolio/{site,admin}/` |
| systemd servisi | `surxon-migrant-backend` | `portfolio` |
| nginx fayli | `/etc/nginx/sites-available/surxon-migrant` | `/etc/nginx/sites-available/portfolio` |
| MongoDB | ilova foydalanuvchisi `surxon_app` | baza `portfolio`, foydalanuvchi `portfolio_app` |
| Zaxira | `/root/backups/<sana-soat>/` | `/root/backups/portfolio/<sana-soat>/` |

### Yangi loyiha qo'shish qoidalari

1. **Alohida port** (`127.0.0.1` da) va **alohida tizim foydalanuvchisi**. Bir loyiha buzilsa yoki buzib kirilsa, boshqasining fayllariga yeta olmaydi.
2. **Alohida MongoDB bazasi va foydalanuvchisi**. Foydalanuvchiga faqat o'z bazasiga `readWrite` huquqi beriladi.
3. **Alohida nginx fayli** va domen. SSL `certbot --nginx -d <domen>` bilan olinadi. Certbot nginx faylini o'zi tahrirlaydi. Keyin faylni loyihadagi nusxa bilan ustidan yozib yubormang, aks holda SSL qatorlari o'chib ketadi.
4. DNS: domenning A yozuvi `95.182.117.244` ga qaratiladi. `www` kerak bo'lsa, unga ham.
5. **Boshqa loyihaning `.env`, `uploads/` va bazasiga tegilmaydi.**
6. Har o'zgarishdan keyin `sudo nginx -t && sudo systemctl reload nginx`. `nginx -t` xato bersa, reload qilinmaydi, aks holda ikkala sayt ham to'xtaydi.
7. Yangi og'ir dastur qo'shishdan oldin xotirani tekshiring: `free -h`, `df -h`. Portfolio'dagi Puppeteer Chrome'i bitta skrinshotga 300–500 MB RAM oladi.

### Foydali buyruqlar

```bash
systemctl status <servis>                   # holati
journalctl -u <servis> -n 100 --no-pager    # oxirgi loglar
sudo systemctl restart <servis>
sudo ss -ltnp                               # qaysi port kimda band
sudo nginx -t && sudo systemctl reload nginx
sudo certbot certificates                   # SSL sertifikatlar va muddati
free -h && df -h
```

---

## 2. Surxon Migrant (serverda bor)

- Sayt `https://surxon-migrant.uz`, admin `/admin/`, API `/api`, backend porti 5000.
- Yangilash uchun kompyuterdan, loyiha papkasida Git Bash'da:
  ```bash
  git archive --format=tar.gz -o surxon-update.tgz HEAD
  scp surxon-update.tgz deploy/update.sh ubuntu@95.182.117.244:~/
  ssh -t ubuntu@95.182.117.244 "sudo bash ~/update.sh ~/surxon-update.tgz"
  ```
  `update.sh` avval zaxira oladi, keyin kodni `rsync` bilan yangilaydi (`.env` va `uploads/` ga tegmaydi), build qiladi, servisni qayta ishga tushirib tekshiradi.
- `git archive` faqat **commit qilingan** kodni oladi. Deploydan oldin `git pull` qiling: lokal nusxa `origin/main` dan orqada qolsa, eski kod serverga chiqib ketadi (2026-11-11 da shunday bo'lgan).
- `.env` ni o'zgartirish: `sudo nano /opt/surxon-migrant/backend/.env`, keyin `sudo systemctl restart surxon-migrant-backend`. Masalan `ANTHROPIC_API_KEY` bir qatorda, bo'sh joy va qo'shtirnoqsiz yoziladi.
- Tafsilotlar (papkalar jadvali, `.env` o'zgaruvchilari, SMS, zaxira va orqaga qaytarish): `E:\surxon-migrant\docs\deploy.md`.

---

## 3. Portfolio

Bitta domen: `/` — 3D sayt, `/admin/` — admin panel, `/api` va `/uploads` — backend. Hammasi bitta domenda bo'lgani uchun CORS kerak emas.

### 3.0. Skript bilan (asosiy yo'l)

3.1–3.4 dagi hamma qadamlarni `deploy/install.sh` bajaradi. Qayta ishga tushirsa bo'ladi: bor foydalanuvchi, `.env` va nginx faylini qayta yaratmaydi. DNS hali tarqalmagan bo'lsa, `/etc/cron.d/portfolio-ssl` har 15 daqiqada tekshiradi. DNS serverga qaragach sertifikatni o'zi oladi va o'zini o'chiradi. Log: `/var/log/portfolio-ssl.log`.

Kompyuterda, `E:\portfolio` da, Git Bash'da:

```bash
git -c core.autocrlf=false archive --format=tar.gz -o portfolio.tgz HEAD backend admin site shared
scp -i ~/.ssh/surxon_deploy portfolio.tgz deploy/install.sh deploy/update.sh ubuntu@95.182.117.244:~/
ssh -t -i ~/.ssh/surxon_deploy ubuntu@95.182.117.244 "sudo bash ~/install.sh ~/portfolio.tgz s1roj.uz"
```

Skript `sudo` parolini va portfolio admini uchun login-parolni so'raydi. MongoDB administratori ma'lumotini `/root/.surxon-mongo-admin` dan (`login:parol`) o'zi o'qiydi: u faqat `portfolio_app` foydalanuvchisini yaratish uchun kerak. `portfolio_app` paroli, `JWT_SECRET` va `.env` avtomatik yaratiladi. Chrome sinovdan o'tkaziladi, oxirida `https://s1roj.uz/api/health` va qo'shni `surxon-migrant.uz` tekshiriladi.

Yangilash: yuqoridagi `git archive` va `scp`, keyin `ssh -t ... "sudo bash ~/update.sh ~/portfolio.tgz"`. Skript avval zaxira oladi (`/root/backups/portfolio/<sana-soat>/`), keyin kodni yangilaydi, build qiladi va servisni qayta ishga tushiradi. nginx faylida `location /ws` bo'lmasa (ko'p kishilik xona), skript uni `location /api/` oldiga qo'shadi va `nginx -t` dan o'tsa nginx'ni qayta yuklaydi; xato bo'lsa eski faylni qaytaradi.

`core.autocrlf=false` kerak: bu kompyuterda `autocrlf=true`, aks holda arxivdagi fayllar CRLF bilan ketadi.

### 3.1. Qo'shimcha dasturlar

Node, MongoDB va nginx serverda bor. Faqat Puppeteer Chrome'i uchun tizim kutubxonalari o'rnatiladi:

```bash
sudo apt install -y libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 \
  libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2 fonts-noto unzip
```

`fonts-noto` kerak, aks holda skrinshotda kirill, arab va boshqa harflar kvadrat bo'lib chiqadi.

### 3.2. Foydalanuvchi, MongoDB, kod

```bash
sudo useradd -r -m -s /usr/sbin/nologin portfolio   # -m: Puppeteer Chrome'ni ~/.cache ga yuklaydi
sudo mkdir -p /opt/portfolio /var/www/portfolio/site /var/www/portfolio/admin
```

MongoDB foydalanuvchisi. Avval `sudo cat /root/.surxon-mongo-admin` bilan administrator login va parolini ko'ring, keyin:

```bash
mongosh -u <admin-login> -p --authenticationDatabase admin
```

```js
use portfolio
db.createUser({ user: "portfolio_app", pwd: passwordPrompt(), roles: [{ role: "readWrite", db: "portfolio" }] })
```

Kodni yuklash (kompyuterda, `E:\portfolio` da, Git Bash):

```bash
git archive --format=tar.gz -o portfolio.tgz HEAD
scp -i ~/.ssh/surxon_deploy portfolio.tgz ubuntu@95.182.117.244:~/
```

Serverda:

```bash
sudo tar -xzf ~/portfolio.tgz -C /opt/portfolio
cd /opt/portfolio/backend && sudo cp .env.example .env && sudo nano .env
```

`backend/.env` (prod):
- `NODE_ENV=production`, `HOST=127.0.0.1`, `PORT=5050`
- `MONGO_URI=mongodb://portfolio_app:<parol>@127.0.0.1:27017/portfolio?authSource=portfolio`. Parolda `@ : / ?` bo'lsa, ular URL-kodlanadi.
- `JWT_SECRET=`: yangi tasodifiy qiymat, `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `SITE_ORIGIN=https://s1roj.uz`. Iframe tekshiruvi shu manzil bo'yicha qilinadi.
- `CHROME_NO_SANDBOX=false`. Backend root emas, `portfolio` foydalanuvchisi ostida ishlaydi.
- `ALLOW_PRIVATE_URLS=false`, `CORS_ORIGINS=` bo'sh.

Bog'liqliklar va build:

```bash
sudo chown -R portfolio:portfolio /opt/portfolio
sudo chmod 600 /opt/portfolio/backend/.env
sudo -u portfolio bash -c 'cd /opt/portfolio/backend && npm ci --omit=dev && npx puppeteer browsers install chrome'
for d in site admin; do
  sudo -u portfolio bash -c "cd /opt/portfolio/$d && npm ci && npm run build"
  sudo rsync -a --delete /opt/portfolio/$d/dist/ /var/www/portfolio/$d/
done
```

Admin yaratish (parolni o'zingiz yozasiz): `sudo -u portfolio bash -c 'cd /opt/portfolio/backend && npm run admin'`

**Ubuntu 24.04 va Chrome.** Bu versiyada AppArmor oddiy foydalanuvchiga user namespace ochishni taqiqlaydi. Shuning uchun Chrome `No usable sandbox` xatosi bilan ishga tushmasligi mumkin. Bunda `CHROME_NO_SANDBOX=true` qilinmaydi. Buning o'rniga Chrome uchun AppArmor profili qo'shiladi, `/etc/apparmor.d/portfolio-chrome`:

```
abi <abi/4.0>,
include <tunables/global>

profile portfolio-chrome /home/portfolio/.cache/puppeteer/chrome/*/chrome-linux64/chrome flags=(unconfined) {
  userns,
}
```

```bash
sudo apparmor_parser -r /etc/apparmor.d/portfolio-chrome
```

### 3.3. systemd

`/etc/systemd/system/portfolio.service`:

```ini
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
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now portfolio
curl -fsS http://127.0.0.1:5050/api/health
```

### 3.4. nginx

`/etc/nginx/sites-available/portfolio`:

```nginx
server {
  listen 80;
  listen [::]:80;
  server_name s1roj.uz;
  root /var/www/portfolio/site;
  client_max_body_size 6m;

  # ko'p kishilik xona (WebSocket). Host shart: server Origin bilan Host'ni solishtiradi
  location /ws       { proxy_pass http://127.0.0.1:5050; proxy_http_version 1.1; proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade"; proxy_set_header Host $host; proxy_read_timeout 120s; }
  location /api/     { proxy_pass http://127.0.0.1:5050; proxy_set_header Host $host; proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for; proxy_set_header X-Forwarded-Proto $scheme; }
  location /uploads/ { proxy_pass http://127.0.0.1:5050; }

  location /admin/ {
    alias /var/www/portfolio/admin/;
    try_files $uri $uri/ /admin/index.html;
    add_header X-Frame-Options DENY;
  }

  location /models/ { expires 30d; }
  location /assets/ { expires 1y; add_header Cache-Control "public, immutable"; }
  location / { try_files $uri /index.html; }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/portfolio /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d s1roj.uz --redirect
```

### 3.5. Yangilash

Kompyuterda: `git pull`, keyin `git archive` va `scp` (3.2 dagidek). Serverda:

```bash
sudo rsync -a --exclude='.env' --exclude='uploads/' --exclude='node_modules/' --exclude='dist/' <ochilgan-arxiv>/ /opt/portfolio/
```

Keyin 3.2 dagi `chown`, `npm ci`, build, `rsync` qadamlari va `sudo systemctl restart portfolio`. Bular ko'p takrorlansa, Surxon Migrant'dagi `deploy/update.sh` namunasida `deploy/update.sh` yoziladi: zaxira, rsync, build, restart va tekshiruv.

### 3.6. Tekshiruv ro'yxati

- [ ] `https://s1roj.uz/api/health` → `{"ok":true}`
- [ ] Admin'ga kirish, bo'sh joyga sayt qo'shish: 10–30 soniyada rasm chiqadi (Chrome ishlayapti)
- [ ] 3D xonada plakat ko'rinadi, kirganda sayt ochiladi
- [ ] Ikki xil brauzerda (yoki telefon + kompyuter) kirilsa, ikkala odam bir-birini ko'radi, ismlari boshi tepasida, brend yonida "2 kishi"
- [ ] Ilova/bot loyihasida rasmlar varaqlanadi (telefonda surib, kompyuterda strelka bilan)
- [ ] `https://surxon-migrant.uz` va `/admin/` hali ham ishlayapti (qo'shni loyiha buzilmagan)
- [ ] Zaxira: `mongodump --uri="<MONGO_URI>" --archive=... --gzip` va `/opt/portfolio/backend/uploads/` papkasi
