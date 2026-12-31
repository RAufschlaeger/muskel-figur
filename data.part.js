// SPDX-FileCopyrightText: 2026 Robert Aufschläger
// SPDX-License-Identifier: MIT
const HALF = "M50 34 L43 34 C43 42 43 45 38 47 C30 50 22 50 18 56 C13 62 13 72 12 82 C11 92 8 100 7 112 C5 124 5 134 5 144 C2 149 1 158 3 164 C5 169 10 169 12 163 C13 160 13 157 13.5 155 L16 158.5 C18.5 157.500 16.500 152 13.500 147 C15 138 18 126 20 114 C22 104 25 96 27 86 C28 98 31 110 32 120 C32 130 28 140 27 152 C25 172 28 192 32 212 C29 228 31 246 35 264 C36 274 34 280 31 288 C30 294 38 296 43 293 C45 284 44 274 44 264 C47 248 47 232 45 214 C47 196 49 176 50 158 Z";
const ARM = "M15.5 84 C20 82 24 77 26.5 72 C27.5 82 24 96 20 106 C17 110 12 110 11 106 C11 98 13 92 15.5 84 Z", FOREARM = "M10 111 C13 113 17 112 19 110 C18 122 15 134 12.5 144 L6.5 144 C6 132 7 120 10 111 Z M6 146.500 L12 146.500 C13.500 149 16 153.500 16.500 156.500 C15.500 157 14 154.500 12.500 152.500 C12.500 157 12 161 10.500 163.500 C9 166 6 166 4.800 163 C3 158 4 151 6 146.500 Z";
const SHAPES = {
  front: {
    schulterS: ["M24.8 52 C20 54 17.5 58 17 62 C15 69 15 75 16 80 C18 79.2 19.6 78 21 76.6 C19.2 68 20.6 58 24.8 52 Z"],
    schulterV: ["M35 51 C31.5 50.4 29 50.6 26.8 51.3 C22.4 58 21 67 22.8 74.6 C25 72 26.2 69 27 66 C29 60 32 56 35 51 Z"],
    brustO: ["M49 56 C44 53 38 53 35 55 C32.5 58.5 30.3 62.5 29 66.5 C35 68.5 43 68.5 49 67 Z"], brustU: ["M28.4 68.6 C28.1 70 28 71.5 28 73 C30 82 40 86 49 82 L49 69.2 C43 70.7 35 70.7 28.4 68.6 Z"],
    bizeps: [ARM], unterarm: [FOREARM],
    bauchO: ["M39 89 L49 87 L49 98 L39 99 Z", "M39 101.5 L49 100.5 L49 111 L39 112 Z"], bauchU: ["M39 114.5 L49 113.5 L49 124 L39 125 Z", "M39 127.5 L49 126.5 L49 150 C45 146 41 138 39 127.5 Z"],
    bauchS: ["M30 87 C33 89 35 90 36.5 90 L36.5 132 C33 128 34 120 33.5 114 C32 104 30 98 30 87 Z"],
    quads: ["M30 150 C34 156 38 170 39 186 C39 196 38 204 36 207 C30 194 26 170 30 150 Z", "M33 150 C35 151 36.6 151.8 38 152.8 C39.5 168 42.5 184 46.6 196 C46 201 45 204 44 208 C41 207 41 196 41 186 C41 172 37 160 33 150 Z"],
    adduktoren: ["M40 154 C43.5 156.5 46.5 159.5 48.6 163 C48.8 173 48.4 183 47.4 192 C43.8 181 41.4 168 40 154 Z"],
    schienbein: ["M35 217 C38 214 41 217 41.5 224 C42 236 41 248 39 257 C35.5 246 32.5 230 35 217 Z"],
  },
  back: {
    schulterH: ["M35 51 C27 50 19 54 17 62 C15 69 15 75 16 80 C21 78 25 72 27 66 C29 60 32 56 35 51 Z"], trizeps: [ARM], unterarm: [FOREARM],
    nacken: ["M49.3 38 L44.5 38 C44.5 45 41 49 36.5 51.5 C38.6 53 40.4 55 41.8 57 L49.3 57 Z"],
    rueckenO: ["M42.9 59 L49.3 59 L49.3 84 C47.8 73 45.5 64 42.9 59 Z", "M35 54.5 C40 60 44.5 72 48.6 88 C44 80 38 76 28.2 74 L28 72 C30 66 32 60 35 54.5 Z"],
    lat: ["M28.2 76.5 C38 78.5 44 83 49.3 93 L49.3 122 C42 118 34 108 31 98 C29.3 91 28.3 84 28.2 76.5 Z"],
    rueckenU: ["M34.5 113 C39 119 44 123.5 49.3 126 L49.3 138 C44 133 38 131 33 132 C34 126 34.5 120 34.5 113 Z"],
    gesaess: ["M49.3 142 C42 134 32 134 29 144 C27 154 29 161 34 163 C40 165 47 163 49.3 158 Z"],
    beuger: ["M29 163 C32 166 36 167 39 167.5 C40 184 39 200 36 210 C30 198 27 180 29 163 Z", "M41 167.5 C44 167.5 47 166 48.5 164 C48.5 182 47 198 44 210 C41 204 41 188 41 167.5 Z"],
    waden: ["M33 216 C36 213 38 216 38.5 222 C39 234 38 244 36 250 C31 240 30 226 33 216 Z", "M40.5 222 C41 216 43 213 45 216 C47 228 46 242 42.5 252 C40 244 40 232 40.5 222 Z"],
  },
};
const move = (path, s, dx, dy, flip) => path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => Math.round(((flip ? 100 - x : +x) * s + dx) * 100) / 100 + " " + Math.round((y * s + dy) * 100) / 100);
const NAMES = { schulterV: "Vordere Schulter", schulterS: "Seitliche Schulter", brustO: "Obere Brust", brustU: "Untere Brust", bizeps: "Bizeps", unterarm: "Unterarm und Hand", bauchO: "Oberer Bauch", bauchU: "Unterer Bauch", bauchS: "Seitlicher Bauch", quads: "Quadrizeps", adduktoren: "Adduktoren", schienbein: "Schienbein",
  nacken: "Nacken", schulterH: "Hintere Schulter", rueckenO: "Oberer Rücken", lat: "Latissimus", trizeps: "Trizeps", rueckenU: "Unterer Rücken", gesaess: "Gesäß", beuger: "Beinbeuger", waden: "Waden" };
const SHORT = { quads: "Quads", beuger: "Beuger", lat: "Lat", adduktoren: "Adduktor", schienbein: "Tibialis", bauchS: "Seitl. Bauch" }, ALL = Object.keys(NAMES);
const GROUPS = { Brust: ["brustO", "brustU"], Schulter: ["schulterV", "schulterS", "schulterH"], Rücken: ["nacken", "rueckenO", "lat", "rueckenU"], Arme: ["bizeps", "trizeps", "unterarm"], Bauch: ["bauchO", "bauchU", "bauchS"], Beine: ["quads", "adduktoren", "schienbein", "gesaess", "beuger", "waden"] };
const groupsOf = ids => Object.keys(GROUPS).filter(g => GROUPS[g].some(id => ids.includes(id)));
const arm = id => [[[id], 4, 68, 22, 21, true], [[id], 4, 89, 17.4, 21, true], [["unterarm"], 4, 110, 17.4, 57, true]], armWide = id => [[[id], 4, 68, 24, 42, true], [["unterarm"], 4, 110, 24, 57, true]];
const FRONT_LEGS = [[["quads"], 14, 148, 23, 64, true], [["adduktoren"], 37, 150, 26, 42], [["schienbein"], 20, 214, 60, 48]], BACK_LEGS = [[["gesaess"], 20, 132, 60, 31], [["beuger"], 20, 163, 60, 49], [["waden"], 20, 212, 60, 46]];
const VIEWS = {
  frontUpper: { y: 36, high: 134, ids: ["brustO", "brustU", "schulterV", "schulterS", "bizeps", "unterarm", "bauchO", "bauchU", "bauchS"],
    fine: [[["schulterS"], 4, 40, 17.4, 28, true], [["schulterV"], 21.4, 40, 17.4, 28, true], [["brustO"], 38.8, 50.6, 22.4, 17.4], [["brustU"], 26, 68, 48, 21], ...arm("bizeps"), [["bauchS"], 21.4, 89, 17.4, 60, true], [["bauchO"], 38.8, 89, 22.4, 24], [["bauchU"], 38.8, 113, 22.4, 38]],
    coarse: [[["schulterS", "schulterV"], 4, 40, 32, 28, true], [["brustO", "brustU"], 36, 48, 28, 39], ...armWide("bizeps"), [["bauchO", "bauchU", "bauchS"], 28, 87, 44, 64]],
    left: [["schulterS", 46, 17, 61], ["brustO", 69, 42, 61], ["bizeps", 92, 18, 92], ["unterarm", 115, 13, 124], ["bauchS", 139, 34, 112]], right: [["schulterV", 47, 28, 58], ["brustU", 75, 40, 77], ["bauchO", 104, 44, 96], ["bauchU", 134, 45, 130]] },
  frontLower: { y: 130, high: 168, ids: ["quads", "adduktoren", "schienbein"], fine: FRONT_LEGS, coarse: FRONT_LEGS, left: [["quads", 175, 32, 180], ["schienbein", 240, 38, 236]], right: [["adduktoren", 185, 45, 170]] },
  backUpper: { y: 36, high: 134, ids: ["nacken", "schulterH", "rueckenO", "lat", "rueckenU", "trizeps", "unterarm"],
    fine: [[["nacken"], 34, 36, 32, 17.4], [["schulterH"], 4, 40, 30, 28, true], [["rueckenO"], 34, 53.4, 32, 24.6], [["lat"], 26, 78, 48, 30], ...arm("trizeps"), [["rueckenU"], 26, 110, 48, 40]],
    coarse: [[["nacken", "rueckenO"], 34, 36, 32, 42], [["schulterH"], 4, 40, 30, 28, true], [["lat"], 28, 78, 44, 32], ...armWide("trizeps"), [["rueckenU"], 28, 110, 44, 40]],
    left: [["nacken", 46, 45, 46], ["lat", 92, 36, 94], ["rueckenU", 134, 43, 128]], right: [["schulterH", 47, 22, 61], ["rueckenO", 74, 42, 68], ["trizeps", 101, 18, 92], ["unterarm", 134, 13, 126]] },
  backLower: { y: 130, high: 168, ids: ["gesaess", "beuger", "waden"], fine: BACK_LEGS, coarse: BACK_LEGS, left: [["gesaess", 150, 38, 150], ["waden", 238, 36, 232]], right: [["beuger", 190, 34, 186]] },
};
