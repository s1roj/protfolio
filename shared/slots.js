// Xona o'lchamlari (metr) va plakat joylari. 3D sayt ham, admin paneldagi xona sxemasi ham shu fayldan o'qiydi.
// Joylar soni backend/config/constants.js dagi SLOT_COUNT bilan bir xil bo'lishi shart (test tekshiradi).
export const W = 27, D = 18, H = 4.4;
export const CW = 13.5, CH = 3.7, CT = 3.4;

// x, z — devordagi markaz nuqtasi, n — xonaga qaragan normal [nx, nz]
export const SLOTS = [
  { x: -CW / 4, z: CT / 2, n: [0, 1] }, { x: CW / 4, z: CT / 2, n: [0, 1] },
  { x: -CW / 4, z: -CT / 2, n: [0, -1] }, { x: CW / 4, z: -CT / 2, n: [0, -1] },
  { x: -CW / 2, z: 0, n: [-1, 0] }, { x: CW / 2, z: 0, n: [1, 0] },
  { x: 0, z: -D / 2, n: [0, 1] }, { x: 0, z: D / 2, n: [0, -1] },
  { x: -9, z: -D / 2, n: [0, 1] }, { x: 9, z: -D / 2, n: [0, 1] },
  { x: -9, z: D / 2, n: [0, -1] }, { x: 9, z: D / 2, n: [0, -1] },
  { x: -W / 2, z: -4.5, n: [1, 0] }, { x: -W / 2, z: 4.5, n: [1, 0] },
  { x: W / 2, z: -4.5, n: [-1, 0] }, { x: W / 2, z: 4.5, n: [-1, 0] }
];
