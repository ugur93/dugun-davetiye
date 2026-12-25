// Layered pop-up scenes, built from cut-out paintings in public/resimler/popup/
// (made by tools/layers.py). Drawn by components/Diorama.jsx.
//
// World units: the scene is about 1 wide, x from -0.5 (left) to 0.5 (right),
// the page is the floor (y = 0), z grows toward the reader.
// Each layer stands on a paper hinge at depth d, at angle a (degrees from the
// page, toward the reader): 90 stands up, 180 lies flat going away (the ground).
// Size it by w (world width) or h (world height); both stretches the picture.
// size: the picture's pixels, so the layout is known before it loads.
// flat: a panel the width of the scene, which casts no shadow.
// While the page is read: sway (plants in the breeze, how far the top moves),
// bob (a boat on the water, how high it rises), ripple ([from, to]: the rows of the
// picture that are water, 0 its top, 1 its bottom; they shimmer), slide (a band of
// sea waves: how far it rolls sideways, at speed; bands at different speeds roll
// against each other, like the sea in a toy theatre).
// Layers are listed back to front. Birds fly in once the layers stand.
// clouds: drift slowly just in front of the back panel (layer 1), at height y.

const P = "resimler/popup/";

export const DIORAMAS = {
  "resimler/1-bataklik.jpg": {
    layers: [
      { src: P + "1-zemin.webp", size: [1100, 348], ripple: [0.12, 0.62], w: 1.06, h: 0.62, d: 0.26, a: 177, ground: true },
      { src: P + "1-arka.webp", size: [1100, 425], ripple: [0.58, 0.9], w: 0.94, d: -0.3, flat: true },
      { src: P + "1-kulube.webp", size: [1100, 656], x: 0.22, w: 0.54, d: -0.16 },
      { src: P + "kurbaga.webp", size: [618, 426], x: -0.02, h: 0.1, d: -0.08, hop: 0.03 },
      { src: P + "1-ugur.webp", size: [373, 1100], x: -0.31, h: 0.49, d: 0.08 },
      { src: P + "1-on.webp", size: [1100, 333], sway: 0.008, w: 1.06, d: 0.27, a: 82, flat: true },
    ],
    clouds: [
      { src: P + "bulut-2.webp", size: [1000, 374], x: -0.27, y: 0.34, z: -0.29, w: 0.31, from: -1 },
      { src: P + "bulut-5.webp", size: [464, 183], x: 0.3, y: 0.38, z: -0.29, w: 0.18, from: 1 },
    ],
    birds: [
      { src: P + "kelebek-sari.webp", size: [424, 411], kind: "butterfly", x: 0.36, y: 0.22, z: 0.12, w: 0.09, from: 1 },
      { src: P + "1-kus-1.webp", size: [736, 836], x: -0.12, y: 0.38, z: -0.2, w: 0.15, from: -1 },
      { src: P + "1-kus-2.webp", size: [739, 832], x: 0.12, y: 0.42, z: -0.24, w: 0.13, from: 1 },
    ],
  },
  "resimler/2-bahce.jpg": {
    layers: [
      { src: P + "2-zemin.webp", size: [1100, 663], w: 1.06, h: 0.62, d: 0.26, a: 177, ground: true },
      { src: P + "2-arka.webp", size: [1100, 362], w: 0.94, d: -0.3, flat: true },
      { src: P + "2-begonvil-sol.webp", size: [742, 1100], sway: 0.007, x: -0.31, h: 0.61, d: -0.13 },
      { src: P + "2-begonvil-sag.webp", size: [819, 1100], sway: 0.007, x: 0.3, h: 0.61, d: -0.11 },
      { src: P + "2-fatma.webp", size: [467, 1100], x: 0.0, h: 0.49, d: 0.12 },
      { src: P + "2-on.webp", size: [1100, 283], sway: 0.01, w: 1.06, d: 0.27, a: 82, flat: true },
    ],
    clouds: [
      { src: P + "bulut-1.webp", size: [858, 320], x: -0.2, y: 0.31, z: -0.29, w: 0.29, from: -1 },
      { src: P + "bulut-5.webp", size: [464, 183], x: 0.24, y: 0.35, z: -0.29, w: 0.17, from: 1 },
    ],
    birds: [
      { src: P + "kelebek-kirmizi.webp", size: [501, 490], kind: "butterfly", x: -0.16, y: 0.26, z: 0.12, w: 0.095, from: -1 },
      { src: P + "kelebek-sari.webp", size: [424, 411], kind: "butterfly", x: 0.16, y: 0.2, z: 0.15, w: 0.085, from: 1 },
      { src: P + "2-kus-1.webp", size: [1074, 1100], x: 0.2, y: 0.5, z: -0.05, w: 0.16, from: 1 },
    ],
  },
  "resimler/3-tanisma.jpg": {
    layers: [
      { src: P + "cayir.webp", size: [890, 488], w: 1.06, h: 0.62, d: 0.26, a: 177, ground: true },
      { src: P + "3-arka.webp", size: [1044, 486], w: 0.94, d: -0.3, flat: true },
      { src: P + "3-agac.webp", size: [830, 1100], sway: 0.005, x: -0.34, h: 0.54, d: -0.13 },
      { src: P + "3-agac-sag.webp", size: [830, 1100], sway: 0.005, x: 0.34, h: 0.54, d: -0.12 },
      { src: P + "3-cift.webp", size: [649, 694], x: 0.0, h: 0.46, d: 0.11 },
      { src: P + "3-on.webp", size: [1100, 329], edge: 0.25, sway: 0.01, w: 1.06, d: 0.27, a: 82, flat: true },
    ],
    clouds: [
      { src: P + "bulut-4.webp", size: [902, 354], x: -0.22, y: 0.43, z: -0.29, w: 0.29, from: -1 },
      { src: P + "bulut-3.webp", size: [692, 284], x: 0.26, y: 0.46, z: -0.29, w: 0.21, from: 1 },
    ],
    birds: [
      { src: P + "kelebek-mavi.webp", size: [534, 516], kind: "butterfly", x: 0.3, y: 0.2, z: 0.1, w: 0.095, from: 1 },
      { src: P + "3-kus-1.webp", size: [471, 378], x: -0.16, y: 0.53, z: -0.02, w: 0.13, from: -1 },
      { src: P + "3-kus-2.webp", size: [475, 360], x: 0.16, y: 0.51, z: -0.02, w: 0.13, from: 1 },
    ],
  },
  "resimler/4-deniz.jpg": {
    layers: [
      { src: P + "4-zemin.webp", size: [1058, 335], ripple: [0.04, 0.4], w: 1.06, h: 0.62, d: 0.26, a: 177, ground: true },
      { src: P + "4-arka.webp", size: [1100, 398], ripple: [0.5, 0.93], w: 0.94, d: -0.3, flat: true },
      { src: P + "dalga-1.webp", size: [1100, 131], w: 1.0, h: 0.12, d: -0.28, flat: true, slide: 0.016, speed: 0.55 },
      { src: P + "dalga-2.webp", size: [1100, 131], w: 1.0, h: 0.1, d: -0.24, flat: true, slide: 0.02, speed: 0.8 },
      { src: P + "4-gemi.webp", size: [698, 667], edge: 0.3, bob: 0.012, x: 0.34, h: 0.37, d: -0.2 },
      { src: P + "balik-1.webp", size: [407, 494], x: 0.2, h: 0.16, d: -0.2, flat: true, leap: 0.2, every: 5, delay: 0, dir: 1 },
      { src: P + "dalga-3.webp", size: [1100, 222], w: 1.0, h: 0.15, d: -0.17, flat: true, slide: 0.024, speed: 0.65 },
      { src: P + "4-kaya.webp", size: [697, 816], x: -0.34, h: 0.54, d: -0.1 },
      { src: P + "4-cift.webp", size: [713, 990], x: -0.02, h: 0.56, d: 0.12 },
      { src: P + "4-on.webp", size: [1100, 399], edge: 0.25, sway: 0.008, w: 1.06, d: 0.22, a: 82, flat: true },
    ],
    clouds: [
      { src: P + "bulut-3.webp", size: [692, 284], x: -0.22, y: 0.35, z: -0.29, w: 0.26, from: -1 },
      { src: P + "bulut-5.webp", size: [464, 183], x: 0.12, y: 0.40, z: -0.29, w: 0.16, from: 1 },
    ],
    birds: [
      { src: P + "4-kus-1.webp", size: [502, 405], x: 0.2, y: 0.54, z: -0.15, w: 0.13, from: -1 },
      { src: P + "4-kus-2.webp", size: [497, 379], x: 0.36, y: 0.48, z: -0.15, w: 0.13, from: 1 },
    ],
  },
  "resimler/5-kral-kralice.jpg": {
    layers: [
      { src: P + "cayir.webp", size: [890, 488], w: 1.06, h: 0.62, d: 0.26, a: 177, ground: true },
      { src: P + "5-arka.webp", size: [1100, 609], ripple: [0.48, 0.97], w: 0.94, d: -0.3, flat: true },
      { src: P + "dalga-1.webp", size: [1100, 131], w: 1.0, h: 0.15, d: -0.28, flat: true, slide: 0.016, speed: 0.55 },
      { src: P + "dalga-2.webp", size: [1100, 131], w: 1.0, h: 0.13, d: -0.25, flat: true, slide: 0.02, speed: 0.8 },
      { src: P + "dalga-3.webp", size: [1100, 222], w: 1.0, h: 0.19, d: -0.21, flat: true, slide: 0.024, speed: 0.65 },
      { src: P + "5-lale.webp", size: [264, 1052], sway: 0.01, x: -0.4, h: 0.61, d: -0.02 },
      { src: P + "5-lale-sag.webp", size: [264, 1052], sway: 0.01, x: 0.4, h: 0.61, d: -0.02 },
      { src: P + "5-kral.webp", size: [828, 1100], x: 0.0, h: 0.66, d: 0.13 },
    ],
    clouds: [
      { src: P + "bulut-1.webp", size: [858, 320], x: -0.22, y: 0.53, z: -0.29, w: 0.29, from: -1 },
      { src: P + "bulut-4.webp", size: [902, 354], x: 0.24, y: 0.56, z: -0.29, w: 0.23, from: 1 },
    ],
    birds: [
      { src: P + "kelebek-kirmizi.webp", size: [501, 490], kind: "butterfly", x: -0.3, y: 0.3, z: 0.12, w: 0.09, from: -1 },
      { src: P + "5-kus-1.webp", size: [825, 1028], x: -0.27, y: 0.54, z: -0.1, w: 0.15, from: -1 },
      { src: P + "5-kus-2.webp", size: [830, 1014], x: 0.27, y: 0.54, z: -0.1, w: 0.15, from: 1 },
    ],
  },
  // the invitation page: the garden above the bay at dusk, lanterns lighting up
  // (dusk: how much a layer is tinted by the evening; lights: strings of lanterns, from → to
  // in world units, hung after layer number `after`)
  davet: {
    layers: [
      { src: P + "2-zemin.webp", size: [1100, 663], w: 1.1, h: 0.5, d: 0.24, a: 177, ground: true, dusk: 0.4 },
      { src: P + "6-arka.webp", size: [1100, 425], w: 1.0, d: -0.26, flat: true, haze: 0 },
      { src: P + "3-agac.webp", size: [830, 1100], sway: 0.005, x: -0.44, h: 0.4, d: -0.12, dusk: 0.45, haze: 0 },
      { src: P + "3-agac-sag.webp", size: [830, 1100], sway: 0.005, x: 0.44, h: 0.4, d: -0.11, dusk: 0.45, haze: 0 },
      { src: P + "2-begonvil-sol.webp", size: [742, 1100], sway: 0.004, x: -0.135, h: 0.4, d: -0.04, dusk: 0.28 },
      { src: P + "2-begonvil-sag.webp", size: [819, 1100], sway: 0.004, x: 0.135, h: 0.4, d: -0.03, dusk: 0.28 },
      { src: P + "3-cift.webp", size: [649, 694], x: 0.0, h: 0.3, d: 0.05, dusk: 0.06 },
    ],
    lights: [
      { after: 5, from: [-0.5, 0.36, -0.06], to: [-0.17, 0.4, -0.02], n: 5, sag: 0.07 },
      { after: 5, from: [0.17, 0.4, -0.02], to: [0.5, 0.36, -0.06], n: 5, sag: 0.07 },
    ],
    fireflies: 9,
  },
};
