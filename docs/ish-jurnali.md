# Ish jurnali

## 2026-11-30 — GitHub'ga yuklandi
- **Qilindi:** loyiha `github.com/s1roj/protfolio` (main) ga yuklandi. Eski Vite/React fayllari yangi commit bilan o'chirildi (force push qilinmadi, eski versiya tarixda `87248f3`). `README.md` (yangi kompyuterda ishga tushirish) va Rocketbox MIT litsenziyasi (`site/public/models/LICENSE-Rocketbox.txt`) qo'shildi.
- **Eslatma:** `.env`, `node_modules`, `dist`, `backend/uploads` repoda yo'q — yangi kompyuterda `.env` qaytadan yaratiladi, `npm run admin` qayta ishlatiladi.

## 2026-11-30 — To'liq zanjir brauzerda sinaldi, deploy qo'llanmasi
- **Tekshiruv:** uchala server lokal ishga tushirildi. Admin: noto'g'ri parol xatosi, xona sxemasi, bo'sh joyga `example.com` va `github.com` qo'shildi — skrinshot, nom, tavsif, rang avtomatik olindi; GitHub "yangi oynada" (X-Frame-Options) deb to'g'ri aniqlandi. 3D sayt: ikkala plakatda haqiqiy rasm, example.com xona ichida iframe'da jonli ochildi, GitHub uchun karta + "Saytni yangi oynada ochish". Konsolda xato yo'q.
- **Tuzatildi:** skrinshot har doim yorug' rejimda olinadi (`prefers-color-scheme: light`); admin'da sana `30.11.2026 15:02` ko'rinishida.
- **Qo'shildi:** `docs/deploy.md` (nginx, systemd, Chrome kutubxonalari, tekshiruv ro'yxati).
- **Tozalandi:** sinov loyihalari, rasmlari va vaqtinchalik `sinov` admini o'chirildi; baza bo'sh.
- **Keyingi qadam:** foydalanuvchi `npm run admin` bilan o'z adminini yaratadi va haqiqiy saytlarini qo'shadi; telefonda sinash; VPS'ga joylash.

## 2026-11-30 — Haqiqiy sayt: backend, admin, 3D sayt (1-bosqich)
- **Qilindi:** `backend/` (Project/Admin modellari, JWT kirish, `/api/projects` ommaviy, `/api/admin/projects` CRUD, joy almashtirish, rasm yuklash), avtomatika: URL kiritilsa Puppeteer skrinshot (1600x1000), nom/tavsif/rang saytdan, iframe ruxsati (X-Frame-Options, CSP frame-ancestors) tekshiruvi, haftalik yangilash. `admin/` (xona sxemasi, 16 joy, ombor, tahrirlash). `site/` (prototip ko'chirildi, loyihalar API'dan, iframe yoki "yangi oynada" kartasi, model `public/models/odam.glb`).
- **Qarorlar:** VPS, ELMS uslubi stek. Band joyga yangi sayt qo'shilsa eskisi omborga o'tadi; joy tanlansa ikki loyiha o'rin almashadi. Qo'lda rasm yuklansa auto_refresh o'chadi.
- **Tekshiruv:** backend unit 9/9, integratsion 7/7 (lokal Mongo), site va admin build o'tdi. Brauzerda hali sinalmagan, Puppeteer haqiqiy saytda sinalmagan.
- **Keyingi qadam:** uchala serverni ishga tushirib brauzerda sinash; `npm run admin` bilan admin yaratish (foydalanuvchi o'zi parol qo'yadi); deploy hujjati (nginx: `/` site, `/admin/` admin, `/api` va `/uploads` backend).

## 2026-11-30 — Gorizontal telefonda boshlang'ich oyna
- **Qilindi:** balandligi 500 px dan past gorizontal ekranda intro kartasi ikki ustunli bo'ladi (chapda sarlavha va tugma, o'ngda boshqaruv ro'yxati) — avval 390 px balandlikda "Xonaga kirish" tugmasi kesilib qolardi.
- **Sinov sahifasi:** `design/_sinov.html` + `_mobil.html` (vaqtinchalik, sichqoncha barmoq kabi ishlaydi, to'liq ekran o'chirilgan). Sinov tugagach o'chiriladi.

## 2026-11-30 — Prototip 6: telefon o'yin rejimi
- **Qilindi:** telefonda "Xonaga kirish" bosilganda to'liq ekran + `screen.orientation.lock('landscape')`. Qo'llamaydigan brauzerda (iPhone Safari) vertikal holatda "Telefonni yotqizing" ekrani chiqadi, yotqizilganda o'zi yo'qoladi. Joystik: oldinga, doiradan tashqariga cho'zilsa yugurish (tugmacha sariq bo'ladi, "Yugurish" yozuvi chiqadi). "Kirish" (64 px) va TPP (44 px) tugmalari kichraytirildi, hamma tugmalar yarim shaffof. "Kirish" doim ko'rinadi, yaqinda rasm bo'lmasa xira.
- **Tekshiruv:** sensor rejimi majburlangan nusxa 844x390 va 390x700 oynalarda: joystik, yugurish, surib qarash, Kirish/qaytish, vertikal → gorizontal o'tish ishladi; konsolda xato yo'q. Haqiqiy telefonda hali sinalmagan.
- **Keyingi qadam:** haqiqiy telefonda sinash; skrinshotlar va loyihalar ro'yxati.

## 2026-11-30 — Prototip 5: past shift, o'rtada qalin blok, 16 ta joy
- **Qilindi:** xona 27x18 m (6:4), shift 4,4 m. O'rtadagi devor qalin blok: 13,5 x 3,4 x 3,7 m, tepasining perimetri bo'ylab LED. Joylar: blokning uzun tomonlariga 2 tadan, uchlariga 1 tadan; tashqi uzun devorlarga 3 tadan, qisqa devorlarga 2 tadan — jami 16. Loyihalar `SLOTS` tartibida (avval blok, keyin tashqi devorlar) joylanadi, yetmasa qolganlari bo'sh.
- **Tekshiruv:** 16 ta joy vaqtincha to'ldirilib, desktop'da ko'rildi; xato yo'q.
- **Keyingi qadam:** skrinshotlar va loyihalar ro'yxati.

## 2026-11-30 — Prototip 4: oddiy odam personaj, faqat pol kengaydi
- **Qilindi:** personaj — Microsoft Rocketbox `Male_Adult_08` (MIT litsenziya, github.com/microsoft/Microsoft-Rocketbox): ko'k ko'ylak, jinsi shim. Animatsiyalar shu to'plamdan: `m_idle_neutral_01`, `m_walk_neutral_01`, `m_run_neutral_01`. FBX + TGA brauzerda (FBXLoader, GLTFExporter) `design/models/odam.glb` ga o'tkazildi: teksturalar 1024 px, ildiz harakati (Bip01 x/z) nolga tushirilgan. Artifact uchun `odam-glb.js` (base64). Soldier o'chirildi.
- **Xona:** foydalanuvchi xona balandligi va plakatlar oldingi holatda qolishini, faqat pol kengayishini so'radi. Hozir: 24x16 m (6:4), balandlik 5 m, o'rta devor 12 x 3,8 x 1,1 m, plakatlar 2,8x1,75 m.
- **Qarorlar:** yurish 1,3 m/s, yugurish 3,4 m/s; animatsiya tezligi tabiiy tezlikka (1,01 va 2,88 m/s) bo'linadi — oyoq sirpanmaydi. Eksportda TGA DataTexture'ni avval canvas'ga o'tkazish shart, aks holda tekstura teskari yoziladi.
- **Keyingi qadam:** foydalanuvchi tasdig'i; skrinshotlar va loyihalar ro'yxati.

## 2026-11-30 — Prototip 3: katta xona, tiniq plakatlar, rasm qo'yish
- **Qilindi:** xona 30x20 m (6:4), balandligi 6,5 m. O'rta devor 15 x 5 x 1,5 m. Plakatlar 3,6x2,25 m, teksturasi 2048 px. Plakat uchun 14 ta joy bor, loyiha qo'shilsa navbatdagi joyga tushadi. `PROJECTS[].img` maydoni: skrinshot berilsa (`design/images/`), plakatga "cover" usulida qo'yiladi (sinov rasmi bilan tekshirildi).
- **Personaj:** foydalanuvchi o'yin personajlarini (Soldier, Michelle, Ready Player Me) rad etdi, oddiy realistik odam kerak. Michelle va RPM modellari hamda retarget skripti o'chirildi. Reja: foydalanuvchi Mixamo'dan oddiy odam (masalan Remy) va uning Idle/Walking/Running ("In Place") animatsiyalarini FBX qilib beradi. Ungacha Soldier vaqtincha turadi.
- **Keyingi qadam:** Mixamo fayllari kelgach, FBX'ni GLB'ga o'tkazib sahnaga qo'yish; foydalanuvchi skrinshotlari.

## 2026-11-30 — Prototip 2: yorug' ranglar, haqiqiy personaj, katta xona
- **Qilindi:** ranglar yumshoq va yorug' qilindi: malla suvoq devor (#D9C6A5), och eman pol, och shift, sariq LED chiroqlar, plakatlar orqasidan sariq nur (#FFC46B). Xona 18x12 m (6:4), balandligi 5 m. O'rta devor 9 m uzun, 3,8 m baland, 0,8 m qalin. Plakatlar 2,8x1,75 m. Soyalar qo'shildi (PCF soft). Personaj: Three.js omboridagi `Soldier.glb` (Idle/Walk/Run, tezlikka qarab silliq aralashadi) — `design/models/`. Nom "Portfolio".
- **Tekshiruv:** desktop'da yurish, yugurish, saytga kirish ishladi, konsolda xato yo'q.
- **Qarorlar:** Soldier modeli foydalanuvchi ruxsati bilan yuklandi (prototip uchun). Prodda o'z personajimiz (masalan Mixamo'dan o'z akkaunt bilan) olinadi; litsenziya tekshiriladi.
- **Keyingi qadam:** foydalanuvchi ko'rib chiqadi; loyihalar ro'yxati va URL'lar.

## 2026-11-30 — 3D portfolio xona: dizayn prototipi
- **Qilindi:** `design/portfolio-xona.html` — Three.js (0.170.0) prototipi. Xona 12x8 m (6:4), o'rtada 6 m erkin devor (atrofidan aylanib o'tsa bo'ladi). 8 ta plakat: devordan 11 sm bo'rtib chiqqan, ramkasiz, orqasidan neon nur. Desktop: WASD + sichqoncha, Shift yugurish, V kamera TPP/FPP, E saytni ochish, Esc qaytish. Telefon: chapda suzuvchi joystik, o'ngda surib qarash, Ochish va TPP/FPP tugmalari. Saytga kirganda kamera plakatga yaqinlashadi, sayt markazda ochiladi, to'rt tomonda devor ko'rinib turadi; vertikal telefonda keng burchak bilan moslashadi.
- **Tekshiruv:** brauzerda desktop (1920), 360x740 (vertikal) va 780x360 (gorizontal) — yurish, kirish, Esc bilan qaytish ishladi, konsolda xato yo'q. Haqiqiy telefonda (joystik, aylantirish) hali tekshirilmagan.
- **Qarorlar:** ui-ux-pro-max bazasi Brutalism + och kulrang bergandi, brifga to'g'ri kelmagani uchun tashlandi. Rang: neft-ko'k mikrosement devor (#1F5864), to'q sahna (#061012), har loyihaning o'z neon rangi. Shrift: Unbounded + Manrope. Prototipda sayt o'rniga namuna HTML ko'rsatiladi (artifact iframe'ga ruxsat bermaydi).
- **Ochiq savollar:** loyihalar ro'yxati, haqiqiy URL'lar va tavsiflar (hozirgi tavsiflar taxmin); saytlar iframe'ga ruxsat beradimi (X-Frame-Options / CSP); yakuniy stek.
- **Keyingi qadam:** foydalanuvchi dizaynni tasdiqlaydi, keyin loyiha tuzilmasi (CLAUDE.md, stek) kelishiladi.
