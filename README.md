# Portfolio — 3D xona

Saytlar ko'rgazmasi: foydalanuvchi 3D xonada personaj bilan yuradi, devordagi plakatlarga yaqinlashib
saytlarning ichiga kiradi. Kompyuterda klaviatura va sichqoncha (WASD, Shift, E, V), telefonda joystik.
Saytlar admin paneldan qo'shiladi: manzil kiritilsa, server saytni o'zi rasmga oladi, nomi, tavsifi
va rangini o'qiydi, iframe'da ochilishga ruxsat bormi — tekshiradi, rasmni har hafta yangilaydi.

| Papka | Nima | Port (dev) |
|---|---|---|
| `backend/` | Node + Express 5 + MongoDB, Puppeteer (skrinshot) | 5050 |
| `site/` | 3D xona: Vite + Three.js | 5180 |
| `admin/` | Admin panel: Vue 3 + Vite + Tailwind, `/admin/` | 5181 |
| `shared/` | xona o'lchami va 16 ta plakat joyi (site va admin uchun) | — |
| `design/` | tasdiqlangan prototip (bitta HTML fayl) | — |
| `docs/` | ish jurnali, VPS'ga joylash | — |

## Yangi kompyuterda ishga tushirish

Kerak: Node.js 22+, MongoDB (lokal, `127.0.0.1:27017`), Git.

```bash
git clone https://github.com/s1roj/protfolio.git portfolio
cd portfolio

cd backend
npm install                      # Puppeteer o'z Chrome'ini ham yuklab oladi (~170 MB)
cp .env.example .env             # JWT_SECRET ni to'ldiring:
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
npm run admin                    # admin login va parolini o'zingiz yozasiz
cd ../site && npm install
cd ../admin && npm install
```

Uchta terminalda:

```bash
cd backend && npm run dev
cd site && npm run dev
cd admin && npm run dev
```

- 3D xona: http://localhost:5180
- Admin: http://localhost:5181/admin/

Testlar: `cd backend && npm test` (unit), `npm run test:integration` (lokal MongoDB, `portfolio_test` bazasi).

## Hujjatlar

- `CLAUDE.md` — loyiha qoidalari (Claude Code uchun)
- `docs/ish-jurnali.md` — nima qilingan, qarorlar, keyingi qadam (eng yangisi tepada)
- `docs/deploy.md` — VPS'ga joylash: nginx, systemd, Chrome kutubxonalari

## Litsenziyalar

Personaj modeli — Microsoft Rocketbox (MIT), batafsil: `site/public/models/LICENSE-Rocketbox.txt`.
