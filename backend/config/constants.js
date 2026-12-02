module.exports = {
  SLOT_COUNT: 16,
  // plakat 2,8 x 1,75 m (1,6:1) — skrinshot ham shu nisbatda olinadi
  SHOT_WIDTH: 1600,
  SHOT_HEIGHT: 1000,
  SHOT_QUALITY: 82,
  PAGE_TIMEOUT_MS: 30_000,
  SETTLE_MS: 1500,
  REFRESH_EVERY_DAYS: 7,
  REFRESH_CHECK_MS: 60 * 60 * 1000,
  DEFAULT_COLOR: '#7a6148',
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
  MAX_GALLERY_IMAGES: 8,
  TOKEN_TTL: '12h',
  // ko'p kishilik xona; HALF_W/HALF_D — shared/slots.js dagi W/2 va D/2
  ROOM: {
    MAX_PLAYERS: 40,
    LOOKS_PER_GENDER: 4,
    NAME_MIN: 2,
    NAME_MAX: 20,
    TICK_HZ: 10,
    MSG_PER_SEC: 40,
    PING_MS: 25_000,
    HALF_W: 13.5,
    HALF_D: 9,
    // EMOTES = site/src/people.js EMOTES = emotes-{m,f}.json dagi kliplar soni
    EMOTES: 6,
    CHAT_MAX: 150,
    CHAT_PER_10S: 5,
  },
};
