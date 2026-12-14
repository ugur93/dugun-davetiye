// Pop-up layers for each story picture: written by tools/popups.py
// x, y, w, h: where the cut-out sits on the picture (percent); up: how far it stands up (degrees).
export const POPUPS = {
  "resimler/1-bataklik.jpg": {
    "plate": "resimler/pop/1-bataklik-plate.jpg",
    "ratio": 1.7424,
    "layers": [
      {
        "src": "resimler/pop/1-bataklik-ugur.webp",
        "x": 38.62,
        "y": 7.63,
        "w": 23.44,
        "h": 89.66,
        "up": 40,
        "delay": 0.15
      }
    ]
  },
  "resimler/2-bahce.jpg": {
    "plate": "resimler/pop/2-bahce-plate.jpg",
    "ratio": 1.0977,
    "layers": [
      {
        "src": "resimler/pop/2-bahce-fatma.webp",
        "x": 27.19,
        "y": 12.62,
        "w": 42.27,
        "h": 83.45,
        "up": 40,
        "delay": 0.15
      }
    ]
  },
  "resimler/3-tanisma.jpg": {
    "plate": "resimler/pop/3-tanisma-plate.jpg",
    "ratio": 1.5515,
    "layers": [
      {
        "src": "resimler/pop/3-tanisma-agac-sol.webp",
        "x": 2.73,
        "y": 15.37,
        "w": 18.64,
        "h": 41.04,
        "up": 30,
        "delay": 0
      },
      {
        "src": "resimler/pop/3-tanisma-agac-sag.webp",
        "x": 75.45,
        "y": 15.09,
        "w": 19.09,
        "h": 41.33,
        "up": 30,
        "delay": 0.08
      },
      {
        "src": "resimler/pop/3-tanisma-cift.webp",
        "x": 32.45,
        "y": 17.07,
        "w": 44.91,
        "h": 78.28,
        "up": 40,
        "delay": 0.25
      }
    ]
  },
  "resimler/4-deniz.jpg": {
    "plate": "resimler/pop/4-deniz-plate.jpg",
    "ratio": 1.5625,
    "layers": [
      {
        "src": "resimler/pop/4-deniz-cift.webp",
        "x": 31.36,
        "y": 8.1,
        "w": 41.91,
        "h": 90.2,
        "up": 40,
        "delay": 0.15
      }
    ]
  },
  "resimler/5-kral-kralice.jpg": {
    "plate": "resimler/pop/5-kral-kralice-plate.jpg",
    "ratio": 1.1715,
    "layers": [
      {
        "src": "resimler/pop/5-kral-kralice-cift.webp",
        "x": 4.28,
        "y": 0.92,
        "w": 72.75,
        "h": 96.04,
        "up": 40,
        "delay": 0.15
      }
    ]
  }
};
