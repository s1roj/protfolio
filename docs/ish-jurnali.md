# Ish jurnali

## 2026-12-02 — Klavishlar paneli torroq va xiraroq
- **Qilindi:** kompyuterdagi chap pastki `#keys` paneli: shrift 12.5px, kbd 21px, oraliqlar kichikroq (eni ~312 -> 258px, bo'yi ~215 -> 171px); fon `rgba(251,246,238,.5)` va `opacity:.85`. Chat paneli unga moslab pastroq (bottom 250 -> 205px).
- **Tekshiruv:** site build; brauzerda 1366x768 (panel va ustidagi chat).

## 2026-12-02 — Emotsiyalar va chat
- **Qilindi:** 6 ta emotsiya (Salom, Xursand, Zo'r, Kulish, Xafa, Jahl): kompyuterda `R` aylanani ochadi, `1`–`6` darhol bajaradi; telefonda o'ngdagi tugma. Animatsiyalar Rocketbox (MIT): `wave_01`, `cheer_01`, `claphands_01`, `gestic_laugh_loud`, `gestic_talk_sad_01`, `gestic_talk_angry_01` (m va f alohida) -> `site/public/models/emotes-{m,f}.json` (~850 KB, gzip ~140 KB). Har klipdan eng harakatli 4 soniya olingan, 15 kadr/s, faqat suyak burilishlari. Yurib ketilsa emotsiya so'nadi.
- Chat: chap tomonda, joystik / klavishlar paneli ustida; `T` ochadi, `Enter` yuboradi, `Esc` yopadi; telefonda o'ngdagi tugma, yozish maydoni ekran tepasida (klaviatura yopmasin). Gap gapirganning boshi ustida pufak bo'lib 4-9 soniya turadi (o'zinikida emas). Xabar 150 belgigacha, 10 soniyada 5 ta, saqlanmaydi.
- Server (`services/room.js`): `emote` (0..EMOTES-1, 0.5 s oraliq) boshqalarga, `chat` (`cleanText`) hammaga, shu jumladan yuboruvchiga.
- **Eslatma:** sahifada `.open` klassi band (sayt ko'rish tugmasi uslubi) — chat ochiq holati `typing` deb nomlangan.
- **Konvertatsiya skripti** scratchpad'da edi (`emotes.js`); qayta kerak bo'lsa: FBX'ni GitHub'dan olib FBXLoader bilan o'qish, treklarni modeldagi suyaklarga filtrlash, oyna tanlash, `AnimationClip.toJSON`.
- **Tekshiruv:** unit 16/16, integratsiya 8/8; brauzerda 3 kishi (2 kompyuter + telefon landshaft): aylana, raqamlar, chat, pufak, spam cheklovi, telefon tugmalari; har emotsiya old tomondan (o'g'il va qiz).
- **Keyingi qadam:** commit, serverga yuklash, `update.sh`.

## 2026-12-02 — O'z ismi ekranning o'ng tepasida
- **Qilindi:** foydalanuvchi so'rovi bilan o'z ismi endi o'z boshining tepasida chiqmaydi; ekranning o'ng tepasida, "?" tugmasi yonida (`#me`, faqat yurish holatida). Boshqalar ismni avvalgidek bosh tepasida ko'radi.
- **Tabdagi logo:** `<head>` da allaqachon bor (`favicon.svg`, `favicon.ico`); serverda hali ko'rinmaydi, chunki `update.sh` ishga tushirilmagan.
- **Tekshiruv:** 3 kishi (2 desktop + telefon): o'z ismi o'ng tepada, boshida yorliq yo'q, boshqalarniki bor.

## 2026-12-02 — Logo va favicon
- **Qilindi:** 3 variantdan foydalanuvchi "A: xona"ni tanladi: to'q (#2f2720) yumaloq kvadrat, perspektivadagi xona, orqa devorda amber (#e2a955) ekran. Fayllar: `design/logo/` (`logo.svg`, `logo-512.png`, `logo-toliq.png` — Unbounded yozuv bilan), `site/public/` va `admin/public/` da `favicon.svg` + `favicon.ico` (ichida 32 px PNG), `site/public/apple-touch-icon.png` (180 px, burchaksiz — iOS o'zi yumaloqlaydi). Logo saytdagi "Portfolio" yozuvi oldida, admin sarlavhasida va kirish sahifasida.
- **Eslatma:** admin Vue shablonida public fayl base'siz yoziladi (`/favicon.svg`), `/admin/` ni Vite o'zi qo'shadi; `/admin/favicon.svg` deb yozilsa build buziladi.
- **Tekshiruv:** site va admin build; brauzerda sayt brendi, admin kirish (desktop va 360 px), hamma icon fayllari 200/304.
- **Keyingi qadam:** commit, arxivni qayta yasab serverga yuborish, `update.sh`.

## 2026-12-02 — Ilova/bot galereyasi, ko'p kishilik xona, 8 ta personaj
- **Galereya:** `Project.kind` (`site` | `gallery`) va `images` (8 tagacha). Galereyada `url` ixtiyoriy (bot, Play Market), `screenshot` doim `images[0]`, Chrome ishlatilmaydi. API: `POST /api/admin/projects` (`kind: 'gallery', name`), `POST /:id/images` (bitta rasm qo'shadi), `PATCH` (`images`: faqat mavjud rasmlarning yangi tartibi; olib tashlangani diskdan o'chadi). Admin: bo'sh joyda "Sayt / Ilova yoki bot" tanlovi, rasmlarni tartiblash va o'chirish. Plakatda tik skrinshotlardan 3 tasi yonma-yon; ko'rishda Instagram kabi varaqlash (telefonda surish, kompyuterda strelka va klaviatura), nuqtalar, "2 / 4", "Havolani ochish".
- **Ko'p kishilik xona:** `backend/services/room.js` (`ws`, `/ws`, bitta umumiy xona, holat xotirada). Ism 2-20 belgi, qiyofa `{g: 'm'|'f', v: 0..3}` serverda tekshiriladi, joylashuv 10 Hz paket, 40 xabar/s chegarasi, ping 25 s, 40 kishi chegarasi, boshqa domendan ulanish (Origin != Host) rad etiladi. Klient: `site/src/people.js` (model, animatsiya, ism yorlig'i, ulanish, boshqalarni silliq siljitish). Kirish oynasida: O'g'il/Qiz tugmasi ism oldida, ism maydoni, "boshqa qiyofa" tugmasi; har kirishda tasodifiy qiyofa; personaj kartaning o'ng tomonida yuzi bilan ko'rinadi. Brend yonida "N kishi". Ism va jins localStorage'da.
- **Personajlar:** Rocketbox (MIT) dan 8 ta: m1 Male_Adult_08 (eski odam.glb), m2 _06, m3 _20, m4 _17; f1 Female_Adult_01, f2 _17, f3 _07, f4 _15. Animatsiyalar `{m,f}_idle_neutral_01`, `{m,f}_walk/run_neutral_01`. Puppeteer + FBXLoader + GLTFExporter bilan o'tkazildi: tekstura 512 px JPEG (opacity PNG), faqat quaternion treklar + Bip01 joyi (x/z nolga), `mergeVertices` (uchlar ~5 barobar kam). Har model 1,4-2,1 MB (eskisi 4,2 MB). `odam.glb` saytdan olib tashlandi.
- **Qarorlar:** tabiiy qadam tezligi o'g'il 1,01/2,88, qiz 1,21/2,77 m/s (`CLIP_SPEED`). TGALoader ma'lumotni yuqoridan pastga beradi: canvas'ga ag'darmasdan chiziladi (ag'darilsa kiyim oyoqqa tushadi). SkeletonUtils klonida Box3 nolga yaqin, bo'y asl sahnadan o'lchanadi. Ism yorlig'i bo'y + 0,24 m.
- **Deploy:** nginx'ga `location /ws` kerak (Upgrade va `Host $host` shart). `install.sh` shablonida bor; `update.sh` eski serverda blokni o'zi qo'shadi (zaxira + `nginx -t`, xato bo'lsa qaytaradi). `docs/deploy.md` 3.4 va 3.6 yangilandi.
- **Tekshiruv:** backend unit 14/14 (xona: 2 kishi ko'rishi, harakat, chiqish, ism/qiyofa tekshiruvi, model fayllari soni), integratsion 8/8 (galereya). Headless Chrome: 3 kishi (2 desktop + 1 telefon 844x390) bir-birini ko'rdi, "3 kishi", biri chiqqach "2 kishi"; galereya desktop'da strelka bilan, telefonda surib varaqlandi; admin 1366 va 360 px (API soxta javob bilan). Sinov alohida `portfolio_demo` bazasida, keyin o'chirildi. Haqiqiy telefonda va serverda hali sinalmagan. Chrome kengaytmasi ulanmagan edi.
- **Eslatma:** admin sarlavhasi 360 px da "Saytni ochish" ikki qatorga tushadi (avvaldan bor).
- **Keyingi qadam:** foydalanuvchi ko'rib chiqadi; deploy (`update.sh`), so'ng ikki qurilmadan ko'p kishilik xonani sinash.

## 2026-12-01 — Serverga o'rnatildi
- **Qilindi:** `install.sh` serverda oxirigacha o'tdi. Chrome 158 ishladi (AppArmor profili bilan), `portfolio` servisi `{"ok":true}`, nginx `s1roj.uz www.s1roj.uz`, admin yaratildi, `surxon-migrant.uz` 200. `Host: s1roj.uz` bilan IP orqali tekshirildi: `/`, `/admin/`, `/api/health`, `/api/projects`, `/models/odam.glb` hammasi 200.
- **Tuzatildi (skriptda):** MongoDB administratori `/root/.surxon-mongo-admin` dan (`login:parol`) o'qiladi, qo'lda yozilganda parol xato ketgandi. `unzip` qo'shildi (puppeteer Chrome arxivini ochishga kerak; yangi npm puppeteer postinstall'ini `allowScripts` bilan bloklaydi, shuning uchun Chrome `npx puppeteer browsers install` bilan yuklanadi). Chala yuklangan Chrome papkasi o'chiriladi.
- **SSL:** DNS hali o'tmagan (reyestrda NS eski). `/etc/cron.d/portfolio-ssl` har 15 daqiqada tekshiradi, DNS o'tgach certbot'ni o'zi ishga tushiradi.
- **Keyingi qadam:** NS `rdns*.ahost.uz` ga o'tgach `https://s1roj.uz` ni tekshirish (3.6 ro'yxati); admin'ga kirib saytlar qo'shish; MongoDB administrator parolini almashtirish (chatga tushib qolgan).

## 2026-12-01 — Deploy skriptlari
- **Qilindi:** `deploy/install.sh` (birinchi o'rnatish: Chrome kutubxonalari, `portfolio` foydalanuvchisi, MongoDB `portfolio_app` + `.env` avtomatik, build, AppArmor + Chrome sinovi, systemd, nginx, certbot, admin yaratish, tekshiruv) va `deploy/update.sh` (zaxira, rsync, build, restart). `.gitattributes`: `*.sh` doim LF. `docs/deploy.md` ga 3.0 bo'lim yozildi.
- **Qarorlar:** arxiv `git -c core.autocrlf=false archive ... HEAD backend admin site shared`. Kompyuterda `autocrlf=true`, `design/` serverga kerak emas. Claude sandbox'idan serverga SSH bloklangan, `sudo` parol so'raydi, shuning uchun skriptni foydalanuvchi o'zi `ssh -t` bilan ishga tushiradi.
- **Tekshiruv:** `bash -n` o'tdi, arxiv tarkibi va LF tekshirildi. Serverda hali ishga tushirilmagan.
- **Domen:** `s1roj.uz` (ahost). 2026-12-01 holatida `.uz` reyestridagi NS yozuvlari ahost'ga qaragan (`dns1/dns2.ahost.uz`, `ns1/ns2.ahost.cloud`), lekin ahost DNS'ida zona hali yo'q: "Query refused".
- **DNS:** ahost DNS-менеджер'ida `@` A `185.196.212.52` → `95.182.117.244` qilindi, `www` CNAME `s1roj.uz` ga qaraydi. `rdns1/rdns2.ahost.uz` yangi IP'ni qaytaryapti. Lekin `.uz` reyestridagi NS hali eski (`dns1/dns2.ahost.uz`, `ns1/ns2.ahost.cloud`). Panelda "DNS-менеджер" tanlangan, tugma faol emas, ya'ni o'zgarish navbatda. Surxon'da NS `rdns1-3.ahost.uz`.
- **Keyingi qadam:** reyestrda NS `rdns*.ahost.uz` ga o'tishini kutish (tekshiruv: `nslookup -type=NS s1roj.uz ns5.uz`). 24 soatda o'tmasa, ahost'ga tiket yozish. Keyin skriptni ishga tushirish va 3.6 dagi tekshiruv ro'yxatidan o'tish.

## 2026-12-01 — Umumiy server hujjati
- **Qilindi:** `docs/deploy.md` umumiy server hujjatiga aylantirildi. Unda Surxon Migrant VPS'i (`95.182.117.244`, Ubuntu 24.04, Node 24, MongoDB 8 avtorizatsiya bilan) bo'yicha kirish, band portlar va papkalar, yangi loyiha qo'shish qoidalari bor. Portfolio joylash bo'limi shu serverga moslandi: port 5050, `portfolio` foydalanuvchisi, kod `/opt/portfolio`, frontend `/var/www/portfolio`, MongoDB'da `portfolio_app` foydalanuvchisi, Chrome uchun AppArmor profili.
- **Keyingi qadam:** domen tanlash, DNS'ni serverga qaratish, keyin 3-bo'lim bo'yicha joylash.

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
