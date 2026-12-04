/**
 * Pinterest pins, eighth week: 30 pins at 2000 × 3000, three a day for ten days.
 *
 *   npm run geo:fetch                                    (once: the Natural Earth files)
 *   npx tsx scripts/marketing/build-pins-week8.ts <out-dir> [pin-id,pin-id…]
 *
 * The week runs 19 to 28 December, so the pins turn from presents to the end of the year: what
 * yours came to, and what the next one might hold. The look turns with it. None of the layouts
 * from weeks four to seven appear here. Instead: a year in review in big numbers, a till receipt,
 * a postcard, an airport departures board, a page of passport stamps, a tier list, a twelve month
 * planner, a this-or-that card and a wall of sticky notes, on a colder set of colours.
 *
 * Every figure on a pin comes from the site's data files or from the guide the pin links to:
 *   - countries and continents: src/data/definitions/world.ts (the UN's list of 195 and its regions)
 *   - Canada's 13, their areas, capitals and regions: src/data/definitions/canada.ts
 *     (Statistics Canada)
 *   - land areas: src/data/reference/land-area.ts (World Bank)
 *   - admissions to the United Nations: src/data/reference/un-membership.ts
 *   - which countries a line of latitude or longitude runs through: worked out here from the
 *     pinned Natural Earth 5.1.2 outlines, by walking the line and asking which country holds
 *     each point. scripts/marketing/lines.ts holds the answer and how it was found.
 * The copy for each pin is written answer first, with its source, to pins.json.
 */
import { CANADA_REGIONS, CANADA_TOTAL_AREA_KM2 } from '../../src/data/definitions/canada';
import { WORLD_GROUPS, WORLD_UNITS } from '../../src/data/definitions/world';
import { LAND_AREA_YEAR, LAND_KM2, WORLD_LAND_KM2 } from '../../src/data/reference/land-area';
import { ADMISSIONS } from '../../src/data/reference/un-membership';
import type { Painter } from '../../src/lib/poster/painter';
import { rotate } from '../../src/lib/poster/scene';
import {
  bold, BOARD, buildWeek, H, hand, M, roundRect, sans, SITE, W,
  type Pin, type Rect, type Theme,
} from './pin-kit';
import {
  anton, band, BAND, BLUE, card, K, label, LILAC, MINT, PEACH, perforated, RED, SALMON, shout, SKYBLUE, sticker, topBar, WARM, YELLOW,
  type Pop,
} from './pop-kit';
import { LINES, LINE_SOURCE } from './lines';

const OUT = process.argv[2] ?? 'pins-week8';
const ONLY = process.argv[3]?.split(',');

/** All six boards: the four from the start, and the two added in week four. */
const BOARDS = {
  ...BOARD,
  geography: 'World Geography Quizzes & Map Facts',
  gifts: 'Travel Gifts & Gift Ideas for Travelers',
};

const COUNTRIES = WORLD_UNITS.filter((u) => u.status !== 'territory');
const unit = (id: string) => WORLD_UNITS.find((u) => u.id === id)!;
const name = (id: string) => unit(id).name;
const fmt = (n: number) => Math.round(n).toLocaleString('en-GB');
/** Where the footer band begins, and the lowest a pin's content may reach above it. */
const FLOOR = H - BAND - 44;

function pin(id: string, t: Pop, draw: (p: Painter, t: Pop) => void, copy: Pin['copy']): Pin {
  return { id, theme: t, copy, draw: async (p) => void draw(p, t) };
}

// ------------------------------------------------------------------ a colder set of colours

const FROST_BLUE = '#D9E9F7';
const ICE = '#F0F5FA';
const SPRUCE_GREEN = '#17493B';
const PLUM_DARK = '#4A2359';
const SAND_PAPER = '#EADCC0';
const MIDNIGHT_BLUE = '#0F1B33';
const CLAY_RED = '#B4502F';
const PINE = '#2E6B4F';

const pop8 = (bg: string, fg: string, mute: string, accent: string, pop2: string, tint: string): Pop => ({
  paper: bg, ink: fg, soft: mute, accent, onAccent: K, land: WARM, coast: K, line: tint, card: WARM, pop2, tint, dark: fg !== K,
});

/** Winter paper and ink, for the last pins of the year. */
const FROST = pop8(FROST_BLUE, K, '#44607A', RED, BLUE, '#E7F1FA');
const SPRUCE = pop8(SPRUCE_GREEN, WARM, '#B6D8CB', YELLOW, SALMON, '#1E5A49');
const PLUM = pop8(PLUM_DARK, WARM, '#D9C2E4', YELLOW, MINT, '#5A2D6C');
const SAND = pop8(SAND_PAPER, K, '#6A5B3E', RED, BLUE, '#F2E8D4');
const MIDNIGHT = pop8(MIDNIGHT_BLUE, WARM, '#A8B6D4', YELLOW, SALMON, '#182845');
const CLAY = pop8(CLAY_RED, WARM, '#F6D2C4', YELLOW, WARM, '#C45E3B');
const GLACIER = pop8(ICE, K, '#53657A', BLUE, RED, '#E2EAF2');
const FOREST = pop8(PINE, WARM, '#C2E2D2', YELLOW, PEACH, '#3A7C5C');

// ------------------------------------------------------------------ shared pieces

interface Head {
  tag: string;
  /** The headline, with the marked phrase in square brackets. */
  lines: string[];
  mark: string;
  cta: string;
}

/** The headline block every pin in the week opens with. */
function head(p: Painter, t: Pop, h: Head, size = 118): number {
  topBar(p, t, h.tag);
  return shout(p, h.lines, M, 124, size, t.ink, { mark: h.mark, markInk: t.dark ? K : WARM }).y;
}

/** A footnote in the gap above the band. */
function foot(p: Painter, t: Pop, text: string, y = FLOOR + 10): void {
  const spec = sans(21, t.soft, { anchor: 'middle' });
  const lines = p.wrap(text, spec, W - M * 2, 2);
  lines.forEach((line, i) => p.text(line, W / 2, y - (lines.length - 1 - i) * 26, spec));
}

/** A dashed rule, as on a receipt or a form. */
function dashes(p: Painter, x1: number, x2: number, y: number, fill: string, width = 2.4): void {
  p.path(`M${x1} ${y}H${x2}`, { stroke: fill, strokeWidth: width, dash: [9, 8], lineCap: 'round' });
}

/** A row of leader dots between a name on the left and a value on the right. */
function leaders(p: Painter, x1: number, x2: number, y: number, fill: string): void {
  p.path(`M${x1} ${y}H${x2}`, { stroke: fill, strokeWidth: 2.2, dash: [2, 7], lineCap: 'round', strokeOpacity: 0.75 });
}

// ------------------------------------------------------------------ the year in big numbers

interface Wrapped extends Head {
  stats: { big: string; small: string; fill: string }[];
  note: string;
  badge?: string[];
  badgeFill?: string;
}

/** Four blocks of colour, each a number big enough to read across a room. */
function wrapped(p: Painter, t: Pop, w: Wrapped): void {
  const top = head(p, t, w, 116) + 56;
  if (w.badge) sticker(p, w.badge, W - M - 92, 208, 82, { fill: w.badgeFill ?? YELLOW, ink: K, tilt: 8 });
  const gap = 18;
  const rh = (FLOOR - 42 - top - gap * (w.stats.length - 1)) / w.stats.length;
  w.stats.forEach((s, i) => {
    const y = top + i * (rh + gap);
    card(p, { x: M, y, w: W - M * 2, h: rh }, { fill: s.fill, shadow: 11 });
    const spec = p.fit(s.big, anton(Math.min(rh * 0.78, 150), K), (W - M * 2) * 0.46, 40);
    p.text(s.big, M + 34, y + rh / 2 + spec.size * 0.33, spec);
    const left = M + 34 + p.measure(s.big, spec) + 30;
    const words = p.wrap(s.small, bold(26, K), W - M - 28 - left, 3);
    words.forEach((line, k) => p.text(line, left, y + rh / 2 - (words.length - 1) * 17 + k * 34 + 9, bold(26, K)));
  });
  foot(p, t, w.note);
  band(p, t, w.cta);
}

// ------------------------------------------------------------------ a till receipt

interface Receipt extends Head {
  shop: string;
  items: { name: string; value: string }[];
  total: { name: string; value: string };
  thanks: string;
  note: string;
}

/** A paper receipt, torn off at the bottom. */
function receipt(p: Painter, t: Pop, r: Receipt): void {
  const top = head(p, t, r, 112) + 60;
  const w = 560;
  const x = (W - w) / 2;
  const bottom = FLOOR - 26;
  const h = bottom - top;
  p.group({ transform: rotate(-1.4, W / 2, top + h / 2) }, () => {
    // The paper, with a torn edge along the foot.
    const teeth = 22;
    const step = w / teeth;
    let d = `M${x} ${top}H${x + w}V${bottom}`;
    for (let i = 0; i < teeth; i++) d += `l${-step / 2} ${i % 2 ? 14 : -14}l${-step / 2} ${i % 2 ? -14 : 14}`;
    d += `V${top}Z`;
    p.path(d.replace(`M${x} ${top}`, `M${x + 10} ${top + 12}`), { fill: K, fillOpacity: 0.9 });
    p.path(d, { fill: '#FFFFFF', stroke: K, strokeWidth: 3.5, lineJoin: 'round' });
    const pad = 36;
    let y = top + 64;
    p.text(r.shop, W / 2, y, p.fit(r.shop, anton(40, K, { anchor: 'middle' }), w - pad * 2, 22));
    y += 26;
    p.text('worldtripmap.com', W / 2, y, bold(17, '#6B6B72', { anchor: 'middle', tracking: 160, upper: true }));
    y += 28;
    dashes(p, x + pad, x + w - pad, y, '#9A9AA2');
    const rows = r.items.length;
    const rowH = Math.min(54, (bottom - 150 - y) / (rows + 1));
    r.items.forEach((item, i) => {
      const ry = y + 40 + i * rowH;
      const nameSpec = bold(25, K);
      const valueSpec = anton(28, K, { anchor: 'end' });
      const nw = p.measure(item.name, nameSpec);
      p.text(item.name, x + pad, ry, nameSpec);
      p.text(item.value, x + w - pad, ry, valueSpec);
      leaders(p, x + pad + nw + 10, x + w - pad - p.measure(item.value, valueSpec) - 10, ry - 7, '#9A9AA2');
    });
    const ty = y + 40 + rows * rowH + 6;
    dashes(p, x + pad, x + w - pad, ty, '#9A9AA2');
    p.text(r.total.name, x + pad, ty + 50, anton(34, K));
    p.text(r.total.value, x + w - pad, ty + 50, anton(42, K, { anchor: 'end' }));
    p.text(r.thanks, W / 2, ty + 92, hand(30, '#3C3C44', { anchor: 'middle' }));
    // A barcode, for the look of the thing.
    let bx = x + pad + 24;
    const by = bottom - 92;
    for (let i = 0; bx < x + w - pad - 24; i++) {
      const bw = [3, 5, 2, 7, 4][i % 5];
      p.rect(bx, by, bw, 44, { fill: K });
      bx += bw + 5;
    }
  });
  foot(p, t, r.note);
  band(p, t, r.cta);
}

// ------------------------------------------------------------------ a postcard

interface Card8 extends Head {
  message: string[];
  signoff: string;
  stampLines: string[];
  stampFill: string;
  postmark: string[];
  address: string[];
  note: string;
}

/** The back of a postcard: a message on the left, a stamp and an address on the right. */
function postcard(p: Painter, t: Pop, c: Card8): void {
  const top = head(p, t, c, 112) + 54;
  const w = W - M * 2;
  const h = Math.min(640, FLOOR - 30 - top);
  const x = M;
  const y = top;
  p.group({ transform: rotate(-1.6, W / 2, y + h / 2) }, () => {
    card(p, { x, y, w, h }, { fill: '#FDF6E7', radius: 10, shadow: 13 });
    p.line(x + w / 2, y + 26, x + w / 2, y + h - 26, { stroke: '#C9BFA6', strokeWidth: 3 });
    // The message.
    const mx = x + 34;
    c.message.forEach((line, i) => p.text(line, mx, y + 86 + i * 52, hand(38, '#2A2A33')));
    p.text(c.signoff, mx, y + h - 60, hand(40, CLAY_RED));
    // The stamp.
    const sw = 118;
    const sh = 142;
    const sx = x + w - 40 - sw;
    const sy = y + 34;
    p.group({ transform: rotate(3, sx + sw / 2, sy + sh / 2) }, () => {
      p.path(perforated(sx, sy, sw, sh, 6, 20), { fill: '#FFFFFF', stroke: K, strokeWidth: 2 });
      p.rect(sx + 12, sy + 12, sw - 24, sh - 36, { fill: c.stampFill, stroke: K, strokeWidth: 2.5, lineJoin: 'round' });
      c.stampLines.forEach((line, i) => {
        const spec = p.fit(line, anton(26, K, { anchor: 'middle' }), sw - 40, 13);
        p.text(line, sx + sw / 2, sy + 52 + i * 30, spec);
      });
      p.text('POSTAGE', sx + sw / 2, sy + sh - 12, bold(11, K, { anchor: 'middle', tracking: 180 }));
    });
    // The postmark, over the stamp's corner.
    const px = sx - 58;
    const py = sy + sh - 28;
    p.group({ transform: rotate(-12, px, py) }, () => {
      p.circle(px, py, 56, { stroke: '#6B6B72', strokeWidth: 4, fill: 'none', strokeOpacity: 0.8 });
      p.circle(px, py, 46, { stroke: '#6B6B72', strokeWidth: 2, fill: 'none', strokeOpacity: 0.8 });
      c.postmark.forEach((line, i) =>
        p.text(line, px, py - 6 + i * 24, bold(17, '#6B6B72', { anchor: 'middle', tracking: 60, upper: true, opacity: 0.9 })),
      );
    });
    // Address lines.
    const ax = x + w / 2 + 40;
    const aw = w / 2 - 80;
    c.address.forEach((line, i) => {
      const ly = y + 300 + i * 62;
      p.line(ax, ly + 10, ax + aw, ly + 10, { stroke: '#C9BFA6', strokeWidth: 2.5 });
      p.text(line, ax + 4, ly, hand(34, '#2A2A33'));
    });
  });
  foot(p, t, c.note);
  band(p, t, c.cta);
}

// ------------------------------------------------------------------ a departures board

interface Board8 extends Head {
  heads: [string, string, string];
  rows: { left: string; mid: string; right: string }[];
  note: string;
  badge?: string[];
}

/** The split flap board at an airport, with one line per place. */
function departures(p: Painter, t: Pop, b: Board8): void {
  const top = head(p, t, b, 112) + 50;
  if (b.badge) sticker(p, b.badge, W - M - 88, 208, 80, { fill: RED, ink: WARM, tilt: 9 });
  const x = M;
  const w = W - M * 2;
  const bottom = FLOOR - 24;
  p.path(roundRect(x + 11, top + 12, w, bottom - top, 16), { fill: K, fillOpacity: 0.85 });
  p.path(roundRect(x, top, w, bottom - top, 16), { fill: '#12131A', stroke: K, strokeWidth: 4, lineJoin: 'round' });
  const padX = 26;
  const cols = [x + padX, x + w * 0.3, x + w - padX];
  const headY = top + 48;
  b.heads.forEach((h, i) =>
    p.text(h, cols[i], headY, bold(19, YELLOW, { tracking: 170, upper: true, anchor: i === 2 ? 'end' : 'start' })),
  );
  p.line(x + padX, headY + 20, x + w - padX, headY + 20, { stroke: '#2E3140', strokeWidth: 3 });
  const rows = b.rows.length;
  const rh = (bottom - 28 - (headY + 34)) / rows;
  b.rows.forEach((row, i) => {
    const y = headY + 34 + i * rh;
    p.path(roundRect(x + padX, y + 4, w - padX * 2, rh - 10, 6), { fill: i % 2 ? '#191B24' : '#20222D' });
    // The seam across the middle of a split flap.
    p.line(x + padX, y + rh / 2 - 1, x + w - padX, y + rh / 2 - 1, { stroke: '#101119', strokeWidth: 2 });
    const mid = y + rh / 2 + 10;
    p.text(row.left, cols[0] + 8, mid, anton(Math.min(30, rh * 0.52), YELLOW));
    if (row.mid) p.text(row.mid, cols[1], mid, p.fit(row.mid, anton(Math.min(32, rh * 0.56), WARM), w * 0.52, 16));
    // An empty slot is one to write in.
    else p.path(`M${cols[1]} ${mid + 4}H${cols[2] - 150}`, { stroke: '#4A4F63', strokeWidth: 3, dash: [10, 9], lineCap: 'round' });
    p.text(row.right, cols[2] - 8, mid, anton(Math.min(28, rh * 0.48), '#8CE0B8', { anchor: 'end' }));
  });
  foot(p, t, b.note);
  band(p, t, b.cta);
}

// ------------------------------------------------------------------ a page of passport stamps

interface Stamps extends Head {
  stamps: { top: string; big: string; date: string; ink: string; shape: 'circle' | 'rect' | 'oval' }[];
  note: string;
  badge?: string[];
}

/** Six inked stamps on a passport page, each at its own angle. */
function passport(p: Painter, t: Pop, s: Stamps): void {
  const top = head(p, t, s, 112) + 48;
  const x = M;
  const w = W - M * 2;
  const bottom = FLOOR - 52;
  card(p, { x, y: top, w, h: bottom - top }, { fill: '#F7F1E2', radius: 12, shadow: 12 });
  // The faint ruling of the page.
  for (let gy = top + 44; gy < bottom - 20; gy += 44) p.line(x + 22, gy, x + w - 22, gy, { stroke: '#E2D8C2', strokeWidth: 2 });
  const cols = 2;
  const cw = (w - 40) / cols;
  const ch = (bottom - top - 40) / Math.ceil(s.stamps.length / cols);
  const tilts = [-9, 7, 5, -6, -4, 8];
  s.stamps.forEach((st, i) => {
    const cx = x + 20 + (i % cols) * cw + cw / 2;
    const cy = top + 20 + Math.floor(i / cols) * ch + ch / 2;
    const r = Math.min(cw, ch) * 0.42;
    p.group({ transform: rotate(tilts[i % tilts.length], cx, cy) }, () => {
      const style = { stroke: st.ink, strokeWidth: 5, fill: 'none', lineJoin: 'round' as const, strokeOpacity: 0.92 };
      if (st.shape === 'circle') {
        p.circle(cx, cy, r, style);
        p.circle(cx, cy, r - 11, { ...style, strokeWidth: 2.5 });
      } else if (st.shape === 'oval') {
        p.path(`M${cx - r * 1.2} ${cy}a${r * 1.2} ${r * 0.78} 0 1 0 ${r * 2.4} 0a${r * 1.2} ${r * 0.78} 0 1 0 ${-r * 2.4} 0Z`, style);
      } else {
        p.path(roundRect(cx - r * 1.16, cy - r * 0.8, r * 2.32, r * 1.6, 10), style);
        p.path(roundRect(cx - r * 1.16 + 9, cy - r * 0.8 + 9, r * 2.32 - 18, r * 1.6 - 18, 6), { ...style, strokeWidth: 2.5 });
      }
      p.text(st.top, cx, cy - r * 0.34, bold(16, st.ink, { anchor: 'middle', tracking: 150, upper: true, opacity: 0.92 }));
      // A circle is narrower than it looks where the text sits, so it gets less room than a box.
      const room = st.shape === 'circle' ? r * 1.5 : st.shape === 'oval' ? r * 1.9 : r * 2;
      p.text(st.big, cx, cy + r * 0.18, p.fit(st.big, anton(38, st.ink, { anchor: 'middle', opacity: 0.92 }), room, 14));
      p.text(st.date, cx, cy + r * 0.56, bold(17, st.ink, { anchor: 'middle', tracking: 90, upper: true, opacity: 0.92 }));
    });
  });
  if (s.badge) sticker(p, s.badge, W - M - 78, top + 54, 80, { fill: YELLOW, ink: K, tilt: 10 });
  foot(p, t, s.note);
  band(p, t, s.cta);
}

// ------------------------------------------------------------------ a tier list

interface TierList extends Head {
  tiers: { label: string; fill: string; items: string[] }[];
  note: string;
  badge?: string[];
}

/** Rows of chips against a lettered tier, the shape people already know how to fill in. */
function tierList(p: Painter, t: Pop, l: TierList): void {
  const top = head(p, t, l, 114) + 54;
  if (l.badge) sticker(p, l.badge, W - M - 88, 208, 80, { fill: RED, ink: WARM, tilt: 8 });
  const x = M;
  const w = W - M * 2;
  const gap = 16;
  const rh = (FLOOR - 40 - top - gap * (l.tiers.length - 1)) / l.tiers.length;
  l.tiers.forEach((tier, i) => {
    const y = top + i * (rh + gap);
    card(p, { x, y, w, h: rh }, { fill: WARM, shadow: 9 });
    p.path(roundRect(x, y, rh, rh, 18), { fill: tier.fill, stroke: K, strokeWidth: 4, lineJoin: 'round' });
    p.text(tier.label, x + rh / 2, y + rh / 2 + rh * 0.2, p.fit(tier.label, anton(rh * 0.62, K, { anchor: 'middle' }), rh - 18, 20));
    // Chips shrink together until the whole row fits, so a long row keeps all of its items.
    const room = w - rh - 32;
    let size = 23;
    const widthAt = (s: number) => tier.items.reduce((n, item) => n + p.measure(item, bold(s, K)) + 30 + 12, -12);
    while (size > 15 && widthAt(size) > room) size -= 1;
    const spec = bold(size, K);
    const padX = Math.max(10, size * 0.65);
    const chipH = Math.min(44, size * 1.9);
    const chip = (text: string, at: number, fill: string): number => {
      const cw = p.measure(text, spec) + padX * 2;
      p.path(roundRect(at, y + rh / 2 - chipH / 2, cw, chipH, chipH / 2), { fill, stroke: K, strokeWidth: 2.6, lineJoin: 'round' });
      p.text(text, at + padX, y + rh / 2 + size * 0.35, spec);
      return cw;
    };
    let cx = x + rh + 18;
    let drawn = 0;
    for (const item of tier.items) {
      const rest = tier.items.length - drawn - 1;
      const keep = rest > 0 ? p.measure(`+${rest}`, spec) + padX * 2 + 12 : 0;
      if (cx + p.measure(item, spec) + padX * 2 + keep > x + w - 14) break;
      cx += chip(item, cx, '#FFFFFF') + 12;
      drawn++;
    }
    // Whatever would not fit is counted rather than dropped.
    if (drawn < tier.items.length) chip(`+${tier.items.length - drawn}`, cx, tier.fill);
  });
  foot(p, t, l.note);
  band(p, t, l.cta);
}

// ------------------------------------------------------------------ a year planner

interface Planner extends Head {
  months: string[];
  prompt: string;
  note: string;
  badge?: string[];
}

/** Twelve boxes with ruled lines, to print and write on. */
function planner(p: Painter, t: Pop, l: Planner): void {
  const top = head(p, t, l, 112) + 46;
  p.text(l.prompt, M, top - 8, bold(26, t.ink));
  const cols = 3;
  const rows = 4;
  const gap = 14;
  const x = M;
  const w = W - M * 2;
  const bw = (w - gap * (cols - 1)) / cols;
  const bh = (FLOOR - 36 - (top + 22) - gap * (rows - 1)) / rows;
  l.months.forEach((month, i) => {
    const bx = x + (i % cols) * (bw + gap);
    const by = top + 22 + Math.floor(i / cols) * (bh + gap);
    card(p, { x: bx, y: by, w: bw, h: bh }, { fill: WARM, shadow: 8, radius: 14 });
    p.path(roundRect(bx, by, bw, 46, 14), { fill: t.accent });
    p.path(`M${bx} ${by + 40}h${bw}`, { stroke: K, strokeWidth: 3 });
    p.text(month, bx + 14, by + 33, p.fit(month, anton(28, K), bw - 28, 15));
    for (let k = 0; k < 3; k++) p.line(bx + 16, by + 82 + k * 30, bx + bw - 16, by + 82 + k * 30, { stroke: '#D6CDBA', strokeWidth: 2.4 });
  });
  if (l.badge) sticker(p, l.badge, W - M - 86, top + 2, 80, { fill: YELLOW, ink: K, tilt: 9 });
  foot(p, t, l.note);
  band(p, t, l.cta);
}

// ------------------------------------------------------------------ this or that

interface Versus extends Head {
  left: { head: string; lines: string[]; fill: string };
  right: { head: string; lines: string[]; fill: string };
  note: string;
}

/** Two panels and a disc between them. */
function versus(p: Painter, t: Pop, v: Versus): void {
  const top = head(p, t, v, 116) + 58;
  const gap = 26;
  const cw = (W - M * 2 - gap) / 2;
  const chH = FLOOR - 40 - top;
  [v.left, v.right].forEach((side, i) => {
    const x = M + i * (cw + gap);
    card(p, { x, y: top, w: cw, h: chH }, { fill: side.fill, shadow: 12 });
    p.path(roundRect(x, top, cw, 92, 18), { fill: K });
    p.text(side.head, x + cw / 2, top + 60, p.fit(side.head, anton(42, WARM, { anchor: 'middle' }), cw - 36, 20));
    // The points sit in the middle of the panel rather than bunched under the head.
    const spec0 = bold(25, K);
    const heights = side.lines.map((line) => p.wrap(line, spec0, cw - 66, 2).length);
    const lead = Math.min(86, (chH - 150) / Math.max(side.lines.length, 1));
    const block = heights.reduce((n, h) => n + (h - 1) * 30, 0) + (side.lines.length - 1) * lead;
    const start = top + 92 + (chH - 92 - block) / 2;
    let used = 0;
    side.lines.forEach((line, k) => {
      const ly = start + k * lead + used;
      used += (heights[k] - 1) * 30;
      p.circle(x + 30, ly - 9, 7, { fill: K });
      const spec = bold(25, K);
      p.wrap(line, spec, cw - 66, 2).forEach((part, j) => p.text(part, x + 50, ly + j * 30, spec));
    });
  });
  const cy = top + chH / 2;
  p.circle(W / 2, cy, 54, { fill: K });
  p.circle(W / 2, cy, 54, { stroke: WARM, strokeWidth: 4, fill: 'none' });
  p.text('or', W / 2, cy + 15, anton(44, WARM, { anchor: 'middle', tracking: 0 }));
  foot(p, t, v.note);
  band(p, t, v.cta);
}

// ------------------------------------------------------------------ sticky notes

interface Stickies extends Head {
  notes: { lines: string[]; fill: string }[];
  note: string;
}

/** Square notes at angles, written by hand. */
function stickies(p: Painter, t: Pop, s: Stickies): void {
  const top = head(p, t, s, 116) + 54;
  const n = s.notes.length;
  const gap = 20;
  const size = Math.min((W - M * 2 - gap) / 2, (FLOOR - 36 - top - gap * (Math.ceil(n / 2) - 1)) / Math.ceil(n / 2));
  const cols = Math.min(2, n);
  const blockW = cols * size + (cols - 1) * gap;
  const tilts = [-4, 3, 2, -3];
  s.notes.forEach((note, i) => {
    const x = (W - blockW) / 2 + (i % cols) * (size + gap);
    const y = top + Math.floor(i / cols) * (size + gap);
    p.group({ transform: rotate(tilts[i % tilts.length], x + size / 2, y + size / 2) }, () => {
      p.rect(x + 9, y + 11, size, size, { fill: K, fillOpacity: 0.85 });
      p.rect(x, y, size, size, { fill: note.fill, stroke: K, strokeWidth: 3.5, lineJoin: 'round' });
      p.rect(x + size * 0.3, y - 12, size * 0.4, 26, { fill: '#FFFFFF', fillOpacity: 0.55, stroke: '#D8D2C2', strokeWidth: 1.5 });
      const lead = 48;
      note.lines.forEach((line, k) =>
        p.text(line, x + size / 2, y + size / 2 - ((note.lines.length - 1) * lead) / 2 + k * lead + 12, p.fit(line, hand(42, '#2A2A33', { anchor: 'middle' }), size - 44, 20)),
      );
    });
  });
  foot(p, t, s.note);
  band(p, t, s.cta);
}

// ------------------------------------------------------------------ one number, very large

interface BigStat extends Head {
  big: string;
  under: string;
  rows: { left: string; right: string }[];
  note: string;
  badge?: string[];
  badgeFill?: string;
}

/** A single figure, with the working under it. */
function bigStat(p: Painter, t: Pop, s: BigStat): void {
  const top = head(p, t, s, 112) + 40;
  const panelH = Math.min(430, (FLOOR - 36 - top) * 0.56);
  card(p, { x: M, y: top, w: W - M * 2, h: panelH }, { fill: WARM, shadow: 13 });
  const spec = p.fit(s.big, anton(panelH * 0.74, K, { anchor: 'middle' }), W - M * 2 - 70, 60);
  p.text(s.big, W / 2, top + panelH * 0.62 + spec.size * 0.06, spec);
  p.path(`M${M + 40} ${top + panelH - 62}H${W - M - 40}`, { stroke: t.accent, strokeWidth: 10, lineCap: 'round' });
  p.text(s.under, W / 2, top + panelH - 22, p.fit(s.under, bold(27, K, { anchor: 'middle' }), W - M * 2 - 60, 17));
  if (s.badge) sticker(p, s.badge, W - M - 70, top + 14, 84, { fill: s.badgeFill ?? RED, ink: WARM, tilt: 10 });
  const listTop = top + panelH + 30;
  const rh = (FLOOR - 36 - listTop) / s.rows.length;
  s.rows.forEach((row, i) => {
    const y = listTop + i * rh;
    p.text(row.left, M + 6, y + rh / 2 + 10, p.fit(row.left, bold(28, t.ink), W - M * 2 - 180, 18));
    p.text(row.right, W - M - 6, y + rh / 2 + 12, anton(34, t.accent, { anchor: 'end' }));
    if (i < s.rows.length - 1) dashes(p, M, W - M, y + rh - 6, t.soft, 2);
  });
  foot(p, t, s.note);
  band(p, t, s.cta);
}
// ------------------------------------------------------------------ the week's figures

const UN_MEMBERS = 193;
const TERRITORIES = WORLD_UNITS.filter((u) => u.status === 'territory');
const INHABITED = WORLD_GROUPS.filter((g) => g.id !== 'antarctica');
const equator = LINES.equator;
const capricorn = LINES.capricorn;
const arctic = LINES.arctic;
const meridian = LINES.meridian;
const EQUATOR_TOTAL = equator.countries.length + (equator.missing?.length ?? 0);
/** The eleven in the order the line meets them: the island one goes in by hand, between Brazil and Gabon. */
const EQUATOR_ORDER = [...equator.countries.slice(0, 3), 'STP', ...equator.countries.slice(3)];
const lastAdmission = ADMISSIONS[ADMISSIONS.length - 1];
const NORTH_SHARE = (CANADA_REGIONS.filter((r) => r.group === 'north').reduce((n, r) => n + r.areaKm2, 0) / CANADA_TOTAL_AREA_KM2) * 100;
const NUNAVUT = CANADA_REGIONS.find((r) => r.id === 'CA-NU')!;
const CAPITALS = CANADA_REGIONS.map((r) => ({ region: r.name, capital: r.capital, postal: r.postal }));

// ------------------------------------------------------------------ 1 · the world in numbers

const worldNumbers = pin(
  'the-world-in-2026-by-the-numbers',
  MIDNIGHT,
  (p, t) =>
    wrapped(p, t, {
      tag: 'The year in numbers',
      lines: ['The world,', 'as [2026] ends'],
      mark: YELLOW,
      cta: 'Count your countries',
      stats: [
        { big: '195', small: 'countries on a travel map: the 193 UN member states plus the Holy See and Palestine', fill: YELLOW },
        { big: String(UN_MEMBERS), small: 'member states of the United Nations', fill: SALMON },
        { big: String(TERRITORIES.length), small: 'territories with their own code but no seat, from Greenland to Hong Kong', fill: MINT },
        { big: '0', small: `new countries since ${lastAdmission.date.slice(0, 4)}`, fill: SKYBLUE },
      ],
      note: 'Sources: United Nations, and the map’s own list of 195 countries and 42 territories.',
      badge: ['Still', '195'],
    }),
  {
    title: 'The World in 2026, by the Numbers: 195, 193, 42 and 0',
    description:
      'A travel map counts 195 countries: the 193 member states of the United Nations plus its two permanent observer states, the Holy See and Palestine. Another 42 places have their own code but no seat, from Greenland to Hong Kong, and they are counted on a line of their own. New countries added since South Sudan joined in 2011: none. Source: United Nations. #geography #travelfacts #worldmap',
    link: `${SITE}/guides/how-many-countries-are-there/`,
    board: BOARDS.geography,
    alt: 'Four blocks of colour giving the numbers 195 countries, 193 UN member states, 42 territories and 0 new countries since 2011.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 2 · still time to print

const printTonight = pin(
  'still-time-to-print-a-christmas-gift',
  CLAY,
  (p, t) =>
    postcard(p, t, {
      tag: 'Gift idea',
      lines: ['No parcel.', 'No [postage].'],
      mark: YELLOW,
      cta: 'Make the poster',
      message: ['Made you a map of', 'everywhere you’ve been.', 'Printed it this morning.', 'Frame is from the', 'charity shop.'],
      signoff: 'Happy Christmas x',
      stampLines: ['195'],
      stampFill: YELLOW,
      postmark: ['24 DEC', 'at home'],
      address: ['Someone who', 'travels', ''],
      note: 'A print-ready PDF, free, with no account. Print it on Letter or A4 at home.',
    }),
  {
    title: 'Still Time to Make a Christmas Gift: Print Their Travel Map Tonight',
    description:
      'A gift that needs no parcel and no postage: mark every country they have been to on WorldTripMap, add a title, and download a print-ready PDF. Print it at home on Letter or A4, or send the file and let them print it. Free, with no sign-up and no watermark, and it takes about ten minutes if you know their trips. #lastminutegifts #christmasgifts #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A handwritten postcard about printing a travel map as a present, with a stamp reading 195 and a postmark dated 24 December.',
    tags: ['Last minute gifts', 'Christmas gifts', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 3 · the equator

const equatorPin = pin(
  'countries-the-equator-runs-through',
  SPRUCE,
  (p, t) =>
    departures(p, t, {
      tag: 'Lines on the map',
      lines: ['The [equator]', 'runs through', '11 countries'],
      mark: YELLOW,
      cta: 'Map your countries',
      heads: ['No.', 'Country', 'Continent'],
      rows: EQUATOR_ORDER.map((id, i) => ({
        left: String(i + 1).padStart(2, '0'),
        mid: name(id) + (id === 'STP' ? ' *' : ''),
        right: (WORLD_GROUPS.find((g) => g.id === unit(id).group)?.name ?? '').toUpperCase(),
      })),
      note: '* São Tomé and Príncipe meets the line on an island too small to draw at this scale.',
      badge: ['How', 'many?'],
    }),
  {
    title: 'Which Countries Does the Equator Run Through? All 11, in Order',
    description:
      'Going east from the Pacific: Ecuador, Colombia, Brazil, São Tomé and Príncipe, Gabon, Congo, DR Congo, Uganda, Kenya, Somalia and Indonesia. Ten of them are wide enough to show the crossing on a world map; São Tomé and Príncipe meets the line on a small island. Two more island countries have it pass through their waters without touching land. Worked out from the Natural Earth outlines this site draws. #geography #travelfacts #equator',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'An airport departures board listing the ten countries the equator crosses, each with its continent.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 4 · your 2026 receipt

const yourReceipt = pin(
  'your-2026-travel-receipt',
  SAND,
  (p, t) =>
    receipt(p, t, {
      tag: 'The year in numbers',
      lines: ['Your 2026,', '[itemised]'],
      mark: RED,
      cta: 'Add yours up',
      shop: 'Your travel year',
      items: [
        { name: 'Countries this year', value: '____' },
        { name: 'Continents', value: '____' },
        { name: 'New countries', value: '____' },
        { name: 'Countries all told', value: '____' },
        { name: 'Out of 195', value: '____%' },
      ],
      total: { name: 'To pay', value: '0.00' },
      thanks: 'Thank you, come again',
      note: 'The world map keeps the count for you, and the poster prints it.',
    }),
  {
    title: 'Your 2026 Travel Year, Itemised: Add It Up Before the Year Ends',
    description:
      'Five lines to fill in before the year is out: countries this year, continents, new countries, your running total and what that comes to out of 195. Tick them off on the free world map and it keeps the count and the percentage for you, then prints both on a poster. No account, nothing to pay. #travelgoals #yearinreview #countriesvisited',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A paper till receipt headed Your travel year with blank lines for countries, continents and the total.',
    tags: ['Travel goals', 'Year in review', 'Countries visited'],
  },
);

// ------------------------------------------------------------------ 5 · three maps

const threeMaps = pin(
  'three-maps-one-site',
  GLACIER,
  (p, t) =>
    wrapped(p, t, {
      tag: 'How it works',
      lines: ['Three maps.', 'No [account].'],
      mark: RED,
      cta: 'Open a map',
      stats: [
        { big: '195', small: 'countries on the world map', fill: YELLOW },
        { big: '13', small: 'provinces and territories on the Canada map', fill: SALMON },
        { big: '45', small: 'cities on the Canadian cities map', fill: MINT },
        { big: '0', small: 'accounts, emails or payments', fill: SKYBLUE },
      ],
      note: 'Each map keeps what you tick in your own browser, and prints as a poster.',
    }),
  {
    title: '3 Free Travel Maps, No Account: 195 Countries, 13 Provinces, 45 Cities',
    description:
      'Three maps to tick: the world map with all 195 countries, the Canada map with the 10 provinces and 3 territories, and the Canadian cities map with 45 cities. Each one keeps your marks in your own browser rather than on a server, prints as a poster, and needs no account, no email and no payment. #travelmap #travelplanning #canadatravel',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'Four blocks of colour: 195 countries, 13 provinces and territories, 45 cities and 0 accounts.',
    tags: ['Travel map', 'Travel planning', 'Canada travel'],
  },
);

// ------------------------------------------------------------------ 6 · the prime meridian

const meridianPin = pin(
  'the-prime-meridian-runs-through-8-countries',
  SAND,
  (p, t) =>
    passport(p, t, {
      tag: 'Lines on the map',
      lines: ['Eight countries', 'on the [prime meridian]'],
      mark: RED,
      cta: 'Map your countries',
      stamps: meridian.countries.map((id, i) => ({
        top: ['SOUTH', '', '', '', '', '', '', 'NORTH'][i] || `0${i + 1}`,
        big: name(id),
        date: (WORLD_GROUPS.find((g) => g.id === unit(id).group)?.name ?? '').toUpperCase(),
        ink: [CLAY_RED, SPRUCE_GREEN, PLUM_DARK, MIDNIGHT_BLUE][i % 4],
        shape: (['circle', 'rect', 'oval', 'rect', 'circle', 'oval', 'rect', 'circle'] as const)[i],
      })),
      note: 'In order from the Gulf of Guinea northwards. It also crosses Antarctica, which is nobody’s.',
      badge: ['Zero', 'degrees'],
    }),
  {
    title: 'The Prime Meridian Runs Through 8 Countries. Can You Name Them?',
    description:
      'Longitude zero crosses land in eight countries: Ghana, Togo, Burkina Faso, Mali and Algeria in Africa, then Spain, France and the United Kingdom in Europe. It runs on through Antarctica, which belongs to no country. Worked out from the Natural Earth outlines this site draws its maps from. #geography #travelfacts #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'Eight passport stamps naming the countries the prime meridian crosses, from Ghana up to the United Kingdom.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 7 · what it costs

const whatItCosts = pin(
  'a-travel-map-gift-that-costs-nothing',
  FOREST,
  (p, t) =>
    receipt(p, t, {
      tag: 'Gift idea',
      lines: ['The whole gift,', 'for [nothing]'],
      mark: YELLOW,
      cta: 'Make one free',
      shop: 'WorldTripMap',
      items: [
        { name: 'World map, 195 countries', value: '0.00' },
        { name: 'Poster PDF, print ready', value: '0.00' },
        { name: 'Countries checklist PDF', value: '0.00' },
        { name: 'Share link', value: '0.00' },
        { name: 'Account', value: 'none' },
        { name: 'Watermark', value: 'none' },
      ],
      total: { name: 'Total', value: '0.00' },
      thanks: 'You bring the frame',
      note: 'The only thing it costs you is a sheet of paper and a frame.',
    }),
  {
    title: 'A Travel Map Gift That Costs Nothing: Every Part Is Free',
    description:
      'The map is free, the print-ready poster PDF is free, the checklist of all 195 countries is free, and so is the share link. There is no account to make, no email to hand over and no watermark on what you download. The only cost is the paper you print it on and the frame you put it in. #travelgifts #printables #giftideas',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A till receipt listing the world map, poster PDF, checklist and share link at 0.00 each, with a total of 0.00.',
    tags: ['Travel gifts', 'Printables', 'Gift ideas'],
  },
);

// ------------------------------------------------------------------ 8 · rank the continents

const rankContinents = pin(
  'rank-your-continents-tier-list',
  PLUM,
  (p, t) =>
    tierList(p, t, {
      tag: 'Travel tier list',
      lines: ['Rank the six', '[continents]'],
      mark: YELLOW,
      cta: 'Map your countries',
      tiers: [
        { label: 'BEEN', fill: MINT, items: ['Europe', 'Asia'] },
        { label: 'SOON', fill: YELLOW, items: ['Africa', 'South America'] },
        { label: 'ONE DAY', fill: SALMON, items: ['North America', 'Oceania'] },
      ],
      note: `Six inhabited continents, with ${INHABITED.map((g) => `${g.name} ${COUNTRIES.filter((u) => u.group === g.id).length}`).join(', ')} countries on them.`,
      badge: ['Your', 'turn'],
    }),
  {
    title: 'Travel Tier List: Rank the 6 Continents by How Far You’ve Got',
    description:
      'Screenshot it and move the six around: been, soon, one day. The numbers behind each one, if you are counting: Africa has 54 countries, Asia 48, Europe 44, North America 23, Oceania 14 and South America 12. Antarctica is the seventh, with none. Mark the ones you have been to on the free world map and it works out which continent you are missing. #travelbucketlist #travelgoals #worldmap',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A tier list with rows labelled been, soon and one day, holding the six inhabited continents.',
    tags: ['Travel bucket list', 'Travel goals', 'World map'],
  },
);

// ------------------------------------------------------------------ 9 · the Arctic Circle

const arcticPin = pin(
  'the-arctic-circle-crosses-6-countries',
  FROST,
  (p, t) =>
    bigStat(p, t, {
      tag: 'Lines on the map',
      lines: ['The Arctic Circle', 'crosses [six]', 'countries'],
      mark: RED,
      cta: 'Map your countries',
      big: '6',
      under: 'COUNTRIES, PLUS GREENLAND',
      rows: [
        { left: arctic.countries.slice(0, 3).map(name).join(', '), right: '3' },
        { left: arctic.countries.slice(3).map(name).join(', '), right: '3' },
        { left: 'Greenland, a territory, not a country', right: '1' },
      ],
      note: 'Iceland is the near miss: the line passes north of the mainland, over the island of Grímsey.',
      badge: ['66.5', 'north'],
    }),
  {
    title: 'The Arctic Circle Crosses Only 6 Countries (Plus Greenland)',
    description:
      'Russia, the United States, Canada, Norway, Sweden and Finland are the six countries the Arctic Circle crosses. Greenland makes a seventh crossing but is a territory rather than one of the 195. Iceland is the near miss: the line runs north of the mainland and touches only the island of Grímsey. The six come from the Natural Earth outlines this site draws. #geography #travelfacts #arctic',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A large figure six over the names Russia, the United States, Canada, Norway, Sweden and Finland, with Greenland listed separately.',
    tags: ['Geography', 'Travel facts', 'Arctic'],
  },
);

// ------------------------------------------------------------------ 10 · capitals quiz

const capitalQuiz = pin(
  'match-the-capital-to-the-province',
  MIDNIGHT,
  (p, t) =>
    departures(p, t, {
      tag: 'Canada quiz',
      lines: ['Name the', 'province from', 'its [capital]'],
      mark: YELLOW,
      cta: 'Map your provinces',
      heads: ['Capital', 'Province or territory', 'Code'],
      rows: CAPITALS.map((c) => ({ left: c.capital, mid: '?', right: c.postal })),
      note: 'Thirteen capitals, thirteen provinces and territories. The codes are the giveaway.',
      badge: ['13', 'of 13?'],
    }),
  {
    title: 'Canada Quiz: Name the Province From Its Capital City (All 13)',
    description:
      'Thirteen capitals, and the two-letter code beside each one as a clue: Toronto, Québec City, Halifax, Fredericton, Winnipeg, Victoria, Charlottetown, Regina, Edmonton, St. John’s, Whitehorse, Yellowknife and Iqaluit. Which province or territory is each the capital of? The Canada map has all 13 to tick, and the capitals are marked on it. Source: Statistics Canada. #canada #geographyquiz #canadafacts',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A departures board listing Canada’s thirteen capital cities with a question mark where the province should be.',
    tags: ['Canada', 'Geography quiz', 'Canada facts'],
  },
);

// ------------------------------------------------------------------ 11 · resolutions

const resolutions = pin(
  'three-travel-resolutions-for-2027',
  GLACIER,
  (p, t) =>
    stickies(p, t, {
      tag: 'For the year ahead',
      lines: ['Three', '[resolutions]', 'worth keeping'],
      mark: RED,
      cta: 'Start the list',
      notes: [
        { lines: ['One country', 'I can’t', 'spell'], fill: '#FFE86B' },
        { lines: ['One place', 'a train', 'ride away'], fill: '#A8E6CF' },
        { lines: ['One trip', 'I keep', 'putting off'], fill: '#FFB3C6' },
        { lines: ['Tick them', 'off as', 'I go'], fill: '#BDE0FE' },
      ],
      note: 'Write them where you will see them, then mark them off on the map as the year goes.',
    }),
  {
    title: '3 Travel Resolutions Worth Keeping in 2027 (and One Rule)',
    description:
      'Not a bucket list of fifty: one country you cannot spell, one place a train ride away, and the trip you keep putting off. The fourth note is the rule that makes the other three work, which is to mark them off as you go. The free countries checklist prints on one page, and the world map keeps the count. #travelgoals #newyearsresolutions #travelbucketlist',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'Four handwritten sticky notes with travel resolutions for the year ahead.',
    tags: ['Travel goals', 'New year resolutions', 'Travel bucket list'],
  },
);

// ------------------------------------------------------------------ 12 · Capricorn

const capricornPin = pin(
  'the-tropic-of-capricorn-10-countries',
  CLAY,
  (p, t) => {
    const by = (group: string) => capricorn.countries.filter((id) => unit(id).group === group).map(name);
    tierList(p, t, {
      tag: 'Lines on the map',
      lines: ['Ten countries', 'on the Tropic', 'of [Capricorn]'],
      mark: YELLOW,
      cta: 'Map your countries',
      tiers: [
        { label: 'AFRICA', fill: YELLOW, items: by('africa') },
        { label: 'S AMERICA', fill: SALMON, items: by('south-america') },
        { label: 'OCEANIA', fill: MINT, items: by('oceania') },
      ],
      note: 'Latitude 23.4 south, the furthest the sun gets before it turns back. Outlines: Natural Earth.',
      badge: ['Name', 'all 10'],
    });
  },
  {
    title: 'The Tropic of Capricorn Crosses 10 Countries, on 3 Continents',
    description:
      'Five in Africa: Namibia, Botswana, South Africa, Mozambique and Madagascar. Four in South America: Chile, Argentina, Paraguay and Brazil. One in Oceania: Australia. The line sits at 23.4 degrees south, the furthest point the sun reaches before it turns back north, and it is the reason those ten have a dry belt across them. Outlines: Natural Earth. #geography #travelfacts #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A tier list with the ten countries on the Tropic of Capricorn grouped by continent: Africa, South America and Oceania.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 13 · Canada in four

const canadaNumbers = pin(
  'canada-in-four-numbers',
  SPRUCE,
  (p, t) =>
    wrapped(p, t, {
      tag: 'Canada facts',
      lines: ['Canada, in', 'four [numbers]'],
      mark: YELLOW,
      cta: 'Map your provinces',
      stats: [
        { big: '13', small: '10 provinces and 3 territories, and one tick each on the map', fill: YELLOW },
        { big: fmt(CANADA_TOTAL_AREA_KM2), small: 'square kilometres, fresh water included', fill: SALMON },
        { big: `${NORTH_SHARE.toFixed(0)}%`, small: 'of that is the North: Yukon, the Northwest Territories and Nunavut', fill: MINT },
        { big: '1999', small: `the year Nunavut was made, the newest of the 13`, fill: SKYBLUE },
      ],
      note: 'Source: Statistics Canada. Areas include fresh water.',
    }),
  {
    title: 'Canada in 4 Numbers: 13, 9,984,670 km², 39% and 1999',
    description:
      'Thirteen provinces and territories, ten of them provinces. An area of 9,984,670 km² with fresh water counted in. Thirty-nine per cent of that is the North: Yukon, the Northwest Territories and Nunavut, which hold a fraction of the people. And 1999, the year Nunavut was made, which makes it the newest of the 13. Source: Statistics Canada. #canada #canadafacts #canadatravel',
    link: `${SITE}/guides/canada-provinces-and-territories/`,
    board: BOARDS.canadaChecklists,
    alt: 'Four blocks of colour giving Canada in numbers: 13 provinces and territories, 9,984,670 square kilometres, 39% in the North and 1999.',
    tags: ['Canada', 'Canada facts', 'Canada travel'],
  },
);

// ------------------------------------------------------------------ 14 · new or favourite

const newOrFavourite = pin(
  'a-new-country-or-an-old-favourite',
  PLUM,
  (p, t) =>
    versus(p, t, {
      tag: 'Planning 2027',
      lines: ['Somewhere new,', 'or somewhere', '[again]?'],
      mark: YELLOW,
      cta: 'Plan it on the map',
      left: {
        head: 'SOMEWHERE NEW',
        fill: MINT,
        lines: ['The count goes up by one', 'Everything takes longer', 'You come back with stories', 'Harder to book, better to tell'],
      },
      right: {
        head: 'SOMEWHERE AGAIN',
        fill: PEACH,
        lines: ['The count stays put', 'You know where to eat', 'Rest instead of logistics', 'The place changes anyway'],
      },
      note: 'Mark both kinds on the map: been there in one colour, want to go in another.',
    }),
  {
    title: 'Somewhere New or Somewhere Again? How to Pick Your 2027 Trip',
    description:
      'A new country puts your count up by one and costs you a week of planning. Going back to a place you already know costs nothing in planning and buys you rest, though the map stays where it is. The world map holds both: mark the countries you have been to in one colour and the ones you want in another, then see which way next year leans. #travelplanning #travelgoals #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'Two panels compared, somewhere new against somewhere again, with four points under each.',
    tags: ['Travel planning', 'Travel goals', 'World map'],
  },
);

// ------------------------------------------------------------------ 15 · the planner

const plannerPin = pin(
  'the-2027-travel-planner',
  SAND,
  (p, t) =>
    planner(p, t, {
      tag: 'Free printable',
      lines: ['Your 2027,', 'one line a', '[month]'],
      mark: RED,
      cta: 'Open the map',
      prompt: 'Print it, pin it up, and write the trip in as you book it.',
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      note: 'Twelve months, three lines each: where, who with, and whether it is booked.',
      badge: ['2027'],
    }),
  {
    title: 'The 2027 Travel Planner: One Line a Month, Printed and Pinned Up',
    description:
      'Twelve boxes, three lines each: where you are going, who with, and whether it is actually booked. Print it, pin it where you will see it, and fill it in as the year goes rather than all at once in January. When a trip is done, mark the country on the free world map and it keeps your running count out of 195. #travelplanner #printables #travelgoals',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A twelve-box travel planner for 2027, one box per month with ruled lines to write on.',
    tags: ['Travel planner', 'Printables', 'Travel goals'],
  },
);

// ------------------------------------------------------------------ 16 · zero since 2011

const zeroSince = pin(
  'zero-new-countries-since-2011',
  MIDNIGHT,
  (p, t) =>
    bigStat(p, t, {
      tag: 'Countries and the United Nations',
      lines: ['New countries', 'since [2011]'],
      mark: YELLOW,
      cta: 'See the newest countries',
      big: '0',
      under: 'IN FIFTEEN YEARS, THE LIST HAS NOT MOVED',
      rows: [
        { left: 'South Sudan, the newest member', right: '2011' },
        { left: 'States admitted this century', right: '4' },
        { left: 'Countries a travel map counts', right: '195' },
      ],
      note: 'Source: United Nations, dates of admission. The 195 is the 193 members plus two observer states.',
      badge: ['Still', '195'],
      badgeFill: BLUE,
    }),
  {
    title: 'No New Country Has Joined the UN Since 2011',
    description:
      'South Sudan was admitted to the United Nations on 14 July 2011, and nothing has been added since: fifteen years with the list standing still. Only four states were admitted this whole century, the other three being Montenegro in 2006 and Timor-Leste and Switzerland in 2002. It is why the 195 on a travel map has been a safe number to print. Source: United Nations. #geography #travelfacts #worldmap',
    link: `${SITE}/guides/newest-countries-in-the-world/`,
    board: BOARDS.geography,
    alt: 'A large figure zero over the facts that South Sudan joined in 2011 and that a travel map counts 195 countries.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 17 · a postcard to 2027

const postcardTo2027 = pin(
  'a-postcard-to-2027',
  FROST,
  (p, t) =>
    postcard(p, t, {
      tag: 'For the year ahead',
      lines: ['Dear [2027],', 'about those', 'plans'],
      mark: RED,
      cta: 'Mark your map',
      message: ['Three countries I want.', 'One of them properly far.', 'One I can do on a', 'long weekend.', 'One I keep talking about.'],
      signoff: 'See you in January',
      stampLines: ['2027'],
      stampFill: SKYBLUE,
      postmark: ['31 DEC', '2026'],
      address: ['Me, next', 'December', ''],
      note: 'Mark the three on the world map as places to go, and tick them off through the year.',
    }),
  {
    title: 'A Postcard to 2027: Pick Three Countries and Write Them Down',
    description:
      'Three is the number that works: one properly far, one you can do on a long weekend, and the one you keep talking about and never book. Write them down before the year turns, mark them on the free world map as places you want to go, and tick them over as you get there. No account needed, and the map keeps the count. #travelgoals #travelplanning #newyear',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A handwritten postcard addressed to 2027 listing three countries to go to, with a stamp reading 2027.',
    tags: ['Travel goals', 'Travel planning', 'New year'],
  },
);

// ------------------------------------------------------------------ 18 · the 2027 board

const board2027 = pin(
  '2027-departures-board',
  PLUM,
  (p, t) =>
    departures(p, t, {
      tag: 'For the year ahead',
      lines: ['Write your own', '[departures]', 'board'],
      mark: YELLOW,
      cta: 'Mark your map',
      heads: ['When', 'Where to', 'Status'],
      rows: [
        { left: 'JAN', mid: '', right: 'DREAMING' },
        { left: 'MAR', mid: '', right: 'DREAMING' },
        { left: 'MAY', mid: '', right: 'SAVING' },
        { left: 'JUL', mid: '', right: 'BOOKED' },
        { left: 'SEP', mid: '', right: 'SAVING' },
        { left: 'NOV', mid: '', right: 'DREAMING' },
      ],
      note: 'Screenshot it, fill in the middle column, and move a line to BOOKED when it is real.',
    }),
  {
    title: 'Your 2027 Departures Board: Six Lines to Fill In',
    description:
      'Six slots across the year, from dreaming to saving to booked. Fill in the middle column with where you want to go, and move a line along as it becomes real. When a trip is done, mark the country on the free world map, which keeps your count out of 195 and prints the lot as a poster at the end of the year. #travelplanning #travelgoals #travelbucketlist',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'An airport departures board with six empty destination slots marked dreaming, saving and booked.',
    tags: ['Travel planning', 'Travel goals', 'Travel bucket list'],
  },
);

// ------------------------------------------------------------------ 19 · rank the 13

const rankCanada = pin(
  'rank-canadas-13-tier-list',
  FOREST,
  (p, t) =>
    tierList(p, t, {
      tag: 'Canada tier list',
      lines: ['Rank Canada’s', '[13]'],
      mark: YELLOW,
      cta: 'Map your provinces',
      tiers: [
        { label: 'BEEN', fill: MINT, items: ['Ontario', 'Quebec', 'BC'] },
        { label: 'SOON', fill: YELLOW, items: ['Alberta', 'Nova Scotia', 'PEI'] },
        { label: 'ONE DAY', fill: SALMON, items: ['Yukon', 'Nunavut', 'NWT'] },
      ],
      note: '10 provinces and 3 territories. The three in the bottom row are 39% of the country.',
      badge: ['Your', 'turn'],
    }),
  {
    title: 'Canada Tier List: Rank All 13 Provinces and Territories',
    description:
      'Screenshot it and sort the thirteen: been, soon, one day. Worth knowing before you rank them, the three territories at the bottom of most lists are 39% of Canada between them, and Nunavut alone is a fifth of the country. The free Canada map has all 13 to tick and works out how much of the country that comes to. Source: Statistics Canada. #canada #canadatravel #bucketlist',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A tier list with rows labelled been, soon and one day, holding Canadian provinces and territories.',
    tags: ['Canada', 'Canada travel', 'Bucket list'],
  },
);

// ------------------------------------------------------------------ 20 · print or share

const printOrShare = pin(
  'print-it-or-share-it',
  CLAY,
  (p, t) =>
    versus(p, t, {
      tag: 'How it works',
      lines: ['Print it,', 'or [send it]?'],
      mark: YELLOW,
      cta: 'Make your map',
      left: {
        head: 'PRINT IT',
        fill: YELLOW,
        lines: ['A print ready PDF', 'Letter or A4 at home', 'Bigger at a print shop', 'No watermark on it'],
      },
      right: {
        head: 'SEND IT',
        fill: SKYBLUE,
        lines: ['A link that carries the map', 'They open it, no account', 'They can tick their own', 'Both maps, side by side'],
      },
      note: 'Both are free, and neither needs an account or an email address.',
    }),
  {
    title: 'Print Your Travel Map or Send It? Both Are Free',
    description:
      'Printing gives you a poster: a print-ready PDF that comes out on Letter or A4 at home, goes bigger at a print shop, and carries no watermark. Sending gives you a link that holds the map itself, so whoever opens it can tick their own countries and compare the two side by side. Neither needs an account or an email address. #travelmap #travelposter #printables',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Two panels compared, print it against send it, with four points under each.',
    tags: ['Travel map', 'Travel poster', 'Printables'],
  },
);

// ------------------------------------------------------------------ 21 · territories by continent

const territoriesByContinent = pin(
  'the-42-territories-by-continent',
  SPRUCE,
  (p, t) => {
    const of = (group: string) => TERRITORIES.filter((u) => u.group === group);
    tierList(p, t, {
      tag: 'What counts as a country',
      lines: ['Where the 42', '[territories]', 'are'],
      mark: YELLOW,
      cta: 'See what counts',
      tiers: [
        { label: `N AMERICA ${of('north-america').length}`, fill: YELLOW, items: of('north-america').slice(0, 4).map((u) => u.name) },
        { label: `OCEANIA ${of('oceania').length}`, fill: SALMON, items: of('oceania').slice(0, 4).map((u) => u.name) },
        { label: `EUROPE ${of('europe').length}`, fill: MINT, items: of('europe').slice(0, 4).map((u) => u.name) },
        { label: `AFRICA ${of('africa').length}`, fill: SKYBLUE, items: of('africa').map((u) => u.name) },
      ],
      note: `Asia has ${of('asia').length}, South America ${of('south-america').length}, and Antarctica is counted on its own.`,
    });
  },
  {
    title: 'Where the World’s 42 Territories Are, Continent by Continent',
    description:
      'The 42 places with their own code but no seat at the United Nations are not spread evenly: North America has 15 of them, mostly Caribbean islands, Oceania has 11, Europe 6, Africa 4, Asia 3 and South America 2, with Antarctica counted on its own. They sit on a line of their own on a travel map rather than inside the 195. #travelfacts #geography #worldmap',
    link: `${SITE}/guides/what-counts-as-a-country/`,
    board: BOARDS.geography,
    alt: 'A tier list of the world’s 42 territories grouped by continent, with North America holding 15 and Oceania 11.',
    tags: ['Travel facts', 'Geography', 'World map'],
  },
);

// ------------------------------------------------------------------ 22 · your year as stamps

const yearAsStamps = pin(
  'every-country-you-ticked-as-stamps',
  SAND,
  (p, t) =>
    passport(p, t, {
      tag: 'The year in numbers',
      lines: ['Your 2026,', 'stamp by', '[stamp]'],
      mark: RED,
      cta: 'Fill yours in',
      stamps: [
        { top: 'ARRIVED', big: 'JANUARY', date: '', ink: MIDNIGHT_BLUE, shape: 'circle' },
        { top: 'ARRIVED', big: 'MARCH', date: '', ink: CLAY_RED, shape: 'rect' },
        { top: 'ARRIVED', big: 'JUNE', date: '', ink: SPRUCE_GREEN, shape: 'oval' },
        { top: 'ARRIVED', big: 'AUGUST', date: '', ink: PLUM_DARK, shape: 'rect' },
        { top: 'ARRIVED', big: 'OCTOBER', date: '', ink: MIDNIGHT_BLUE, shape: 'circle' },
        { top: 'ARRIVED', big: 'DECEMBER', date: '', ink: CLAY_RED, shape: 'oval' },
      ],
      note: 'Six stamps, six months. Write the country in, or mark them on the map and print the lot.',
      badge: ['Fill', 'it in'],
    }),
  {
    title: 'Your Year, Stamp by Stamp: A Page to Fill In Before 2026 Ends',
    description:
      'Six stamps for six months of the year: write in where you were, or mark the countries on the free world map and let it keep the list. At the end the map prints as a poster with every country you ticked, your total out of 195 and the years across the bottom. No account, and nothing is uploaded. #yearinreview #travelgoals #countriesvisited',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.checklists,
    alt: 'A passport page with six blank arrival stamps, one for every other month of the year.',
    tags: ['Year in review', 'Travel goals', 'Countries visited'],
  },
);

// ------------------------------------------------------------------ 23 · a receipt for 2027

const receipt2027 = pin(
  'a-receipt-for-2027',
  GLACIER,
  (p, t) =>
    receipt(p, t, {
      tag: 'For the year ahead',
      lines: ['What 2027', 'will [cost] you'],
      mark: RED,
      cta: 'Start planning',
      shop: 'The 2027 list',
      items: [
        { name: 'Somewhere properly far', value: '1' },
        { name: 'A long weekend away', value: '2' },
        { name: 'A country you can drive to', value: '1' },
        { name: 'Somewhere you have been before', value: '1' },
        { name: 'Days off needed', value: '____' },
      ],
      total: { name: 'Countries', value: '5' },
      thanks: 'Book the first one',
      note: 'Five is a year that fits around a job. Mark them on the map as places to go.',
    }),
  {
    title: 'A Realistic 2027 Travel List: 5 Trips That Fit Around a Job',
    description:
      'One somewhere properly far, two long weekends, one you can drive to and one you have been to before and loved. Five trips is a year that fits around work, and four of them are new countries, which is more than most people manage. Mark them on the free world map as places to go, then tick them off as you get there. #travelplanning #travelgoals #travelbucketlist',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A till receipt headed The 2027 list with five kinds of trip itemised and a total of five countries.',
    tags: ['Travel planning', 'Travel goals', 'Travel bucket list'],
  },
);

// ------------------------------------------------------------------ 24 · continents as stamps

const continentStamps = pin(
  'the-six-continents-as-stamps',
  PLUM,
  (p, t) =>
    passport(p, t, {
      tag: 'Travel bucket list',
      lines: ['Six continents,', 'six [stamps]'],
      mark: YELLOW,
      cta: 'Map your countries',
      stamps: INHABITED.map((g, i) => ({
        top: 'CONTINENT',
        big: g.name,
        date: `${COUNTRIES.filter((u) => u.group === g.id).length} COUNTRIES`,
        ink: [CLAY_RED, SPRUCE_GREEN, MIDNIGHT_BLUE, PLUM_DARK, CLAY_RED, SPRUCE_GREEN][i],
        shape: (['circle', 'rect', 'oval', 'rect', 'oval', 'circle'] as const)[i],
      })),
      note: 'Antarctica is the seventh, with no countries on it and no stamp to collect.',
      badge: ['How', 'many?'],
    }),
  {
    title: 'Six Continents, Six Stamps: How Many Have You Set Foot On?',
    description:
      'Africa has 54 countries to choose from, Asia 48, Europe 44, North America 23, Oceania 14 and South America 12. One country from each and you have stood on every continent people live on, which is six trips rather than a lifetime. Antarctica is the seventh and has no countries at all. Mark yours on the free world map and it names the continent you are missing. #travelbucketlist #travelgoals #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'Six passport stamps, one per inhabited continent, each with the number of countries on it.',
    tags: ['Travel bucket list', 'Travel goals', 'World map'],
  },
);

// ------------------------------------------------------------------ 25 · country or territory

const countryOrNot = pin(
  'country-territory-or-neither',
  MIDNIGHT,
  (p, t) =>
    versus(p, t, {
      tag: 'What counts as a country',
      lines: ['Country, or', '[territory]?'],
      mark: YELLOW,
      cta: 'See what counts',
      left: {
        head: 'THE 195',
        fill: MINT,
        lines: ['193 UN member states', 'Plus the Holy See and Palestine', 'A seat and a vote', 'France, Fiji, Tuvalu, Nauru'],
      },
      right: {
        head: 'THE 42',
        fill: PEACH,
        lines: ['Their own code, no seat', 'Someone else answers for them', 'Counted on a line of their own', 'Greenland, Puerto Rico, Hong Kong'],
      },
      note: 'Kosovo and Taiwan are the arguments. The map keeps both lists apart so your count holds up.',
    }),
  {
    title: 'Country or Territory? The 195 and the 42, Side by Side',
    description:
      'The 195 are the 193 member states of the United Nations plus the Holy See and Palestine, each with a seat. The 42 territories have their own code but no seat, and another country answers for them: Greenland, Puerto Rico, Hong Kong, Bermuda and the rest. A travel map keeps the two lists apart, which is why two apps can give you different totals for the same trips. #travelfacts #geography #countries',
    link: `${SITE}/guides/what-counts-as-a-country/`,
    board: BOARDS.geography,
    alt: 'Two panels compared, the 195 countries against the 42 territories, with four points under each.',
    tags: ['Travel facts', 'Geography', 'Countries'],
  },
);

// ------------------------------------------------------------------ 26 · 195 minus yours

const whatIsLeft = pin(
  '195-minus-your-number',
  FROST,
  (p, t) =>
    bigStat(p, t, {
      tag: 'The year in numbers',
      lines: ['195 minus', '[your number]'],
      mark: RED,
      cta: 'Work out yours',
      big: '195',
      under: 'TAKE AWAY THE ONES YOU HAVE DONE',
      rows: [
        { left: 'Been to 10? Then what is left is', right: '185' },
        { left: 'Been to 25?', right: '170' },
        { left: 'Been to 50?', right: '145' },
      ],
      note: 'Ten countries is 5.1% of the world’s 195, twenty-five is 12.8% and fifty is 25.6%.',
      badge: ['Your', 'turn'],
    }),
  {
    title: '195 Minus Your Number: How Much of the World Is Still Left?',
    description:
      'Ten countries down leaves 185 to go, and comes to 5.1% of the 195. Twenty-five leaves 170, or 12.8%. Fifty leaves 145, which is a quarter of the world at 25.6%. Counted by countries rather than by land, so a small country counts the same as a large one. The free world map works your own number out as you tick. #travelgoals #countriesvisited #travelbucketlist',
    link: `${SITE}/guides/what-percentage-of-the-world-have-you-visited/`,
    board: BOARDS.checklists,
    alt: 'A large figure 195 above three rows showing what is left after ten, twenty-five and fifty countries.',
    tags: ['Travel goals', 'Countries visited', 'Travel bucket list'],
  },
);

// ------------------------------------------------------------------ 27 · the lines, in numbers

const linesNumbers = pin(
  'the-lines-on-the-map-in-numbers',
  SPRUCE,
  (p, t) =>
    wrapped(p, t, {
      tag: 'Lines on the map',
      lines: ['The lines on', 'the [map]'],
      mark: YELLOW,
      cta: 'Map your countries',
      stats: [
        { big: String(EQUATOR_TOTAL), small: 'countries on the equator, from Ecuador east to Indonesia', fill: YELLOW },
        { big: String(capricorn.countries.length), small: 'on the Tropic of Capricorn, across Africa, South America and Australia', fill: SALMON },
        { big: String(meridian.countries.length), small: 'on the prime meridian, from Ghana north to the United Kingdom', fill: MINT },
        { big: String(arctic.countries.length), small: 'on the Arctic Circle, plus Greenland', fill: SKYBLUE },
      ],
      note: 'Worked out from the Natural Earth outlines this site draws its maps from.',
    }),
  {
    title: 'How Many Countries Each Line on the Map Runs Through',
    description:
      'The equator crosses 11 countries, from Ecuador east to Indonesia. The Tropic of Capricorn crosses 10, spread over Africa, South America and Australia. The prime meridian crosses 8, from Ghana north to the United Kingdom. The Arctic Circle crosses only 6, plus Greenland. Worked out by walking each line across the Natural Earth outlines this site draws. #geography #travelfacts #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'Four blocks of colour giving the number of countries on the equator, the Tropic of Capricorn, the prime meridian and the Arctic Circle.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 28 · a postcard from the 13

const canadaPostcard = pin(
  'a-postcard-from-canadas-13',
  FOREST,
  (p, t) =>
    postcard(p, t, {
      tag: 'Canada bucket list',
      lines: ['Thirteen', '[postcards]', 'to collect'],
      mark: YELLOW,
      cta: 'Map your provinces',
      message: ['Ontario, Quebec, BC so far.', 'Three down, ten to go.', 'Next year: the North.', 'Nunavut is a fifth of', 'the whole country.'],
      signoff: 'Wish you were here',
      stampLines: ['13'],
      stampFill: SALMON,
      postmark: ['CANADA', 'coast to coast'],
      address: ['The other ten', 'provinces', ''],
      note: '10 provinces and 3 territories. Tick the ones you have been to and see what is left.',
    }),
  {
    title: 'Thirteen Postcards to Collect: Canada’s Provinces and Territories',
    description:
      'Ten provinces and three territories make thirteen ticks for the whole country, and most Canadians have fewer than half. The North is where the map gets lopsided: Yukon, the Northwest Territories and Nunavut are 39% of Canada between them, and Nunavut alone is a fifth of it. Mark yours on the free Canada map and see what is left. Source: Statistics Canada. #canada #canadatravel #bucketlist',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaChecklists,
    alt: 'A handwritten postcard about ticking off Canada’s thirteen provinces and territories, with a stamp reading 13.',
    tags: ['Canada', 'Canada travel', 'Bucket list'],
  },
);

// ------------------------------------------------------------------ 29 · this week

const thisWeek = pin(
  'what-to-do-with-your-map-this-week',
  CLAY,
  (p, t) =>
    stickies(p, t, {
      tag: 'Between Christmas and New Year',
      lines: ['Four jobs for', 'the [quiet week]'],
      mark: YELLOW,
      cta: 'Open the map',
      notes: [
        { lines: ['Tick this', 'year’s', 'countries'], fill: '#FFE86B' },
        { lines: ['Print the', 'poster', 'for 2026'], fill: '#A8E6CF' },
        { lines: ['Send it to', 'whoever', 'came along'], fill: '#FFB3C6' },
        { lines: ['Write', 'three for', '2027'], fill: '#BDE0FE' },
      ],
      note: 'Half an hour between Christmas and New Year, and the year is on paper.',
    }),
  {
    title: '4 Jobs for the Quiet Week: Get Your Travel Year on Paper',
    description:
      'The week between Christmas and New Year is the one time nobody needs anything. Tick off this year’s countries on the free world map, download the poster PDF and print 2026, send the link to whoever came along so they can mark theirs, and write down three countries for 2027. Half an hour, no account, nothing to pay. #yearinreview #travelgoals #printables',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Four handwritten sticky notes listing jobs for the quiet week: tick the countries, print the poster, send it, write three for next year.',
    tags: ['Year in review', 'Travel goals', 'Printables'],
  },
);

// ------------------------------------------------------------------ 30 · the last map

const lastMap = pin(
  'the-last-map-of-the-year',
  MIDNIGHT,
  (p, t) =>
    postcard(p, t, {
      tag: 'The year in numbers',
      lines: ['One more', '[map] before', 'the year ends'],
      mark: YELLOW,
      cta: 'Make the poster',
      message: ['Printed the 2026 one.', 'Same frame as last year,', 'two more countries in it.', 'Keeping the old print', 'in the drawer.'],
      signoff: 'On to the next',
      stampLines: ['2026'],
      stampFill: MINT,
      postmark: ['31 DEC', 'the end'],
      address: ['Whoever', 'is next', ''],
      note: 'Print the same map each December and the frame tells you how the years went.',
    }),
  {
    title: 'Print One Last Map Before the Year Ends',
    description:
      'A small end-of-year habit: mark the countries you reached this year, download the poster PDF and print it, then swap it into the same frame and keep the old print. After a few years the drawer holds the run, two or three countries at a time. Free on WorldTripMap, no account, and the map remembers between Decembers. #yearinreview #travelposter #travelgoals',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'A handwritten postcard about printing the year’s travel map and keeping the old print, with a stamp reading 2026.',
    tags: ['Year in review', 'Travel poster', 'Travel goals'],
  },
);

// ------------------------------------------------------------------ schedule

/** Ten days, three a day: a number, something to fill in, and a fact. */
const SCHEDULE: Pin[][] = [
  [worldNumbers, printTonight, equatorPin],
  [yourReceipt, threeMaps, meridianPin],
  [whatItCosts, rankContinents, arcticPin],
  [capitalQuiz, resolutions, capricornPin],
  [canadaNumbers, newOrFavourite, plannerPin],
  [zeroSince, postcardTo2027, board2027],
  [rankCanada, printOrShare, territoriesByContinent],
  [yearAsStamps, receipt2027, continentStamps],
  [countryOrNot, whatIsLeft, linesNumbers],
  [canadaPostcard, thisWeek, lastMap],
];

await buildWeek(SCHEDULE, OUT, ONLY);
