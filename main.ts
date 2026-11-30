// news-image-20261129 — "THE WORLD TODAY: SUNDAY 29 NOVEMBER 2026"
// A Node 22 program, standard library only, no network. Draws a newspaper
// front page summing up the world news of Sunday 29 November 2026 and writes
// one deterministic 1024x1024 PNG to $MAKEFUN_OUTPUT_DIR/entry.png.
// Everything is drawn procedurally: a pixel buffer, shape primitives, a small
// 5x7 bitmap font defined below, and a hand-written PNG encoder (zlib).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- palette
type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 231];
const INK: RGB = [20, 20, 20];
const RED: RGB = [176, 42, 30];
const BLUE: RGB = [31, 78, 121];
const GOLD: RGB = [201, 162, 39];
const TEAL: RGB = [15, 107, 92];
const DARKBLUE: RGB = [16, 42, 67];
const SKY: RGB = [135, 190, 220];
const SEA: RGB = [28, 84, 120];
const SAND: RGB = [222, 196, 150];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [90, 90, 90];
const LIGHTGREY: RGB = [210, 205, 192];
const ORANGE: RGB = [232, 116, 28];
const GREEN: RGB = [46, 125, 60];

// ------------------------------------------------------- 5x7 bitmap font
// Each glyph: 7 rows, each row a 5-bit number (bit 4 = leftmost pixel).
// Defined from scratch for this entry: A-Z, 0-9 and common punctuation.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  " ": [0, 0, 0, 0, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ",": [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ":": [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ";": [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "-": [0, 0, 0, 0x0e, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  "!": [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  "?": [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  "(": [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ")": [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  "/": [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  "&": [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  "%": [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  "+": [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  "=": [0, 0, 0x1f, 0, 0x1f, 0, 0],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  "\u2014": [0, 0, 0, 0x1f, 0, 0, 0],
  "\u00b7": [0, 0, 0x04, 0x0e, 0x0e, 0x04, 0],
};

// ------------------------------------------------------------ pixel buffer
const buf = Buffer.alloc(W * H * 3);

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) px(xx, yy, c);
  }
}

function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let i = 0; i < t; i++) for (let x = x0; x <= x1; x++) px(x, y + i, c);
}

function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let i = 0; i < t; i++) for (let y = y0; y <= y1; y++) px(x + i, y, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    px(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
    }
  }
}

function ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let y = -r - t; y <= r + t; y++) {
    for (let x = -r - t; x <= r + t; x++) {
      const d = Math.sqrt(x * x + y * y);
      if (d >= r - t && d <= r) px(cx + x, cy + y, c);
    }
  }
}

function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.max(0, Math.min(x0, x1, x2));
  const maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  if (d === 0) return;
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) px(x, y, c);
    }
  }
}

// ------------------------------------------------------------------- text
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = FONT[up[ci]] ?? FONT[" "];
    const ox = x + ci * 6 * scale;
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          fillRect(ox + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

// ------------------------------------------------------------- PNG writer
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  // Filter 0 (none) per scanline: fully deterministic.
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    buf.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ------------------------------------------------- the day's stories
// 36 true stories of Sunday 29 November 2026, each verified against news
// reported that day (see research.md beside the repo). Headline <= 39 chars,
// label <= 39 chars so both lines fit a grid cell at scale 2.
interface Story {
  tag: string;
  color: RGB;
  head: string;
  label: string;
}
const POL: RGB = RED;
const CON: RGB = DARKBLUE;
const HEA: RGB = TEAL;
const SCI: RGB = BLUE;
const CLI: RGB = [110, 70, 130];
const ECO: RGB = [140, 90, 10];
const SPO: RGB = GREEN;
const CUL: RGB = [150, 60, 90];

const STORIES: Story[] = [
  { tag: "POLITICS", color: POL, head: "SPAIN SWINGS RIGHT IN SNAP VOTE", label: "PP WINS, SANCHEZ CONCEDES DEFEAT" },
  { tag: "POLITICS", color: POL, head: "VOX KINGMAKER AS RIGHT WINS 178", label: "PP AND VOX PASS 176-SEAT MARK" },
  { tag: "POLITICS", color: POL, head: "DUTERTE TRIAL OPENS AT THE ICC", label: "EX-PRESIDENT FACES DRUG-WAR CHARGES" },
  { tag: "POLITICS", color: POL, head: "TAIWAN RULING PARTY MAKES GAINS", label: "DPP DOUBLES SEATS; KMT KEEPS TAIPEI" },
  { tag: "POLITICS", color: POL, head: "BEIJING: REUNIFICATION UNSTOPPABLE", label: "CHINA ANSWERS TAIWAN VOTE ON SUNDAY" },
  { tag: "POLITICS", color: POL, head: "KIM JONG UN TO VISIT CHINA", label: "NORTH KOREA LEADER TO MEET XI" },
  { tag: "POLITICS", color: POL, head: "NEW ZEALAND PM IN COALITION TALKS", label: "LUXON SEEKS DEAL TO KEEP POWER" },
  { tag: "POLITICS", color: POL, head: "ISRAEL OKs GAZA FORCE PILOT PLAN", label: "CABINET BACKS STABILISATION FORCE" },
  { tag: "POLITICS", color: POL, head: "EIGHT STATES URGE PALESTINE VOTE", label: "ELECTIONS BY EARLY 2027 DEMANDED" },
  { tag: "CONFLICT", color: CON, head: "THIRD TANKER HIT BY MINE IN GULF", label: "HORMUZ ATTACKS JOLT OIL ROUTE" },
  { tag: "CONFLICT", color: CON, head: "GULF TENSIONS RISE ON TWO FRONTS", label: "HOUTHIS HIT JEDDAH; PAKISTAN TROOPS" },
  { tag: "CONFLICT", color: CON, head: "RUSSIA FIRES 162 DRONES AT KYIV", label: "UKRAINE SAYS LASER DOWNS ONE DRONE" },
  { tag: "CONFLICT", color: CON, head: "DRONE STRIKES KILL SIX IN UKRAINE", label: "MORE THAN 20 WOUNDED, KYIV SAYS" },
  { tag: "CONFLICT", color: CON, head: "US HITS SHIP BREAKING IRAN BLOCKADE", label: "NAVY STRIKE IN GULF OF OMAN" },
  { tag: "CONFLICT", color: CON, head: "SIX US TROOPS KILLED IN KUWAIT", label: "IRAN LINKED VIA STARLINK, REPORT SAYS" },
  { tag: "WORLD", color: CON, head: "HONDURAS BUS CRASH KILLS NINE", label: "28 INJURED IN HIGHWAY ACCIDENT" },
  { tag: "WORLD", color: CON, head: "BANGLADESH UNREST KILLS TWO", label: "VIOLENCE BEFORE HASINA RETURN" },
  { tag: "WORLD", color: CON, head: "GREECE: 2,000 MIGRANTS REACH CRETE", label: "WORST SURGE OF THE YEAR, ATHENS SAYS" },
  { tag: "WORLD", color: CON, head: "ROMANIA URGES NATO UNITY ON RUSSIA", label: "CALL OVER HYBRID ATTACKS" },
  { tag: "HEALTH", color: HEA, head: "EBOLA DEATHS PASS 6,000 IN CONGO", label: "WORST OUTBREAK IN SIX MONTHS" },
  { tag: "HEALTH", color: HEA, head: "RWANDA ROLLS OUT HIV SHOT", label: "LENACAPAVIR PROTECTS FOR SIX MONTHS" },
  { tag: "HEALTH", color: HEA, head: "UGANDA STARTS MRNA EBOLA TRIAL", label: "AFRICA FIRST FOR VACCINE TEST" },
  { tag: "SCIENCE", color: SCI, head: "GRAPH SANDWICH PROOF LANDS", label: "MATHEMATICIANS SETTLE 2004 PUZZLE" },
  { tag: "CLIMATE", color: CLI, head: "EL NINO FLOODS HIT ECUADOR, PERU", label: "AT LEAST 34 DEAD IN ECUADOR" },
  { tag: "CLIMATE", color: CLI, head: "7.4 QUAKE OFF ALASKA ALEUTIANS", label: "TSUNAMI ALERT LIFTED, NO DAMAGE" },
  { tag: "CLIMATE", color: CLI, head: "90 AFTERSHOCKS RATTLE LOS ANGELES", label: "STORM NOW THREATENS SOUTHERN CALIFORNIA" },
  { tag: "CLIMATE", color: CLI, head: "BRAZIL FLOODS DECLARE EMERGENCY", label: "117 MM RAIN HITS MINAS GERAIS" },
  { tag: "ECONOMY", color: ECO, head: "BLACK FRIDAY SALES HIT $13.1 BN", label: "RECORD ONLINE SPENDING, ADOBE SAYS" },
  { tag: "ECONOMY", color: ECO, head: "NVIDIA RALLIES AS HUANG RETURNS", label: "CEO BACK AFTER BOARD REINSTATES HIM" },
  { tag: "TECH", color: SCI, head: "CYGNUS LAUNCHES TO SPACE STATION", label: "NASA, SPACEX SEND CARGO TO ISS" },
  { tag: "CULTURE", color: CUL, head: "BEACH BOYS FOUNDER MIKE LOVE DIES", label: "SINGER WAS 85, BAND CONFIRMS" },
  { tag: "SPORT", color: SPO, head: "ARSENAL 2-2 MAN CITY IN THRILLER", label: "VAR ROW AS TITLE RIVALS DRAW" },
  { tag: "SPORT", color: SPO, head: "PALMEIRAS WIN LIBERTADORES FINAL", label: "BEAT ESTUDIANTES 1-0 IN FINAL" },
  { tag: "SPORT", color: SPO, head: "BARCELONA THRASH LA CORUNA 5-1", label: "RAPHINHA HAT-TRICK, FIVE CLEAR" },
  { tag: "SPORT", color: SPO, head: "PATRIOTS ROUT CHARGERS 35-10", label: "NFL SUNDAY: 49ERS EDGE SEAHAWKS" },
  { tag: "SPORT", color: SPO, head: "AUBURN STUNS NO. 6 ALABAMA 30-23", label: "IRON BOWL UPSET SHAKES PLAYOFF RACE" },
];

// ------------------------------------------------------- hero scenes
// Each panel is 246 wide, 202 tall: a drawn scene (0..164) + caption (168..202).
function panelFrame(x: number, y: number): void {
  fillRect(x, y, 246, 202, WHITE);
  hline(x, x + 245, y, INK, 2);
  hline(x, x + 245, y + 201, INK, 2);
  vline(x, y, y + 201, INK, 2);
  vline(x + 245, y, y + 201, INK, 2);
}

function caption(x: number, y: number, l1: string, l2: string): void {
  drawTextCentered(l1, x + 123, y + 168, 2, INK);
  drawTextCentered(l2, x + 123, y + 184, 2, RED);
}

// Scene 1: Spain votes — Madrid skyline, ballot box with Spanish flag.
function sceneSpain(x: number, y: number): void {
  fillRect(x + 2, y + 2, 242, 162, SKY);
  circle(x + 205, y + 30, 16, GOLD);
  // Madrid skyline silhouettes.
  fillRect(x + 12, y + 100, 34, 64, DARKBLUE);
  fillRect(x + 50, y + 80, 28, 84, BLUE);
  fillRect(x + 82, y + 110, 40, 54, DARKBLUE);
  fillRect(x + 190, y + 95, 42, 69, BLUE);
  fillRect(x + 126, y + 120, 58, 44, DARKBLUE);
  // Windows.
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) px(x + 18 + i * 10, y + 108 + j * 12, GOLD);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) px(x + 56 + i * 10, y + 88 + j * 12, GOLD);
  // Ballot box with Spanish flag colours.
  fillRect(x + 88, y + 118, 70, 46, WHITE);
  fillRect(x + 88, y + 118, 70, 10, RED);
  fillRect(x + 88, y + 154, 70, 10, RED);
  fillRect(x + 88, y + 128, 70, 26, GOLD);
  fillRect(x + 108, y + 112, 30, 6, INK);
  // A ballot going in.
  fillRect(x + 114, y + 96, 18, 16, PAPER);
  hline(x + 116, x + 130, y + 100, INK, 1);
  hline(x + 116, x + 130, y + 104, INK, 1);
  hline(x + 116, x + 130, y + 108, INK, 1);
  drawText("PP", x + 100, y + 132, 2, RED);
  caption(x, y, "SPAIN VOTES RIGHT", "SANCHEZ CONCEDES");
}

// Scene 2: Strait of Hormuz — tanker, mines, explosion at sea.
function sceneHormuz(x: number, y: number): void {
  fillRect(x + 2, y + 2, 242, 162, [200, 215, 225]);
  circle(x + 40, y + 28, 14, GOLD);
  fillRect(x + 2, y + 100, 242, 64, SEA);
  // Waves.
  for (let i = 0; i < 6; i++) hline(x + 10 + i * 40, x + 34 + i * 40, y + 112 + (i % 2) * 14, WHITE, 2);
  // Tanker hull and bridge.
  fillRect(x + 30, y + 118, 150, 22, [60, 30, 25]);
  fillRect(x + 150, y + 96, 30, 22, WHITE);
  fillRect(x + 158, y + 84, 14, 12, RED);
  fillRect(x + 40, y + 108, 8, 10, [60, 30, 25]);
  fillRect(x + 90, y + 108, 8, 10, [60, 30, 25]);
  // Explosion above the stern.
  circle(x + 196, y + 78, 18, ORANGE);
  circle(x + 186, y + 68, 12, GOLD);
  circle(x + 206, y + 66, 10, RED);
  circle(x + 196, y + 56, 7, WHITE);
  // Smoke.
  circle(x + 176, y + 48, 9, GREY);
  circle(x + 190, y + 40, 11, GREY);
  circle(x + 206, y + 46, 8, GREY);
  // Sea mines: spiked circles.
  circle(x + 60, y + 150, 7, INK);
  line(x + 53, y + 143, x + 67, y + 157, INK);
  line(x + 67, y + 143, x + 53, y + 157, INK);
  circle(x + 220, y + 152, 7, INK);
  line(x + 213, y + 145, x + 227, y + 159, INK);
  line(x + 227, y + 145, x + 213, y + 159, INK);
  caption(x, y, "MINES HIT TANKERS", "STRAIT OF HORMUZ");
}

// Scene 3: California quake — cracked ground, shaking buildings.
function sceneQuake(x: number, y: number): void {
  fillRect(x + 2, y + 2, 242, 162, [245, 222, 180]);
  circle(x + 210, y + 26, 15, ORANGE);
  // Two buildings, one leaning, with shaking marks.
  fillRect(x + 30, y + 60, 52, 104, BLUE);
  fillRect(x + 100, y + 78, 46, 86, DARKBLUE);
  // Leaning top of the second building.
  triangle(x + 100, y + 78, x + 146, y + 78, x + 152, y + 60, DARKBLUE);
  // Windows.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) px(x + 38 + i * 11, y + 68 + j * 14, GOLD);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) px(x + 108 + i * 11, y + 86 + j * 14, GOLD);
  // Shaking marks.
  line(x + 20, y + 66, x + 26, y + 72, RED);
  line(x + 88, y + 62, x + 94, y + 68, RED);
  line(x + 156, y + 84, x + 162, y + 90, RED);
  line(x + 20, y + 96, x + 26, y + 102, RED);
  // Cracked ground.
  line(x + 2, y + 150, x + 60, y + 142, INK);
  line(x + 60, y + 142, x + 110, y + 154, INK);
  line(x + 110, y + 154, x + 170, y + 144, INK);
  line(x + 170, y + 144, x + 244, y + 152, INK);
  line(x + 60, y + 142, x + 70, y + 162, INK);
  line(x + 170, y + 144, x + 160, y + 162, INK);
  caption(x, y, "LA SHAKEN BY QUAKE", "90 AFTERSHOCKS");
}

// Scene 4: Duterte at the ICC — courthouse columns, scales of justice.
function sceneCourt(x: number, y: number): void {
  fillRect(x + 2, y + 2, 242, 162, [228, 222, 205]);
  // Courthouse.
  fillRect(x + 30, y + 60, 186, 14, DARKBLUE);
  triangle(x + 30, y + 60, x + 216, y + 60, x + 123, y + 28, DARKBLUE);
  fillRect(x + 40, y + 74, 166, 90, [240, 235, 220]);
  // Columns.
  for (let i = 0; i < 5; i++) fillRect(x + 48 + i * 32, y + 78, 12, 86, WHITE);
  // Door.
  fillRect(x + 112, y + 120, 22, 44, DARKBLUE);
  // Scales of justice above the door line, centred on the pediment.
  const cx = x + 123;
  const cy = y + 96;
  vline(cx, cy - 14, cy + 22, INK, 2);
  hline(cx - 26, cx + 26, cy - 14, INK, 2);
  line(cx - 26, cy - 14, cx - 34, cy + 2, INK);
  line(cx - 26, cy - 14, cx - 18, cy + 2, INK);
  line(cx + 26, cy - 14, cx + 18, cy + 2, INK);
  line(cx + 26, cy - 14, cx + 34, cy + 2, INK);
  triangle(cx - 38, cy + 2, cx - 14, cy + 2, cx - 26, cy + 14, GOLD);
  triangle(cx + 14, cy + 2, cx + 38, cy + 2, cx + 26, cy + 14, GOLD);
  circle(cx, cy - 18, 4, GOLD);
  caption(x, y, "DUTERTE ON TRIAL", "AT THE ICC");
}

// ---------------------------------------------------------------- layout
function drawMasthead(): void {
  fillRect(0, 0, W, 102, INK);
  fillRect(0, 102, W, 4, RED);
  drawTextCentered("THE WORLD TODAY", 512, 14, 6, PAPER);
  drawTextCentered("SUNDAY 29 NOVEMBER 2026", 512, 62, 3, GOLD);
  drawText("36 STORIES", 16, 66, 2, PAPER);
  drawText("FIVE CONTINENTS", 1024 - 16 - textWidth("FIVE CONTINENTS", 2), 66, 2, PAPER);
}

function drawHero(): void {
  const ys = [8, 262, 516, 770];
  const y = 112;
  panelFrame(ys[0], y);
  sceneSpain(ys[0], y);
  panelFrame(ys[1], y);
  sceneHormuz(ys[1], y);
  panelFrame(ys[2], y);
  sceneQuake(ys[2], y);
  panelFrame(ys[3], y);
  sceneCourt(ys[3], y);
}

function drawSectionHeader(): void {
  const y = 326;
  fillRect(8, y, 1008, 26, RED);
  drawText("THE DAY IN BRIEF", 20, y + 6, 2, WHITE);
  drawText("ALL EVENTS OF SUNDAY 29 NOVEMBER 2026", 1024 - 20 - textWidth("ALL EVENTS OF SUNDAY 29 NOVEMBER 2026", 2), y + 6, 2, WHITE);
}

function drawGrid(): void {
  const rowH = 33;
  const y0 = 360;
  for (let i = 0; i < STORIES.length; i++) {
    const s = STORIES[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = col === 0 ? 10 : 520;
    const y = y0 + row * rowH;
    // Tag chip.
    fillRect(x, y + 1, 10, 10, s.color);
    drawText(s.head, x + 16, y, 2, INK);
    drawText(s.label, x + 16, y + 16, 2, GREY);
    hline(x, x + 492, y + 30, LIGHTGREY, 1);
  }
}

function drawFooter(): void {
  const y = 962;
  hline(8, 1016, y, INK, 2);
  drawTextCentered("ONE DAY. ONE PICTURE. THE WORLD AS IT HAPPENED.", 512, y + 10, 2, INK);
  drawTextCentered("SOURCES: BBC, REUTERS, GUARDIAN, NYT, AP, USGS, ADOBE", 512, y + 30, 2, GREY);
}

// ------------------------------------------------------------------ main
function main(): void {
  fillRect(0, 0, W, H, PAPER);
  drawMasthead();
  drawHero();
  drawSectionHeader();
  drawGrid();
  drawFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), encodePng());
}

main();
