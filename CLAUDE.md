# Portfolio — 3D xona-portfolio va admin panel

Muloqot tili: o'zbek (lotin). Umumiy qoidalar — `ish-uslubi` skilli.

## Ish tartibi
1. Avval `docs/ish-jurnali.md` — oxirgi holat.
2. Har ish yakunida jurnal yozuvi.

## Tuzilma
| Papka | Nima | Ishga tushirish |
|---|---|---|
| `backend/` | Express 5 + Mongoose 9, CommonJS; skrinshot uchun Puppeteer | `npm run dev` → 5050; admin: `npm run admin` |
| `admin/` | Vue 3 + Vite + Tailwind, `/admin/` | `npm run dev` → 5181 |
| `site/` | Vite + Three.js 3D xona | `npm run dev` → 5180 |
| `shared/slots.js` | xona o'lchami va 16 ta plakat joyi | site va admin import qiladi |
| `design/` | tasdiqlangan prototip (artifact) | — |

## Qoidalar
- Joylar soni `backend/config/constants.js` SLOT_COUNT = `shared/slots.js` SLOTS.length (test tekshiradi).
- Chrome bir vaqtda bitta (`services/jobQueue.js` navbati).
- Personajlar: `ROOM.LOOKS_PER_GENDER` (backend) = `LOOKS_PER_GENDER` (`site/src/people.js`) = `site/public/models/` dagi `m*.glb` va `f*.glb` soni (test tekshiradi).
- Emotsiyalar: `ROOM.EMOTES` (backend) = `EMOTES` (`site/src/people.js`) = `site/public/models/emotes-{m,f}.json` dagi kliplar soni va tartibi (test sonini tekshiradi).
