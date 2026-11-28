/**
 * Pinterest pins, sixth week: 30 pins at 2000 × 3000, three a day for ten days.
 *
 *   npm run geo:fetch                                    (once: the Natural Earth files)
 *   npx tsx scripts/marketing/build-pins-week6.ts <out-dir> [pin-id,pin-id…]
 *
 * The look is week four's pop-kit again. New here: a ranked bar chart, a card that adds up to 195,
 * a three-country continent quiz, and gift scenes staged differently from week five's.
 *
 * Every figure on a pin comes from the site's data files or from the guide the pin links to:
 *   - countries and continents: src/data/definitions/world.ts (the UN's list of 195 and its regions)
 *   - admissions to the United Nations and the member states that ended:
 *     src/data/reference/un-membership.ts (un.org and the Dag Hammarskjöld Library)
 *   - places in the Prairies and the North: src/data/definitions/canada-places.ts
 *   - shapes: Natural Earth 5.1.2, each drawn in an equal-area projection centred on itself
 * The copy for each pin is written answer first, with its source, to pins.json.
 */
import { CANADA_PLACES } from '../../src/data/definitions/canada-places';
import { WORLD_GROUPS, WORLD_UNITS } from '../../src/data/definitions/world';
import { CANADA_CITIES } from '../../src/data/definitions/canada-cities';
import { LAND_AREA_YEAR, LAND_KM2, LARGEST_TEN, WORLD_LAND_KM2 } from '../../src/data/reference/land-area';
import { ADMISSIONS, FORMER_STATES } from '../../src/data/reference/un-membership';
import { HERITAGE_CANADA } from '../../src/data/reference/unesco-canada';
import { SAMPLES } from '../../src/data/samples';
import type { Painter } from '../../src/lib/poster/painter';
import { rotate } from '../../src/lib/poster/scene';
import type { PosterSettings } from '../../src/lib/poster/settings';
import {
  BOARD, bold, buildWeek, framed, H, hand, M, posterPng, region, roundRect, sans, SITE, W,
  type Layers, type Pin, type Rect,
} from './pin-kit';
import {
  anton, band, BAND, BERRY, BLUE, box, card, check, COBALT, CORAL, countryCentre, countryShape, drawShape, EMERALD, fitScale, geoMap, K, label,
  LAVENDER, LILAC, LIME, mapColour, MINT, NE, NIGHT, OCEAN, PEACH, perforated, PINK, rays, RED, regionMap, SALMON, SEAFOAM, shout,
  SKY, SKYBLUE, sticker, SUN, TANGERINE, TEAL, topBar, VANILLA, WARM, YELLOW, type Pop, type Shape,
} from './pop-kit';

const OUT = process.argv[2] ?? 'pins-week6';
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
const sample = (id: string) => SAMPLES.find((s) => s.id === id)!;
const former = (id: string) => FORMER_STATES.find((s) => s.id === id)!;
const admitted = (id: string) => ADMISSIONS.find((a) => a.id === id)!.date;
const longDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function pin(id: string, t: Pop, draw: (p: Painter, t: Pop) => Promise<Layers | void> | Layers | void, copy: Pin['copy']): Pin {
  return { id, theme: t, copy, draw: async (p) => (await draw(p, t)) ?? undefined };
}

// ------------------------------------------------------------------ shared pieces

const MAP_FILLS = [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH, WARM];
const fillsFor = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, MAP_FILLS[(mapColour(id) - 1) % MAP_FILLS.length]]));
const SEA = '#CDE8F6';
const SHORE = '#F1E8D4';
/** Where the footer band begins, and the lowest a pin's content may reach above it. */
const FLOOR = H - BAND - 44;

/** Text set upside down, for quiz answers. */
function upsideDown(p: Painter, lines: string[], cx: number, cy: number, fill: string, size = 18): void {
  p.group({ transform: rotate(180, cx, cy) }, () => {
    lines.forEach((line, i) => p.text(line, cx, cy + size * 0.36 + (i - (lines.length - 1) / 2) * size * 1.55, bold(size, fill, { anchor: 'middle', tracking: 50 })));
  });
}

/** The row of answers at the foot of a quiz: a tag the right way up, the answers upside down. */
function answers(p: Painter, t: Pop, lines: string[], y: number): void {
  label(p, 'Answers', M, y - 18, { fill: t.dark ? WARM : K, ink: t.dark ? K : WARM, size: 17 });
  upsideDown(p, lines, (M + 160 + W - M) / 2, y, t.ink);
}

/** A postage stamp with one shape on it. */
function stamp(p: Painter, r: Rect, n: number, shape: Shape, fill: string, tilt: number, edition: string): void {
  p.group({ transform: rotate(tilt, r.x + r.w / 2, r.y + r.h / 2) }, () => {
    p.path(perforated(r.x + 8, r.y + 9, r.w, r.h), { fill: K });
    p.path(perforated(r.x, r.y, r.w, r.h), { fill: WARM });
    const pad = 20;
    const strip = 30;
    const panel: Rect = { x: r.x + pad, y: r.y + pad, w: r.w - pad * 2, h: r.h - pad * 2 - strip };
    p.rect(panel.x, panel.y, panel.w, panel.h, { fill, stroke: K, strokeWidth: 2.5, lineJoin: 'round' });
    drawShape(p, shape, panel.x + panel.w / 2 + 10, panel.y + panel.h / 2, fitScale(shape, panel.w - 110, panel.h - 28), { shadow: 5 });
    p.circle(panel.x + 34, panel.y + 34, 22, { fill: K });
    p.text(String(n), panel.x + 34, panel.y + 45.5, anton(27, WARM, { anchor: 'middle', tracking: 0 }));
    const base = r.y + r.h - pad - 3;
    p.text('WorldTripMap Post', panel.x, base, bold(12.5, K, { tracking: 190, upper: true }));
    p.text(edition, panel.x + panel.w, base, bold(12.5, K, { tracking: 190, upper: true, anchor: 'end' }));
  });
}

interface StampQuiz {
  tag: string;
  lines: string[];
  mark: string;
  edition: string;
  shapes: Shape[];
  answers: string[];
  cta: string;
  badge: string[];
  badgeFill: string;
}

/** Six stamps, each with a shape to name, and the answers upside down at the foot. */
function stampQuiz(p: Painter, t: Pop, q: StampQuiz): void {
  rays(p, W / 2, 330, t.tint, 20);
  topBar(p, t, q.tag);
  const head = shout(p, q.lines, M, 124, 132, t.ink, { mark: q.mark, markInk: K });
  const lastW = p.measure(q.lines[q.lines.length - 1].replace(/[[\]]/g, ''), anton(head.size, K));
  sticker(p, q.badge, Math.min(W - M - 78, Math.max(M + lastW + 112, W - M - 150)), head.y - head.size * 0.42, 82, { fill: q.badgeFill, ink: K, tilt: 9 });
  const top = head.y + 58;
  const gap = 28;
  const sw = (W - M * 2 - gap) / 2;
  const sh = (1256 - top - gap * 2) / 3;
  const fills = [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH];
  const tilts = [-2.2, 1.6, 1.4, -1.8, -1.2, 2.2];
  q.shapes.forEach((shape, i) => {
    stamp(p, { x: M + (i % 2) * (sw + gap), y: top + Math.floor(i / 2) * (sh + gap), w: sw, h: sh }, i + 1, shape, fills[i], tilts[i], q.edition);
  });
  const text = q.answers.map((a, i) => `${i + 1} ${a}`);
  answers(p, t, [text.slice(0, 3).join('   ·   '), text.slice(3).join('   ·   ')], 1318);
  band(p, t, q.cta);
}

/** A sticker beside the last line of a headline, clear of the words. */
function headBadge(p: Painter, lines: string[], head: { y: number; size: number }, badge: string[], fill: string): void {
  const last = lines[lines.length - 1].replace(/[[\]]/g, '');
  const lastW = p.measure(last, anton(head.size, K));
  sticker(p, badge, Math.min(W - M - 78, Math.max(M + lastW + 112, W - M - 150)), head.y - head.size * 0.42, 84, { fill, ink: K, tilt: 9 });
}

/** A line of small ticks under a heading, for "what you get". */
function ticks(p: Painter, t: Pop, items: string[], y: number): void {
  const spec = bold(22, t.ink);
  const widths = items.map((item) => p.measure(item, spec) + 38);
  const total = widths.reduce((a, b) => a + b, 0) + (items.length - 1) * 30;
  let x = (W - total) / 2;
  items.forEach((item, i) => {
    p.circle(x + 13, y - 8, 13, { fill: t.accent });
    check(p, x + 13.5, y - 7, 15, K, 3.4);
    p.text(item, x + 36, y, spec);
    x += widths[i] + 30;
  });
}

// ------------------------------------------------------------------ gifts: a corner bow

/** A bow sitting on one corner of a frame, with two short tails. */
function cornerBow(q: Painter, cx: number, cy: number, fill: string, shade: string, tilt: number): void {
  q.group({ transform: rotate(tilt, cx, cy) }, () => {
    const style = { fill, stroke: K, strokeWidth: 3.5, lineJoin: 'round' as const };
    for (const d of [-1, 1]) {
      q.path(`M${cx + d * 4} ${cy + 6}L${cx + d * 62} ${cy + 116}L${cx + d * 34} ${cy + 100}L${cx + d * 20} ${cy + 130}L${cx - d * 8} ${cy + 18}Z`, style);
      q.path(`M${cx} ${cy}C${cx + d * 36} ${cy - 86} ${cx + d * 148} ${cy - 72} ${cx + d * 124} ${cy - 4}C${cx + d * 110} ${cy + 42} ${cx + d * 38} ${cy + 26} ${cx} ${cy}Z`, style);
      q.path(`M${cx + d * 28} ${cy - 10}C${cx + d * 50} ${cy - 48} ${cx + d * 98} ${cy - 42} ${cx + d * 92} ${cy - 8}C${cx + d * 82} ${cy + 11} ${cx + d * 45} ${cy + 7} ${cx + d * 28} ${cy - 10}Z`, { fill: shade });
    }
    q.path(roundRect(cx - 22, cy - 25, 44, 50, 13), style);
  });
}

/** A gift tag on a string, as wide as its words, hanging to the left of its hole. */
function giftTag(q: Painter, hole: [number, number], tilt: number, lines: string[], from: [number, number], size = 38): void {
  const spec = hand(size, K);
  const w = Math.max(...lines.map((line) => q.measure(line, spec))) + 96;
  const h = 40 + lines.length * size * 1.1;
  const [hx, hy] = hole;
  q.path(`M${from[0]} ${from[1]}Q${(from[0] + hx) / 2 - 10} ${(from[1] + hy) / 2 + 30} ${hx} ${hy}`, { stroke: K, strokeWidth: 2.6, lineCap: 'round' });
  q.group({ transform: rotate(tilt, hx, hy) }, () => {
    const shape = (dx: number, dy: number) =>
      `M${hx - 4 + dx} ${hy - h / 2 + dy}H${hx - w + 26 + dx}V${hy + h / 2 + dy}H${hx - 4 + dx}L${hx + 26 + dx} ${hy + h / 2 - 26 + dy}V${hy - h / 2 + 26 + dy}Z`;
    q.path(shape(6, 7), { fill: K });
    q.path(shape(0, 0), { fill: WARM, stroke: K, strokeWidth: 3.5, lineJoin: 'round' });
    q.circle(hx, hy, 8, { fill: K });
    lines.forEach((line, i) => q.text(line, hx - w + 52, hy - h / 2 + 20 + size * 0.82 + i * size * 1.1, spec));
  });
}

/** Little stars and dots scattered behind a gift, to say December without saying it. */
function sparkle(p: Painter, fill: string, seedList: [number, number, number][]): void {
  for (const [x, y, r] of seedList) {
    p.path(`M${x} ${y - r}Q${x + r * 0.22} ${y - r * 0.22} ${x + r} ${y}Q${x + r * 0.22} ${y + r * 0.22} ${x} ${y + r}Q${x - r * 0.22} ${y + r * 0.22} ${x - r} ${y}Q${x - r * 0.22} ${y - r * 0.22} ${x} ${y - r}Z`, { fill });
  }
}

interface Gift {
  tag: string;
  lines: string[];
  mark: string;
  settings: Partial<PosterSettings>;
  map: 'world' | 'canada';
  sampleId: string;
  posterW: number;
  frame: string;
  bow: [fill: string, shade: string];
  tagLines: string[];
  /** Where the tag's hole sits on the frame, as fractions of its width and height. */
  tagAt?: [number, number];
  /** Which corner the bow sits on. Default: top right. */
  bowAt?: 'top-right' | 'top-left' | 'bottom-right';
  badge: string[];
  badgeFill: string;
  design: string;
  points: string[];
  cta: string;
}

/** A framed poster tipped a little, with a bow on its top corner and a tag on a string. */
async function giftPin(p: Painter, t: Pop, g: Gift): Promise<Layers> {
  rays(p, W / 2, 860, t.tint, 22);
  topBar(p, t, g.tag);
  const head = shout(p, g.lines, M, 124, 124, t.ink, { mark: g.mark, markInk: K });
  const s = sample(g.sampleId);
  const poster = await posterPng(g.settings, g.map, s.visited, [], g.posterW);
  const frameW = 14;
  const mat = 34;
  const ow = poster.w + (frameW + mat) * 2;
  const oh = poster.h + (frameW + mat) * 2;
  const top = head.y + 70;
  const room = FLOOR - 112 - top;
  const fy = top + Math.max(0, (room - oh) / 2);
  const fx = (W - ow) / 2;
  sparkle(p, t.accent, [
    [M + 24, fy + 40, 26], [W - M - 40, fy + oh - 120, 30], [M + 58, fy + oh - 40, 18],
    [W - M - 22, fy + 150, 20], [W / 2 - 300, fy - 26, 16], [W / 2 + 280, fy + oh + 20, 22],
  ]);
  const overlays = await framed(poster, fx, fy, g.frame, frameW, mat);
  const noteY = fy + oh + 50;
  p.text(`${g.design} design, shown with sample data`, W / 2, noteY, sans(19, t.soft, { anchor: 'middle' }));
  ticks(p, t, g.points, noteY + 58);
  band(p, t, g.cta);
  return {
    overlays,
    over: (q) => {
      const corner = g.bowAt ?? 'top-right';
      const bx = corner === 'top-left' ? fx + 44 : fx + ow - 44;
      const by = corner === 'bottom-right' ? fy + oh - 150 : fy + 30;
      cornerBow(q, bx, by, g.bow[0], g.bow[1], corner === 'top-left' ? -16 : 16);
      sticker(q, g.badge, corner === 'top-left' ? fx + ow - 18 : fx + 18, fy + oh - 52, 80, { fill: g.badgeFill, ink: K, tilt: -8 });
      const [tx, ty] = g.tagAt ?? [0.94, 0.66];
      giftTag(q, [fx + ow * tx, fy + oh * ty], -4, g.tagLines, [bx + (corner === 'top-left' ? 40 : -52), by + 28], 33);
    },
  };
}

// ------------------------------------------------------------------ a timeline

interface Timeline {
  tag: string;
  lines: string[];
  mark: string;
  rows: { big: string; small: string }[];
  note: string;
  badge: string[];
  badgeFill: string;
  cta: string;
}

/** A ladder of dated rows, newest at the top. */
function timeline(p: Painter, t: Pop, l: Timeline): void {
  rays(p, W / 2, 300, t.tint, 20);
  topBar(p, t, l.tag);
  const head = shout(p, l.lines, M, 124, 124, t.ink, { mark: l.mark, markInk: K });
  headBadge(p, l.lines, head, l.badge, l.badgeFill);
  const top = head.y + 86;
  const bottom = FLOOR - 56;
  const rowH = (bottom - top) / l.rows.length;
  const railX = M + 42;
  p.line(railX, top + 6, railX, bottom - rowH + 12, { stroke: t.ink, strokeWidth: 5, strokeOpacity: 0.35, lineCap: 'round' });
  l.rows.forEach((row, i) => {
    const y = top + i * rowH;
    p.circle(railX, y + 10, i === 0 ? 20 : 13, { fill: i === 0 ? t.accent : t.paper, stroke: t.ink, strokeWidth: 5 });
    p.text(row.big, railX + 52, y + 26, anton(i === 0 ? 62 : 52, t.ink));
    p.text(row.small, W - M, y + 24, bold(i === 0 ? 34 : 30, i === 0 ? t.accent : t.soft, { anchor: 'end' }));
  });
  p.text(l.note, W / 2, bottom + 30, sans(21, t.soft, { anchor: 'middle' }));
  band(p, t, l.cta);
}

// ------------------------------------------------------------------ then and now

interface ThenNow {
  tag: string;
  lines: string[];
  mark: string;
  /** The state that ended, struck through, with the year its seat ended. */
  then: string;
  year: number;
  /** The countries that stand there now. */
  ids: string[];
  centre: [number, number];
  view: [number, number, number, number];
  cols: number;
  note: string;
  cta: string;
}

/** A struck-out name, an arrow, a map of what stands there now, and the names to tick. */
function thenNow(p: Painter, t: Pop, n: ThenNow): void {
  topBar(p, t, n.tag);
  const head = shout(p, n.lines, M, 124, 118, t.ink, { mark: n.mark, markInk: K });
  // The old name, crossed out.
  const plate: Rect = { x: M, y: head.y + 42, w: W - M * 2, h: 118 };
  card(p, plate, { fill: WARM, shadow: 9 });
  const spec = p.fit(n.then, anton(54, K), plate.w - 190, 26);
  const nameW = p.measure(n.then, spec);
  p.text(n.then, plate.x + 34, plate.y + 76, spec);
  p.line(plate.x + 26, plate.y + 60, plate.x + 42 + nameW, plate.y + 60, { stroke: RED, strokeWidth: 9, lineCap: 'round' });
  p.text(String(n.year), plate.x + plate.w - 30, plate.y + 76, anton(54, RED, { anchor: 'end' }));
  // The map of what stands there now.
  const fills = fillsFor(n.ids);
  const mapTop = plate.y + plate.h + 26;
  const rows = Math.ceil(n.ids.length / n.cols);
  const listH = rows * 44 + 44;
  const mapR: Rect = { x: M, y: mapTop, w: W - M * 2, h: FLOOR - 30 - listH - mapTop };
  card(p, mapR, { fill: SEA, radius: 6, shadow: 11 });
  const inner: Rect = { x: mapR.x + 3, y: mapR.y + 3, w: mapR.w - 6, h: mapR.h - 6 };
  const placed = regionMap(p, inner, { centre: n.centre, view: n.view, fills, base: SHORE });
  for (const id of n.ids) {
    const s = countryShape(id, 40);
    if (Math.max(s.w, s.h) * placed.scale >= 9) continue;
    const [x, y] = placed.at(...countryCentre(id));
    if (x > inner.x + 10 && x < inner.x + inner.w - 10 && y > inner.y + 10 && y < inner.y + inner.h - 10) p.circle(x, y, 5.5, { fill: fills[id], stroke: K, strokeWidth: 1.6 });
  }
  p.path(roundRect(mapR.x, mapR.y, mapR.w, mapR.h, 6), { stroke: K, strokeWidth: 4, lineJoin: 'round' });
  // The names, with a box each.
  const listTop = mapR.y + mapR.h + 24;
  const colW = (W - M * 2) / n.cols;
  n.ids.forEach((id, i) => {
    const x = M + (i % n.cols) * colW;
    const y = listTop + Math.floor(i / n.cols) * 44;
    box(p, x, y, 26, t.dark ? WARM : '#FFFFFF');
    p.text(name(id), x + 38, y + 22, p.fit(name(id), bold(27, t.ink), colW - 54, 17));
  });
  p.text(n.note, W / 2, FLOOR + 4, sans(21, t.soft, { anchor: 'middle' }));
  band(p, t, n.cta);
}

// ------------------------------------------------------------------ tiles

interface Tiles {
  tag: string;
  lines: string[];
  mark: string;
  tiles: { big: string; small: string }[];
  cols: number;
  /** How tall a tile may be against its width. Default: square. */
  ratio?: number;
  fills: string[];
  note?: string;
  badge?: { lines: string[]; fill: string };
  cta: string;
}

/** A grid of cards, each with one big word and a caption. */
function tileGrid(p: Painter, t: Pop, g: Tiles): void {
  rays(p, W / 2, 320, t.tint, 20);
  topBar(p, t, g.tag);
  const head = shout(p, g.lines, M, 124, 126, t.ink, { mark: g.mark, markInk: K });
  if (g.badge) headBadge(p, g.lines, head, g.badge.lines, g.badge.fill);
  const top = head.y + 80;
  const bottom = FLOOR - (g.note ? 54 : 0);
  const gap = 22;
  const rows = Math.ceil(g.tiles.length / g.cols);
  const tw = (W - M * 2 - gap * (g.cols - 1)) / g.cols;
  // A tile never grows taller than it is wide: three big letters should not run the page's length.
  const th = Math.min((bottom - top - gap * (rows - 1)) / rows, tw * (g.ratio ?? 1));
  const blockH = th * rows + gap * (rows - 1);
  const topY = top + Math.max(0, (bottom - top - blockH) / 2);
  g.tiles.forEach((tile, i) => {
    const x = M + (i % g.cols) * (tw + gap);
    const y = topY + Math.floor(i / g.cols) * (th + gap);
    const tilt = [-1.6, 1.4, -1.1, 1.8, 1.2, -1.9][i % 6];
    p.group({ transform: rotate(tilt, x + tw / 2, y + th / 2) }, () => {
      card(p, { x, y, w: tw, h: th }, { fill: g.fills[i % g.fills.length], shadow: 10 });
      const big = p.fit(tile.big, anton(th * 0.46, K, { anchor: 'middle' }), tw - 34, 24);
      p.text(tile.big, x + tw / 2, y + th * 0.52, big);
      p.text(tile.small, x + tw / 2, y + th - 26, bold(Math.min(23, th * 0.17), K, { anchor: 'middle' }));
    });
  });
  if (g.note) p.text(g.note, W / 2, FLOOR + 10, sans(21, t.soft, { anchor: 'middle' }));
  band(p, t, g.cta);
}

// ------------------------------------------------------------------ rows with a count

interface CountRows {
  tag: string;
  lines: string[];
  mark: string;
  rows: { left: string; right: string; strike?: boolean }[];
  total?: { left: string; right: string };
  note: string;
  badge?: { lines: string[]; fill: string };
  cta: string;
}

/** A card of rows, each a name and a number, with an optional total at the foot. */
function countRows(p: Painter, t: Pop, c: CountRows): void {
  topBar(p, t, c.tag);
  const head = shout(p, c.lines, M, 124, 122, t.ink, { mark: c.mark, markInk: K });
  if (c.badge) headBadge(p, c.lines, head, c.badge.lines, c.badge.fill);
  const top = head.y + 76;
  const r: Rect = { x: M, y: top, w: W - M * 2, h: FLOOR - 50 - top };
  card(p, r, { shadow: 12 });
  const all = c.total ? c.rows.length + 1 : c.rows.length;
  const rowH = (r.h - 44) / all;
  c.rows.forEach((row, i) => {
    const y = r.y + 22 + i * rowH + rowH / 2;
    const spec = p.fit(row.left, bold(29, K), r.w - 190, 18);
    p.text(row.left, r.x + 30, y + 10, spec);
    if (row.strike) p.line(r.x + 26, y + 1, r.x + 34 + p.measure(row.left, spec), y + 1, { stroke: RED, strokeWidth: 5, lineCap: 'round' });
    p.text(row.right, r.x + r.w - 30, y + 10, anton(38, RED, { anchor: 'end' }));
    if (i < all - 1) p.line(r.x + 26, y + rowH / 2, r.x + r.w - 26, y + rowH / 2, { stroke: K, strokeWidth: 1.6, strokeOpacity: 0.16 });
  });
  if (c.total) {
    const y = r.y + 22 + c.rows.length * rowH + rowH / 2;
    p.rect(r.x + 14, y - rowH / 2 + 6, r.w - 28, rowH - 12, { fill: K });
    p.text(c.total.left, r.x + 36, y + 12, anton(34, WARM));
    p.text(c.total.right, r.x + r.w - 36, y + 12, anton(44, YELLOW, { anchor: 'end' }));
  }
  p.text(c.note, W / 2, FLOOR - 12, sans(21, t.soft, { anchor: 'middle' }));
  band(p, t, c.cta);
}

// ------------------------------------------------------------------ a list of places on a map

interface Places {
  tag: string;
  lines: string[];
  mark: string;
  /** Province ids, in the order their columns appear. */
  provinces: { id: string; label: string; fill: string }[];
  centre: [number, number];
  view: [number, number, number, number];
  note: string;
  badge: { lines: string[]; fill: string };
  cta: string;
}

const placesIn = (id: string) => CANADA_PLACES.places.filter((place) => place.within === id).map((place) => place.name);

/** A map of the provinces above, their places in columns below. */
function placesPin(p: Painter, t: Pop, pl: Places): void {
  topBar(p, t, pl.tag);
  const head = shout(p, pl.lines, M, 124, 120, t.ink, { mark: pl.mark, markInk: K });
  const fills = Object.fromEntries(pl.provinces.map((prov) => [prov.id, prov.fill]));
  const mapR: Rect = { x: M, y: head.y + 44, w: W - M * 2, h: 430 };
  card(p, mapR, { fill: SEA, radius: 6, shadow: 11 });
  geoMap(p, { x: mapR.x + 3, y: mapR.y + 3, w: mapR.w - 6, h: mapR.h - 6 }, {
    centre: pl.centre,
    view: pl.view,
    layers: [
      { features: NE.countries, fill: () => SHORE },
      { features: NE.provinces, fill: (f) => (fills[f.properties.iso_3166_2] ? null : SHORE), stroke: '#CFC3A8', strokeWidth: 1.2 },
      { features: NE.provinces, fill: (f) => fills[f.properties.iso_3166_2] ?? null, stroke: K, strokeWidth: 1.4 },
    ],
  });
  p.path(roundRect(mapR.x, mapR.y, mapR.w, mapR.h, 6), { stroke: K, strokeWidth: 4, lineJoin: 'round' });
  sticker(p, pl.badge.lines, mapR.x + mapR.w - 76, mapR.y + 70, 80, { fill: pl.badge.fill, ink: K, tilt: 9 });
  // One column per province, all sharing a row height so the rows line up.
  const listR: Rect = { x: M, y: mapR.y + mapR.h + 24, w: W - M * 2, h: FLOOR - 36 - (mapR.y + mapR.h + 24) };
  card(p, listR, { shadow: 12 });
  const colW = listR.w / pl.provinces.length;
  const most = Math.max(...pl.provinces.map((prov) => placesIn(prov.id).length));
  const rowH = Math.min(40, (listR.h - 92) / most);
  pl.provinces.forEach((prov, i) => {
    const x = listR.x + 28 + i * colW;
    p.rect(x, listR.y + 26, 16, 16, { fill: prov.fill, stroke: K, strokeWidth: 2.5 });
    p.text(prov.label, x + 26, listR.y + 40, anton(30, K));
    placesIn(prov.id).forEach((place, k) => {
      const y = listR.y + 78 + k * rowH;
      box(p, x, y, 20);
      p.text(place, x + 30, y + 17, p.fit(place, bold(20, K), colW - 72, 13));
    });
  });
  p.text(pl.note, W / 2, FLOOR + 2, sans(21, t.soft, { anchor: 'middle' }));
  band(p, t, pl.cta);
}

// ------------------------------------------------------------------ new layouts

const fmtKm = (n: number) => `${n.toLocaleString('en-GB')} km²`;
const share = (n: number) => `${((n / WORLD_LAND_KM2) * 100).toFixed(1)}%`;

interface Ranking {
  tag: string;
  lines: string[];
  mark: string;
  rows: { name: string; value: number; label: string }[];
  foot: string;
  note: string;
  badge: string[];
  badgeFill: string;
  cta: string;
}

/** A ranked bar for each row, longest at the top. */
function ranking(p: Painter, t: Pop, r: Ranking): void {
  topBar(p, t, r.tag);
  const head = shout(p, r.lines, M, 124, 122, t.ink, { mark: r.mark, markInk: K });
  headBadge(p, r.lines, head, r.badge, r.badgeFill);
  const top = head.y + 72;
  const bottom = FLOOR - 70;
  const rowH = (bottom - top) / r.rows.length;
  const most = Math.max(...r.rows.map((row) => row.value));
  const left = M + 46;
  const barW = W - M - 30 - left;
  r.rows.forEach((row, i) => {
    const y = top + i * rowH;
    const w = Math.max(60, (row.value / most) * barW);
    p.text(String(i + 1), M, y + rowH * 0.62, anton(32, t.soft));
    p.path(roundRect(left + 6, y + 9, w, rowH - 18, 7), { fill: K });
    p.path(roundRect(left, y + 3, w, rowH - 18, 7), { fill: i === 0 ? t.accent : MAP_FILLS[i % MAP_FILLS.length], stroke: K, strokeWidth: 3 });
    const nameSpec = p.fit(row.name, anton(Math.min(34, rowH * 0.5), K), w - 30, 17);
    p.text(row.name, left + 16, y + rowH * 0.52, nameSpec);
    const label = p.fit(row.label, bold(22, w > barW * 0.55 ? K : t.ink), Math.max(150, W - M - (left + w) - 14), 15);
    if (w > barW * 0.55) p.text(row.label, left + w - 16, y + rowH * 0.52, { ...label, anchor: 'end' });
    else p.text(row.label, left + w + 14, y + rowH * 0.52, label);
  });
  p.text(r.foot, W / 2, bottom + 34, bold(27, t.ink, { anchor: 'middle' }));
  p.text(r.note, W / 2, FLOOR + 8, sans(20, t.soft, { anchor: 'middle' }));
  band(p, t, r.cta);
}

interface SumCard {
  tag: string;
  lines: string[];
  mark: string;
  parts: { big: string; small: string; fill: string }[];
  total: { big: string; small: string };
  note: string;
  cta: string;
}

/** Numbers that add up, as cards with plus signs between them and the total below. */
function sumCard(p: Painter, t: Pop, s: SumCard): void {
  rays(p, W / 2, 330, t.tint, 20);
  topBar(p, t, s.tag);
  const head = shout(p, s.lines, M, 124, 126, t.ink, { mark: s.mark, markInk: K });
  const top = head.y + 86;
  const gap = 26;
  const cw = (W - M * 2 - gap * (s.parts.length - 1)) / s.parts.length;
  const room = FLOOR - 40 - top;
  const ch = Math.min(360, room * 0.44);
  s.parts.forEach((part, i) => {
    const x = M + i * (cw + gap);
    const tilt = i % 2 === 0 ? -1.6 : 1.5;
    p.group({ transform: rotate(tilt, x + cw / 2, top + ch / 2) }, () => {
      card(p, { x, y: top, w: cw, h: ch }, { fill: part.fill, shadow: 11 });
      p.text(part.big, x + cw / 2, top + 150, p.fit(part.big, anton(108, K, { anchor: 'middle' }), cw - 30, 48));
      p.wrap(part.small, bold(23, K), cw - 34, 3).forEach((line, k) => p.text(line, x + cw / 2, top + 198 + k * 30, bold(23, K, { anchor: 'middle' })));
    });
    if (i < s.parts.length - 1) p.text('+', x + cw + gap / 2, top + ch / 2 + 22, anton(64, t.ink, { anchor: 'middle' }));
  });
  // The total, on a band of its own.
  const ty = top + ch + room * 0.1;
  const th = Math.min(360, room * 0.46);
  card(p, { x: M, y: ty, w: W - M * 2, h: th }, { fill: K, shadow: 12 });
  p.text(s.total.big, W / 2, ty + th * 0.56, anton(Math.min(150, th * 0.72), YELLOW, { anchor: 'middle' }));
  p.text(s.total.small, W / 2, ty + th - 34, bold(26, WARM, { anchor: 'middle' }));
  p.text(s.note, W / 2, FLOOR + 12, sans(20, t.soft, { anchor: 'middle' }));
  band(p, t, s.cta);
}

interface FactCard {
  tag: string;
  lines: string[];
  mark: string;
  big: string;
  caption: string;
  rows: { left: string; right: string }[];
  note: string;
  badge: string[];
  badgeFill: string;
  cta: string;
}

/** One number the size of the page, with the supporting rows under it. */
function factCard(p: Painter, t: Pop, f: FactCard): void {
  rays(p, W / 2, 620, t.tint, 22);
  topBar(p, t, f.tag);
  const head = shout(p, f.lines, M, 124, 120, t.ink, { mark: f.mark, markInk: K });
  headBadge(p, f.lines, head, f.badge, f.badgeFill);
  const top = head.y + 64;
  const hero: Rect = { x: M, y: top, w: W - M * 2, h: 330 };
  card(p, hero, { fill: WARM, shadow: 13 });
  p.text(f.big, W / 2, hero.y + 222, p.fit(f.big, anton(230, K, { anchor: 'middle' }), hero.w - 60, 90));
  p.text(f.caption, W / 2, hero.y + 284, bold(28, RED, { anchor: 'middle' }));
  const listTop = hero.y + hero.h + 30;
  const r: Rect = { x: M, y: listTop, w: W - M * 2, h: FLOOR - 46 - listTop };
  card(p, r, { fill: t.tint, shadow: 10 });
  const rowH = (r.h - 36) / f.rows.length;
  f.rows.forEach((row, i) => {
    const y = r.y + 18 + i * rowH + rowH / 2;
    p.text(row.left, r.x + 30, y + 10, p.fit(row.left, bold(28, t.ink), r.w - 240, 18));
    p.text(row.right, r.x + r.w - 30, y + 10, anton(34, t.ink, { anchor: 'end' }));
    if (i < f.rows.length - 1) p.line(r.x + 26, y + rowH / 2, r.x + r.w - 26, y + rowH / 2, { stroke: t.ink, strokeWidth: 1.6, strokeOpacity: 0.18 });
  });
  p.text(f.note, W / 2, FLOOR + 6, sans(20, t.soft, { anchor: 'middle' }));
  band(p, t, f.cta);
}

interface GroupQuiz {
  tag: string;
  lines: string[];
  mark: string;
  rounds: { clues: string[]; answer: string }[];
  cta: string;
  badge: string[];
  badgeFill: string;
  note: string;
}

/** Six cards of three clues each, answers upside down at the foot. */
function groupQuiz(p: Painter, t: Pop, q: GroupQuiz): void {
  topBar(p, t, q.tag);
  const head = shout(p, q.lines, M, 124, 122, t.ink, { mark: q.mark, markInk: K });
  headBadge(p, q.lines, head, q.badge, q.badgeFill);
  const top = head.y + 66;
  const gap = 22;
  const cw = (W - M * 2 - gap) / 2;
  const rows = Math.ceil(q.rounds.length / 2);
  const ch = (1232 - top - gap * (rows - 1)) / rows;
  const lineH = (ch - 104) / 3;
  const clueSize = Math.min(44, lineH * 0.82);
  q.rounds.forEach((round, i) => {
    const x = M + (i % 2) * (cw + gap);
    const y = top + Math.floor(i / 2) * (ch + gap);
    const tilt = [-1.5, 1.3, 1.1, -1.7, -1.1, 1.6][i % 6];
    p.group({ transform: rotate(tilt, x + cw / 2, y + ch / 2) }, () => {
      card(p, { x, y, w: cw, h: ch }, { fill: MAP_FILLS[i % MAP_FILLS.length], shadow: 10 });
      p.circle(x + 40, y + 42, 24, { fill: K });
      p.text(String(i + 1), x + 40, y + 53, anton(30, WARM, { anchor: 'middle', tracking: 0 }));
      round.clues.forEach((clue, k) => {
        const ty = y + 96 + lineH * (k + 0.74);
        p.text(clue, x + cw / 2, ty, p.fit(clue, anton(clueSize, K, { anchor: 'middle' }), cw - 34, 20));
      });
    });
  });
  answers(p, t, [q.rounds.slice(0, 3).map((r, i) => `${i + 1} ${r.answer}`).join('   ·   '), q.rounds.slice(3).map((r, i) => `${i + 4} ${r.answer}`).join('   ·   ')], 1300);
  p.text(q.note, W / 2, FLOOR + 22, sans(19, t.soft, { anchor: 'middle' }));
  band(p, t, q.cta);
}

interface TickList {
  tag: string;
  lines: string[];
  mark: string;
  /** Headed groups of items, each with a box to tick. */
  groups: { head: string; items: string[] }[];
  cols: number;
  note: string;
  badge: { lines: string[]; fill: string };
  cta: string;
}

/** A long list with tick boxes, in columns, under headings. */
function tickList(p: Painter, t: Pop, l: TickList): void {
  topBar(p, t, l.tag);
  const head = shout(p, l.lines, M, 124, 120, t.ink, { mark: l.mark, markInk: K });
  headBadge(p, l.lines, head, l.badge.lines, l.badge.fill);
  const top = head.y + 64;
  const r: Rect = { x: M, y: top, w: W - M * 2, h: FLOOR - 46 - top };
  card(p, r, { shadow: 12 });
  // Groups are packed into columns whole, so a heading never ends up in another column from its list.
  const total = l.groups.reduce((n, g) => n + (g.head ? 1 : 0) + g.items.length, 0);
  const perCol = Math.ceil(total / l.cols);
  const columns: { text: string; head: boolean }[][] = [[]];
  for (const group of l.groups) {
    const block = [...(group.head ? [{ text: group.head, head: true }] : []), ...group.items.map((text) => ({ text, head: false }))];
    const current = columns[columns.length - 1];
    if (current.length && current.length + block.length > perCol && columns.length < l.cols) columns.push([]);
    columns[columns.length - 1].push(...block);
  }
  const tallest = Math.max(...columns.map((c) => c.length));
  const colW = (r.w - 52) / l.cols;
  const rowH = Math.min(54, (r.h - 56) / tallest);
  columns.forEach((col, c) => {
    col.forEach((line, i) => {
      const x = r.x + 26 + c * colW;
      const y = r.y + 30 + i * rowH;
      if (line.head) {
        p.text(line.text, x, y + rowH * 0.72, p.fit(line.text, anton(Math.min(27, rowH * 0.78), RED), colW - 24, 15));
      } else {
        box(p, x + 2, y + rowH * 0.18, rowH * 0.52);
        p.text(line.text, x + rowH * 0.52 + 14, y + rowH * 0.68, p.fit(line.text, bold(Math.min(22, rowH * 0.56), K), colW - rowH * 0.52 - 34, 12));
      }
    });
  });
  p.text(l.note, W / 2, FLOOR + 6, sans(20, t.soft, { anchor: 'middle' }));
  band(p, t, l.cta);
}

interface TwoUp {
  tag: string;
  lines: string[];
  mark: string;
  left: { label: string; settings: Partial<PosterSettings>; frame: string; sampleId: string; lines: string[] };
  right: { label: string; settings: Partial<PosterSettings>; frame: string; sampleId: string; lines: string[] };
  map: 'world' | 'canada';
  note: string;
  points: string[];
  cta: string;
}

/** Two framed posters side by side, each labelled. */
async function twoUp(p: Painter, t: Pop, u: TwoUp): Promise<Layers> {
  topBar(p, t, u.tag);
  const head = shout(p, u.lines, M, 124, 122, t.ink, { mark: u.mark, markInk: K });
  const gap = 22;
  const cellW = (W - M * 2 - gap) / 2;
  const posterW = cellW - 30;
  const overlays = [];
  const top = head.y + 74;
  for (const [i, side] of [u.left, u.right].entries()) {
    const poster = await posterPng({ ...side.settings, format: 'print-wide' }, u.map, sample(side.sampleId).visited, [], posterW);
    const frameW = 12;
    const mat = 22;
    const ow = poster.w + (frameW + mat) * 2;
    const oh = poster.h + (frameW + mat) * 2;
    const x = M + i * (cellW + gap) + (cellW - ow) / 2;
    overlays.push(...(await framed(poster, x, top, side.frame, frameW, mat)));
    p.text(side.label, x + ow / 2, top + oh + 58, p.fit(side.label, anton(42, t.ink, { anchor: 'middle' }), cellW - 10, 24));
    // Why you would pick this one, in the space under the frame.
    side.lines.forEach((line, k) => {
      const y = top + oh + 118 + k * 74;
      p.circle(M + i * (cellW + gap) + 26, y - 9, 15, { fill: t.accent, stroke: K, strokeWidth: 3 });
      check(p, M + i * (cellW + gap) + 26.5, y - 8, 17, K, 3.4);
      p.wrap(line, bold(25, t.ink), cellW - 60, 2).forEach((part, j) => p.text(part, M + i * (cellW + gap) + 52, y + j * 32, bold(25, t.ink)));
    });
  }
  ticks(p, t, u.points, FLOOR - 16);
  p.text(u.note, W / 2, FLOOR + 22, sans(20, t.soft, { anchor: 'middle' }));
  band(p, t, u.cta);
  return { overlays };
}

// ------------------------------------------------------------------ 1 · the ten largest

const largestTen = pin(
  'the-10-largest-countries-in-the-world',
  OCEAN,
  (p, t) => {
    const rows = LARGEST_TEN.map((id) => ({ name: name(id), value: LAND_KM2[id], label: fmtKm(LAND_KM2[id]) }));
    const sum = LARGEST_TEN.reduce((n, id) => n + LAND_KM2[id], 0);
    ranking(p, t, {
      tag: 'Travel facts · land area',
      lines: ['The 10 largest', 'countries in', 'the [world]'],
      mark: YELLOW,
      rows,
      foot: `Together: ${share(sum)} of the world’s land.`,
      note: `Land area, World Bank, ${LAND_AREA_YEAR}. Land only: lakes and rivers are not counted.`,
      badge: ['Been to', 'how many?'],
      badgeFill: YELLOW,
      cta: 'Count your countries',
    });
  },
  {
    title: 'The 10 Largest Countries in the World by Land Area',
    description:
      'Russia is the largest country in the world at 16,376,870 km², more than twice the next one. Then China (9,388,210), the United States (9,147,420), Canada (8,788,700), Brazil (8,358,140), Australia (7,692,020), India (2,973,190), Argentina (2,736,690), Kazakhstan (2,699,700) and Algeria (2,381,740). Those ten are 54.4% of the world’s land between them. Source: World Bank, 2022. #geography #travelfacts #worldmap',
    link: `${SITE}/guides/what-percentage-of-the-world-have-you-visited/`,
    board: BOARDS.geography,
    alt: 'A ranked bar chart of the ten largest countries in the world by land area, from Russia at 16,376,870 square kilometres down to Algeria.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 2 · why 195

const why195 = pin(
  'why-are-there-195-countries',
  COBALT,
  (p, t) =>
    sumCard(p, t, {
      tag: 'Travel facts · the count',
      lines: ['Why [195]', 'countries?'],
      mark: YELLOW,
      parts: [
        { big: '193', small: 'member states of the United Nations', fill: YELLOW },
        { big: '2', small: 'permanent observers: Vatican City and Palestine', fill: SALMON },
      ],
      total: { big: '195', small: 'THE NUMBER MOST TRAVEL MAPS COUNT OUT OF' },
      note: 'Source: United Nations. The 42 territories, such as Greenland, are counted separately.',
      cta: 'See all 195',
    }),
  {
    title: 'Why Are There 195 Countries? The 193 + 2 That Make the Number',
    description:
      'The 195 is not an official list, it is a sum: the 193 member states of the United Nations plus its two permanent observer states, Vatican City and Palestine. Places with their own ISO code but no seat, such as Greenland, Puerto Rico and Hong Kong, are the 42 territories and are counted on a line of their own. That is why two travel apps can give you different totals. #geography #travelfacts #countries',
    link: `${SITE}/guides/how-many-countries-are-there/`,
    board: BOARDS.geography,
    alt: 'A card showing 193 United Nations member states plus 2 permanent observers, Vatican City and Palestine, adding up to 195 countries.',
    tags: ['Geography', 'Travel facts', 'Countries'],
  },
);

// ------------------------------------------------------------------ 3 · for a sister

const giftSister = pin(
  'christmas-gift-for-a-sister-who-travels',
  BERRY,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For the sister', 'who is always', '[away]'],
      mark: YELLOW,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Wherever She Goes', name: 'Sample traveller', dates: '2015–2026', accent: 'teal' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 630,
      frame: '#2B2622',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['To: my sister', 'the one with the stamps'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['Her countries', 'Her years', 'Print-ready PDF'],
      cta: 'Make her map',
    }),
  {
    title: 'Christmas Gift for a Sister Who Travels: A Map of Everywhere She’s Been',
    description:
      'A Christmas gift for the sister who is always somewhere else: a poster of every country she has been to, with her own title and the years underneath. Colour in her countries on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and it takes a few minutes if you know her trips. #christmasgifts #giftsforher #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Wherever She Goes with a yellow bow on the corner and a tag reading To: my sister.',
    tags: ['Christmas gifts', 'Gifts for her', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 4 · island shapes

const islandQuiz = pin(
  'guess-the-island-country-by-its-shape',
  SEAFOAM,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · islands',
      lines: ['Guess the island', 'country by its', '[shape]'],
      mark: RED,
      edition: 'Islands',
      shapes: [countryShape('ISL'), countryShape('CUB'), countryShape('IRL'), countryShape('JAM'), countryShape('CYP'), countryShape('IDN', 8)],
      answers: ['Iceland', 'Cuba', 'Ireland', 'Jamaica', 'Cyprus', 'Indonesia'],
      cta: 'Map your countries',
      badge: ['All 6', 'right?'],
      badgeFill: YELLOW,
    }),
  {
    title: 'Guess the Island Country by Its Shape (Quiz, 6 Outlines)',
    description:
      'Six island countries drawn as outlines: can you name them all? The answers are upside down at the bottom: Iceland, Cuba, Ireland, Jamaica, Cyprus and Indonesia. Every shape comes from Natural Earth map data in an equal-area projection centred on the country itself, so the proportions are true and nothing is stretched. #geographyquiz #mapquiz #islands',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps showing the outlines of Iceland, Cuba, Ireland, Jamaica, Cyprus and Indonesia to name.',
    tags: ['Geography quiz', 'Trivia', 'Islands'],
  },
);

// ------------------------------------------------------------------ 5 · the 42 territories

const TERRITORIES = WORLD_UNITS.filter((u) => u.status === 'territory');
const sovereignGroups = () => {
  const by = new Map<string, string[]>();
  for (const t of TERRITORIES) by.set(t.sovereign ?? '', [...(by.get(t.sovereign ?? '') ?? []), t.name]);
  return [...by]
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([id, items]) => ({ head: id ? `${name(id)} (${items.length})` : `On their own (${items.length})`, items }));
};

const territories = pin(
  'the-42-territories-checklist',
  LAVENDER,
  (p, t) =>
    tickList(p, t, {
      tag: 'Travel checklist',
      lines: ['The 42 places', 'that are not', '[countries]'],
      mark: YELLOW,
      groups: sovereignGroups(),
      cols: 3,
      note: 'Each has its own ISO code but no seat at the United Nations. Count them on a line of their own.',
      badge: { lines: ['Tick', 'yours'], fill: RED },
      cta: 'See what counts',
    }),
  {
    title: 'The 42 Territories Checklist: Greenland, Puerto Rico, Hong Kong and More',
    description:
      'Forty-two places on the world map are not among the 195 countries: they have their own ISO code but no seat at the United Nations. The United Kingdom is responsible for 14 of them, France for 7, the United States for 5, the Netherlands for 3, and four stand on their own. Greenland, Puerto Rico, Hong Kong, Bermuda and the Falklands are all on the list. Count them separately from your country total. #travelfacts #geography #travelchecklist',
    link: `${SITE}/guides/what-counts-as-a-country/`,
    board: BOARDS.checklists,
    alt: 'A checklist of the 42 territories on the world map, grouped by the state responsible: the United Kingdom, France, the United States and the rest.',
    tags: ['Travel facts', 'Geography', 'Travel checklist'],
  },
);

// ------------------------------------------------------------------ 6 · a friend abroad

const giftAbroad = pin(
  'gift-for-a-friend-who-lives-abroad',
  TEAL,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the friend', 'who [moved away]'],
      mark: YELLOW,
      settings: { template: 'modern-cartographer', format: 'print-wide', title: 'Home Is a Moving Target', name: 'Sample traveller', dates: '2009–2026', accent: 'cobalt' },
      map: 'world',
      sampleId: 'world-midnight-atlas',
      posterW: 630,
      frame: '#3A3A3C',
      bow: [RED, '#D63C20'],
      tagLines: ['Wherever you land,', 'we are on this map'],
      badge: ['Ready', 'to frame'],
      badgeFill: YELLOW,
      design: 'Modern Cartographer',
      points: ['Every country lived in', 'Their own title', 'Print-ready PDF'],
      cta: 'Make their map',
      bowAt: 'top-left',
    }),
  {
    title: 'Gift for a Friend Who Lives Abroad: A Map of Everywhere They’ve Been',
    description:
      'A gift for the friend who keeps moving: a poster of every country they have lived in or travelled to, with a title of your own and the years underneath. Mark the countries on WorldTripMap, pick one of four designs and download a print-ready PDF they can print wherever they are. Free to make, no sign-up, and the file travels by email. #giftideas #expatlife #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed light world map poster titled Home Is a Moving Target with a red bow on the top left corner and a handwritten tag.',
    tags: ['Travel gifts', 'Gift ideas', 'Expat'],
  },
);

// ------------------------------------------------------------------ 7 · Czechoslovakia

const czechoslovakia = pin(
  'czechoslovakia-is-now-2-countries',
  TANGERINE,
  (p, t) =>
    thenNow(p, t, {
      tag: 'Countries that no longer exist',
      lines: ['Czechoslovakia', 'is now [2 countries]'],
      mark: YELLOW,
      then: 'Czechoslovakia',
      year: 1992,
      ids: former('czechoslovakia').today,
      centre: [17.5, 49.3],
      view: [11.5, 47.4, 23.5, 51.4],
      cols: 2,
      note: 'Dissolved on 31 December 1992; both admitted on 19 January 1993. Source: United Nations.',
      cta: 'Tick the ones you have seen',
    }),
  {
    title: 'Czechoslovakia Is Now 2 Countries: Czechia and Slovakia',
    description:
      'Czechoslovakia was a founding member of the United Nations until its dissolution on 31 December 1992. Czechia and Slovakia were admitted as new members on 19 January 1993, so a trip to Prague or Bratislava before that counts for whichever country holds that ground today. The Czech Republic shortened its short name to Czechia in 2016, which changed no borders. Source: United Nations. #geography #travelfacts #europe',
    link: `${SITE}/guides/countries-that-no-longer-exist/`,
    board: BOARDS.geography,
    alt: 'The name Czechoslovakia crossed out above a map of Czechia and Slovakia, the two countries that stand there today.',
    tags: ['Geography', 'Travel facts', 'Europe travel'],
  },
);

// ------------------------------------------------------------------ 8 · milestones

const MILESTONES = [10, 25, 50, 100, 150, 195];

const milestones = pin(
  'travel-milestones-10-25-50-100-countries',
  PINK,
  (p, t) =>
    tileGrid(p, t, {
      tag: 'Travel checklist',
      lines: ['What your', 'number is', '[worth]'],
      mark: YELLOW,
      tiles: MILESTONES.map((n) => ({ big: `${((n / COUNTRIES.length) * 100).toFixed(n < 50 ? 1 : 0)}%`, small: `${n} COUNTRIES` })),
      cols: 2,
      ratio: 0.52,
      fills: [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH],
      note: `Out of ${COUNTRIES.length}: the 193 UN member states plus Vatican City and Palestine.`,
      badge: { lines: ['Where', 'are you?'], fill: RED },
      cta: 'Work out yours',
    }),
  {
    title: 'Travel Milestones: What 10, 25, 50 and 100 Countries Are Worth',
    description:
      'Ten countries is 5.1% of the world’s 195. Twenty-five is 12.8%, fifty is 26%, a hundred is 51% and a hundred and fifty is 77%. Measured by countries, not by land: ten small countries and ten large ones count the same here, which is why a map that colours in land tells a different story. Work out your own number on a free world map. #travelgoals #travelbucketlist #countriesvisited',
    link: `${SITE}/guides/what-percentage-of-the-world-have-you-visited/`,
    board: BOARDS.checklists,
    alt: 'Six cards showing what 10, 25, 50, 100, 150 and 195 countries are as a percentage of the world’s 195 countries.',
    tags: ['Travel goals', 'Travel bucket list', 'Countries visited'],
  },
);

// ------------------------------------------------------------------ 9 · a retirement

const giftRetirement = pin(
  'retirement-gift-for-someone-who-travelled-for-work',
  EMERALD,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Retirement gift',
      lines: ['Forty years of', 'airports, on', '[one map]'],
      mark: YELLOW,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'The Working Years', name: 'Sample traveller', dates: '1986–2026', accent: 'brick' },
      map: 'world',
      sampleId: 'world-travel-journal',
      posterW: 630,
      frame: '#2A211B',
      bow: [RED, '#D63C20'],
      tagLines: ['Every trip you', 'never got to enjoy'],
      badge: ['One of', 'a kind'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['Their countries', 'Their working years', 'Print-ready PDF'],
      cta: 'Make their map',
      tagAt: [0.94, 0.72],
    }),
  {
    title: 'Retirement Gift Idea: A Map of Every Country They Travelled For Work',
    description:
      'A retirement gift for a colleague who spent a career on planes: a poster of every country they were sent to, with their name and the years they worked. Mark the countries on WorldTripMap, add a title, choose one of four designs and download a print-ready PDF for the office to frame and sign. Free to make and no sign-up. #retirementgift #officegifts #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled The Working Years with the dates 1986 to 2026, a red bow on the corner and a handwritten tag.',
    tags: ['Retirement gift', 'Travel gifts', 'Gift ideas'],
  },
);

// ------------------------------------------------------------------ 10 · Switzerland

const switzerland = pin(
  'switzerland-joined-the-un-in-2002',
  SKY,
  (p, t) =>
    factCard(p, t, {
      tag: 'Travel facts · the 195',
      lines: ['Switzerland', 'joined the UN', 'in [2002]'],
      mark: RED,
      big: '2002',
      caption: 'THE YEAR SWITZERLAND BECAME A MEMBER',
      rows: [
        { left: 'Liechtenstein', right: '1990' },
        { left: 'San Marino', right: '1992' },
        { left: 'Monaco', right: '1993' },
        { left: 'Andorra', right: '1993' },
        { left: 'Switzerland', right: '2002' },
      ],
      note: 'Dates of admission, United Nations. A date of admission is not a date of independence.',
      badge: ['Older', 'than most'],
      badgeFill: YELLOW,
      cta: 'See the newest members',
    }),
  {
    title: 'Switzerland Only Joined the United Nations in 2002',
    description:
      'Switzerland is one of the oldest states in Europe, and one of the newest members of the United Nations: it was admitted on 10 September 2002. Europe’s small states joined late too, Liechtenstein in 1990, San Marino in 1992, Monaco and Andorra in 1993. A date of admission says nothing about how old a country is, which is why the list of 195 has a history of its own. Source: United Nations. #geography #travelfacts #switzerland',
    link: `${SITE}/guides/newest-countries-in-the-world/`,
    board: BOARDS.geography,
    alt: 'A card showing 2002, the year Switzerland joined the United Nations, with Liechtenstein, San Marino, Monaco and Andorra and their dates below.',
    tags: ['Geography', 'Travel facts', 'Switzerland'],
  },
);

// ------------------------------------------------------------------ 11 · one per continent

const STARTERS: [string, string][] = [
  ['africa', 'MAR'],
  ['asia', 'THA'],
  ['europe', 'PRT'],
  ['north-america', 'CRI'],
  ['south-america', 'PER'],
  ['oceania', 'NZL'],
];

const sixContinents = pin(
  'one-country-from-every-continent',
  LIME,
  (p, t) => {
    const groups = WORLD_GROUPS.filter((g) => COUNTRIES.some((u) => u.group === g.id));
    tileGrid(p, t, {
      tag: 'Travel bucket list',
      lines: ['One country', 'from every', '[continent]'],
      mark: RED,
      tiles: groups.map((g) => ({
        big: String(COUNTRIES.filter((u) => u.group === g.id).length),
        small: g.name.toUpperCase(),
      })),
      cols: 3,
      ratio: 0.9,
      fills: [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH],
      note: 'Six countries, six continents: the shortest bucket list that still covers the world.',
      badge: { lines: ['Start', 'here'], fill: RED },
      cta: 'Pick your six',
    });
  },
  {
    title: 'A Travel Bucket List of Six: One Country From Every Continent',
    description:
      'The shortest bucket list that still covers the world: one country from each of the six inhabited continents. Africa has 54 to choose from, Asia 48, Europe 44, North America 23, Oceania 14 and South America 12. Six trips and you have set foot on every continent people live on. Mark the ones you have already done on a free world map and see which continent is still blank. #travelbucketlist #travelgoals #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'Six cards, one per continent, with the number of countries on each to choose from: Africa 54, Asia 48, Europe 44, North America 23, Oceania 14, South America 12.',
    tags: ['Travel bucket list', 'Travel goals', 'World map'],
  },
);

// ------------------------------------------------------------------ 12 · a wedding

const giftWedding = pin(
  'wedding-gift-a-map-of-where-youve-been-together',
  CORAL,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Wedding gift',
      lines: ['Where it started,', 'and [everywhere since]'],
      mark: RED,
      settings: { template: 'midnight-atlas', format: 'print-wide', title: 'Ours, So Far', name: 'Sample couple', dates: '2018–2026', accent: 'gold' },
      map: 'world',
      sampleId: 'world-midnight-atlas',
      posterW: 630,
      frame: '#14161B',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['To the two of you'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Midnight Atlas',
      points: ['Both their maps', 'One title', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Wedding Gift Idea: A Map of Everywhere the Two of Them Have Been',
    description:
      'A wedding or engagement gift that is not on the registry: a poster of every country the couple have been to, together and apart, with their own title and the years. Colour in the countries on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and the hard part is only asking where they have been. #weddinggift #engagementgift #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed navy and gold world map poster titled Ours, So Far with a gold bow on the corner and a tag reading To the two of you.',
    tags: ['Wedding gift', 'Gifts for couples', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 13 · Europe, round two

const europeQuiz2 = pin(
  'guess-the-country-europe-quiz-round-2',
  BERRY,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · Europe',
      lines: ['Six more', 'European', '[outlines]'],
      mark: YELLOW,
      edition: 'Europe II',
      shapes: [countryShape('PRT'), countryShape('IRL'), countryShape('SWE'), countryShape('POL'), countryShape('CHE'), countryShape('FIN')],
      answers: ['Portugal', 'Ireland', 'Sweden', 'Poland', 'Switzerland', 'Finland'],
      cta: 'Map your countries',
      badge: ['Round', 'two'],
      badgeFill: SALMON,
    }),
  {
    title: 'Europe Map Quiz, Round 2: Name These 6 Countries by Shape',
    description:
      'Six more European countries as outlines, no names and no borders to help you. The answers are upside down at the bottom: Portugal, Ireland, Sweden, Poland, Switzerland and Finland. Each shape is drawn from Natural Earth map data in an equal-area projection centred on the country, so none of them is stretched. Europe has 44 countries in all. #geographyquiz #europe #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps showing the outlines of Portugal, Ireland, Sweden, Poland, Switzerland and Finland to name.',
    tags: ['Geography quiz', 'Europe map', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 14 · dark or light

const darkOrLight = pin(
  'dark-or-light-travel-map-poster',
  VANILLA,
  (p, t) =>
    twoUp(p, t, {
      tag: 'Travel map posters',
      lines: ['Dark wall or', 'light wall?'],
      mark: RED,
      left: {
        label: 'Midnight Atlas',
        settings: { template: 'midnight-atlas', title: 'Places I’ve Been', name: 'Sample traveller', accent: 'gold' },
        frame: '#14161B',
        sampleId: 'world-midnight-atlas',
        lines: ['Sits well on a pale wall', 'Gold on navy, like an old atlas'],
      },
      right: {
        label: 'Modern Cartographer',
        settings: { template: 'modern-cartographer', title: 'Places I’ve Been', name: 'Sample traveller', accent: 'cobalt' },
        frame: '#E8E2D6',
        sampleId: 'world-midnight-atlas',
        lines: ['Holds up against dark paint', 'Clean lines, nothing to fight the map'],
      },
      map: 'world',
      points: ['Same countries', 'Four designs', 'Free'],
      note: 'The same map, two designs. Shown with sample data.',
      cta: 'Try both free',
    }),
  {
    title: 'Dark or Light Travel Map Poster? The Same Map, Two Ways',
    description:
      'The same countries in two designs: Midnight Atlas is dark navy with gold, and sits well on a pale wall; Modern Cartographer is clean and bright, and holds its own against dark paint or wood. Both take your own countries, your title and your years, and download as a print-ready PDF sized for standard frames. Free to make on WorldTripMap, with no sign-up. #travelposter #wallart #homedecor',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Two framed world map posters side by side, one dark navy and gold and one light and clean, showing the same visited countries.',
    tags: ['Travel poster', 'Wall art', 'Home decor'],
  },
);

// ------------------------------------------------------------------ 15 · for a colleague

const giftColleague = pin(
  'secret-santa-gift-for-someone-who-travels',
  SUN,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Secret Santa',
      lines: ['Secret Santa for', 'the one who is', '[never here]'],
      mark: YELLOW,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Out of Office', name: 'Sample traveller', dates: '2019–2026', accent: 'forest' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 600,
      frame: '#2B2622',
      bow: [RED, '#D63C20'],
      tagLines: ['From your', 'Secret Santa'],
      badge: ['Costs', 'nothing'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['Their countries', 'Print it yourself', 'Free PDF'],
      cta: 'Make the poster',
      bowAt: 'bottom-right',
      tagAt: [0.9, 0.3],
    }),
  {
    title: 'Secret Santa Gift for a Colleague Who Travels: Print It Yourself',
    description:
      'A Secret Santa gift that costs a sheet of paper and still looks like you tried: a poster of every country they have been to, titled Out of Office. Mark the countries on WorldTripMap, add a title and the years, download the print-ready PDF and print it at home on Letter or A4. Free to make, no sign-up, and nobody else will have one. #secretsanta #officegifts #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Out of Office with a red bow at the bottom corner and a tag reading From your Secret Santa.',
    tags: ['Secret Santa', 'Office gifts', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 16 · merged states

const mergedStates = pin(
  'countries-that-merged-into-one',
  NIGHT,
  (p, t) =>
    countRows(p, t, {
      tag: 'Countries that no longer exist',
      lines: ['Countries that', 'merged into', '[one]'],
      mark: YELLOW,
      rows: [
        { left: 'Tanganyika + Zanzibar', right: '1964', strike: true },
        { left: 'The two Yemens', right: '1990', strike: true },
        { left: 'East Germany + West Germany', right: '1990', strike: true },
        { left: 'Egypt + Syria (United Arab Republic)', right: '1961', strike: true },
      ],
      total: { left: 'COUNTRIES ON THE MAP TODAY', right: '5' },
      note: 'Three mergers held. The fourth, Egypt and Syria, came apart after three years.',
      badge: { lines: ['Tick', 'today’s'], fill: RED },
      cta: 'See what to tick',
    }),
  {
    title: '3 Countries That Merged Into One (and 1 That Didn’t Last)',
    description:
      'Tanganyika and Zanzibar became Tanzania in 1964. The two Yemens merged on 22 May 1990. East Germany acceded to the Federal Republic on 3 October 1990 and the two German seats became one. The fourth merger did not hold: Egypt and Syria sat as the United Arab Republic from 1958 until Syria left in 1961. Five countries stand on that ground today. Source: United Nations. #geography #travelfacts #history',
    link: `${SITE}/guides/countries-that-no-longer-exist/`,
    board: BOARDS.geography,
    alt: 'A list of four mergers of United Nations member states, each crossed out, with the five countries that stand there today.',
    tags: ['Geography', 'Travel facts', 'History'],
  },
);

// ------------------------------------------------------------------ 17 · Canada's UNESCO sites

const unescoCanada = pin(
  'canada-unesco-world-heritage-checklist',
  OCEAN,
  (p, t) => {
    // A property that crosses a border is listed once, under the province the map counts it in.
    const short: Record<string, string> = {
      'Kluane / Wrangell-St. Elias / Glacier Bay / Tatshenshini-Alsek': 'Kluane and Glacier Bay',
      'Waterton Glacier International Peace Park': 'Waterton Glacier Peace Park',
      'L’Anse aux Meadows National Historic Site': 'L’Anse aux Meadows',
      'Historic District of Old Québec': 'Old Québec',
      'Red Bay Basque Whaling Station': 'Red Bay Whaling Station',
    };
    const by = new Map<string, string[]>();
    for (const site of HERITAGE_CANADA) {
      const id = site.provinces[0];
      by.set(id, [...(by.get(id) ?? []), short[site.name] ?? site.name]);
    }
    const groups = [...by]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([id, items]) => ({ head: `${region(id)?.name ?? id} (${items.length})`, items }));
    tickList(p, t, {
      tag: 'Canada checklist',
      lines: ['Canada’s', '[22 UNESCO]', 'sites'],
      mark: YELLOW,
      groups,
      cols: 3,
      note: `All ${HERITAGE_CANADA.length} World Heritage Sites, each under the province the map counts it in. Source: UNESCO.`,
      badge: { lines: ['22', 'to tick'], fill: RED },
      cta: 'See all 22',
    });
  },
  {
    title: 'Canada’s UNESCO World Heritage Sites: All 22, Free Checklist',
    description:
      'Canada has 22 UNESCO World Heritage Sites, from L’Anse aux Meadows in Newfoundland and Nahanni in the Northwest Territories, both listed in 1978, to Anticosti and Tr’ondëk-Klondike in 2023. Alberta and British Columbia hold the most. Tick them off as you go, and mark the provinces they sit in on a free map of Canada. Source: UNESCO. #canadatravel #unesco #travelchecklist',
    link: `${SITE}/guides/unesco-world-heritage-sites-in-canada/`,
    board: BOARDS.canadaChecklists,
    alt: 'A checklist of all 22 UNESCO World Heritage Sites in Canada grouped by province and territory, with a box beside each one.',
    tags: ['Canada travel', 'UNESCO', 'Travel checklist'],
  },
);

// ------------------------------------------------------------------ 18 · more than you

const giftRival = pin(
  'gift-for-someone-whos-been-to-more-countries-than-you',
  TANGERINE,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the one who', 'has beaten you', '[to it]'],
      mark: RED,
      settings: { template: 'midnight-atlas', format: 'print-wide', title: 'Ahead of You', name: 'Sample traveller', dates: '2006–2026', accent: 'copper' },
      map: 'world',
      sampleId: 'world-midnight-atlas',
      posterW: 630,
      frame: '#14161B',
      bow: [RED, '#D63C20'],
      tagLines: ['Fine. You win.'],
      badge: ['Count', 'them'],
      badgeFill: YELLOW,
      design: 'Midnight Atlas',
      points: ['Their count', 'Their percentage', 'Print-ready PDF'],
      cta: 'Count their countries',
      bowAt: 'top-left',
    }),
  {
    title: 'Gift for the Friend Who’s Been to More Countries Than You',
    description:
      'For the friend who answers every holiday story with a better one: a poster of their own countries, with the number and the share of the world printed on it. Colour in their map on WorldTripMap, add a title and the years, and download a print-ready PDF. Free to make, no sign-up. The gift is also the scoreboard, which is the point. #giftideas #travelgifts #christmasgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed dark world map poster titled Ahead of You with a red bow on the top left corner and a tag reading Fine. You win.',
    tags: ['Travel gifts', 'Gift ideas', 'Christmas gifts'],
  },
);

// ------------------------------------------------------------------ 19 · name the continent

const continentQuiz = pin(
  'guess-the-continent-from-three-countries',
  EMERALD,
  (p, t) =>
    groupQuiz(p, t, {
      tag: 'Geography quiz',
      lines: ['Three countries.', 'Name the', '[continent]'],
      mark: YELLOW,
      rounds: [
        { clues: ['Chad', 'Togo', 'Namibia'], answer: 'Africa' },
        { clues: ['Laos', 'Oman', 'Nepal'], answer: 'Asia' },
        { clues: ['Latvia', 'Malta', 'Serbia'], answer: 'Europe' },
        { clues: ['Belize', 'Grenada', 'Panama'], answer: 'North America' },
        { clues: ['Guyana', 'Bolivia', 'Uruguay'], answer: 'South America' },
        { clues: ['Palau', 'Tonga', 'Vanuatu'], answer: 'Oceania' },
      ],
      cta: 'Map your countries',
      badge: ['6 out', 'of 6?'],
      badgeFill: SALMON,
      note: 'Continents as the United Nations groups them, with the Americas split in two.',
    }),
  {
    title: 'Geography Quiz: Name the Continent From Three Countries',
    description:
      'Six rounds, three countries each, one continent per round. Chad, Togo and Namibia. Laos, Oman and Nepal. Latvia, Malta and Serbia. Belize, Grenada and Panama. Guyana, Bolivia and Uruguay. Palau, Tonga and Vanuatu. The answers are upside down at the bottom. Continents follow the United Nations’ own grouping, with the Americas split into North and South. #geographyquiz #trivia #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz with six cards, each listing three countries to match to a continent, such as Chad, Togo and Namibia.',
    tags: ['Geography quiz', 'Trivia', 'World map'],
  },
);

// ------------------------------------------------------------------ 20 · the same map every year

const everyYear = pin(
  'print-the-same-travel-map-every-year',
  VANILLA,
  async (p, t) => {
    topBar(p, t, 'Travel map posters');
    const head = shout(p, ['Print it once', 'a year and', '[watch it fill]'], M, 124, 112, t.ink, { mark: RED, markInk: WARM });
    const s = sample('world-nordic-explorer');
    const stages: [string, string[]][] = [
      ['2020', s.visited.slice(0, Math.max(4, Math.round(s.visited.length * 0.3)))],
      ['2023', s.visited.slice(0, Math.max(8, Math.round(s.visited.length * 0.65)))],
      ['2026', s.visited],
    ];
    const posterW = 380;
    const overlays = [];
    const top = head.y + 58;
    const step = 190;
    for (const [i, [year, visited]] of stages.entries()) {
      const poster = await posterPng(
        { template: 'nordic-explorer', format: 'print-wide', title: 'Places I’ve Been', name: 'Sample traveller', dates: year, accent: 'forest' },
        'world',
        visited,
        [],
        posterW,
      );
      const frameW = 11;
      const mat = 20;
      const ow = poster.w + (frameW + mat) * 2;
      const oh = poster.h + (frameW + mat) * 2;
      // Each year sits a step lower and further right, like prints laid on a table.
      const x = M + 168;
      const y = top + i * step;
      void i;
      overlays.push(...(await framed(poster, x, y, '#2B2622', frameW, mat)));
      p.text(year, x - 20, y + oh / 2 + 2, anton(54, t.ink, { anchor: 'end' }));
      p.text(`${visited.length} countries`, x - 20, y + oh / 2 + 36, bold(23, t.soft, { anchor: 'end' }));

    }
    const noteY = FLOOR - 52;
    p.text('Same title, same design, one more year of colour.', W / 2, noteY, bold(29, t.ink, { anchor: 'middle' }));
    ticks(p, t, ['Free every time', 'Print-ready PDF'], noteY + 56);
    band(p, t, 'Start this year’s');
    return { overlays };
  },
  {
    title: 'Print the Same Travel Map Every Year and Watch It Fill Up',
    description:
      'A tradition worth starting: make the same map poster at the end of every year, with the same title and design, and only the countries and the year change. Hang them in a row and the wall becomes a record of how far you got, year by year. Free to make on WorldTripMap, no account, and the print-ready PDF is the same file format each time. #travelposter #wallart #travelgoals',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Three framed world map posters in a row, dated 2020, 2023 and 2026, each with more countries coloured in than the last.',
    tags: ['Travel poster', 'Wall art', 'Travel goals'],
  },
);

// ------------------------------------------------------------------ 21 · for a teacher

const giftTeacher = pin(
  'gift-for-a-teacher-who-loves-maps',
  SKY,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the teacher', 'who loves', '[a map]'],
      mark: RED,
      settings: { template: 'modern-cartographer', format: 'print-wide', title: 'Where We’ve All Been', name: 'Sample class', dates: '2026', accent: 'cobalt' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 630,
      frame: '#3A3A3C',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['From the whole class'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Modern Cartographer',
      points: ['Every country the class has seen', 'One title', 'Print-ready PDF'],
      cta: 'Make the map',
    }),
  {
    title: 'Gift for a Teacher Who Loves Maps: One Map of the Whole Class',
    description:
      'An end-of-term gift a class can make together: ask every student which countries they or their family have been to, colour them all in on one world map, and print it with a title like Where We’ve All Been. Free on WorldTripMap, no account, and the print-ready PDF prints on Letter or A4 at school. It doubles as a geography lesson. #teachergifts #classroomideas #giftideas',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed light world map poster titled Where We’ve All Been with a yellow bow on the corner and a tag reading From the whole class.',
    tags: ['Teacher gifts', 'Classroom ideas', 'Gift ideas'],
  },
);

// ------------------------------------------------------------------ 22 · Europe's small states

const microStates = pin(
  'europes-smallest-states-joined-the-un-late',
  LAVENDER,
  (p, t) => {
    const rows = ['LIE', 'SMR', 'MCO', 'AND', 'CHE'].map((id) => ({ big: name(id), small: admitted(id).slice(0, 4) }));
    tileGrid(p, t, {
      tag: 'Travel facts · the 195',
      lines: ['Europe’s small', 'states joined', '[last]'],
      mark: YELLOW,
      tiles: rows,
      cols: 2,
      ratio: 0.46,
      fills: [YELLOW, SALMON, MINT, LILAC, SKYBLUE],
      note: 'Dates of admission to the United Nations. Source: United Nations.',
      badge: { lines: ['All 5', 'visited?'], fill: RED },
      cta: 'Tick them off',
    });
  },
  {
    title: 'Liechtenstein, San Marino, Monaco, Andorra: All Joined the UN After 1989',
    description:
      'Europe’s smallest states are among the newest members of the United Nations: Liechtenstein was admitted in 1990, San Marino in 1992, Monaco and Andorra in 1993, and Switzerland not until 2002. All of them are far older than their membership. They are also five of the easiest countries to add to a travel count, because four of them sit inside or beside a single neighbour. Source: United Nations. #geography #europetravel #travelfacts',
    link: `${SITE}/guides/newest-countries-in-the-world/`,
    board: BOARDS.geography,
    alt: 'Five cards naming Liechtenstein, San Marino, Monaco, Andorra and Switzerland with the year each joined the United Nations.',
    tags: ['Geography', 'Europe travel', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 23 · twelve for the year

const twelveCountries = pin(
  'plan-12-countries-for-the-year-ahead',
  PINK,
  async (p, t) => {
    topBar(p, t, 'Travel planning');
    const head = shout(p, ['Twelve countries.', 'One a [month].'], M, 124, 124, t.ink, { mark: YELLOW, markInk: K });
    const s = sample('world-nordic-explorer');
    const wish = ['PRT', 'MAR', 'JOR', 'GEO', 'ALB', 'CRI', 'PER', 'LKA', 'VNM', 'NOR', 'MEX', 'NZL'];
    const poster = await posterPng(
      { template: 'nordic-explorer', format: 'print-wide', title: 'The Year Ahead', name: 'Sample traveller', showWishlist: true, accent: 'forest' },
      'world',
      s.visited,
      wish,
      780,
    );
    const frameW = 13;
    const mat = 30;
    const ow = poster.w + (frameW + mat) * 2;
    const oh = poster.h + (frameW + mat) * 2;
    const fy = head.y + 58;
    const fx = (W - ow) / 2;
    const overlays = await framed(poster, fx, fy, '#2B2622', frameW, mat);
    const listY = fy + oh + 52;
    const cols = 3;
    const colW = (W - M * 2) / cols;
    wish.forEach((id, i) => {
      const x = M + (i % cols) * colW;
      const y = listY + Math.floor(i / cols) * 46;
      box(p, x, y, 24, '#FFFFFF');
      p.text(name(id), x + 36, y + 20, p.fit(name(id), bold(26, t.ink), colW - 54, 16));
    });
    p.text('Mark them, then cross them off as the year goes.', W / 2, FLOOR + 6, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Plan your year');
    return { overlays };
  },
  {
    title: 'Plan 12 Countries for the Year Ahead, One a Month',
    description:
      'A travel plan you can see: pick twelve countries, one for each month, and mark them on a world map beside the ones you have already been to. The map keeps both lists in different colours, so the plan and the record sit on one picture, and you can save it as a poster. Free on WorldTripMap, no account and nothing to install. #travelplanning #travelgoals #travelbucketlist',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A framed world map poster titled The Year Ahead with visited countries in green and twelve planned countries marked, listed below.',
    tags: ['Travel planning', 'Travel goals', 'Travel bucket list'],
  },
);

// ------------------------------------------------------------------ 24 · a small wall

const smallWall = pin(
  'travel-map-poster-for-a-small-wall',
  SEAFOAM,
  (p, t) => {
    topBar(p, t, 'Printing a map poster');
    const head = shout(p, ['A small wall', 'wants a', '[small poster]'], M, 124, 112, t.ink, { mark: RED, markInk: WARM });
    const sizes: [string, string, number, number][] = [
      ['8 × 10 in', '4:5 shape', 8, 10],
      ['12 × 16 in', '3:4 shape', 12, 16],
      ['18 × 24 in', '3:4 shape', 18, 24],
    ];
    p.text('The same map, three ways to hang it. A4, A3 and A2 print from the A shape.', M, head.y + 44, sans(25, t.soft));
    const top = head.y + 96;
    const bottom = FLOOR - 60;
    const gapX = 34;
    const inchesW = sizes.reduce((n, [, , w]) => n + w, 0);
    // The scale has to satisfy the tallest poster and the full row of widths at once.
    const unit = Math.min((bottom - top - 60) / 24, (W - M * 2 - gapX * (sizes.length - 1)) / inchesW);
    const totalW = inchesW * unit + gapX * (sizes.length - 1);
    let x = (W - totalW) / 2;
    sizes.forEach(([label_, shape, w, h], i) => {
      const pw = w * unit;
      const ph = h * unit;
      const y = bottom - ph;
      void i;
      p.rect(x + 7, y + 8, pw, ph, { fill: K });
      p.rect(x, y, pw, ph, { fill: i === sizes.length - 1 ? t.accent : WARM, stroke: K, strokeWidth: 4 });
      p.text(label_, x + pw / 2, y - 24, p.fit(label_, anton(38, t.ink, { anchor: 'middle' }), pw + 40, 20));
      p.text(shape, x + pw / 2, bottom + 40, bold(24, t.soft, { anchor: 'middle' }));
      x += pw + gapX;
    });
    p.text('Pick the shape first, then the size: the shape is what stops a crop.', W / 2, FLOOR + 10, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Read the print guide');
  },
  {
    title: 'Travel Map Poster Sizes: What Fits a Small Wall',
    description:
      'Not every wall wants a big poster. The 4:5 shape prints at 8×10 in and 16×20 in, the 3:4 shape at 12×16 in and 18×24 in, and the A shape at A4, A3 and A2. Choose the shape before the size, because the shape is what decides whether the frame crops the map. Every design downloads in all four shapes as a print-ready PDF. #printables #posterprinting #wallart',
    link: `${SITE}/guides/print-a-travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Four poster sizes drawn to scale beside each other: 8 by 10 inches, 12 by 16 inches, A4 and 18 by 24 inches.',
    tags: ['Printables', 'Poster printing', 'Wall art'],
  },
);

// ------------------------------------------------------------------ 25 · Canada's cities

const canadaCities = pin(
  'canada-cities-checklist-45',
  TEAL,
  (p, t) => {
    const byProv = new Map<string, string[]>();
    for (const city of CANADA_CITIES) byProv.set(city.province, [...(byProv.get(city.province) ?? []), city.name]);
    const groups = [...byProv]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([id, items]) => ({ head: `${region(id)?.name ?? id} (${items.length})`, items }));
    tickList(p, t, {
      tag: 'Canada bucket list',
      lines: ['Every Canadian', 'city on the', '[map]'],
      mark: YELLOW,
      groups,
      cols: 3,
      note: `${CANADA_CITIES.length} cities: every census metropolitan area, plus every provincial and territorial capital.`,
      badge: { lines: ['45 to', 'tick'], fill: RED },
      cta: 'Mark your cities',
    });
  },
  {
    title: 'Canadian Cities Checklist: All 45 on the Map, by Province',
    description:
      'Forty-five Canadian cities to tick off: every census metropolitan area from Toronto and Montréal down to Thunder Bay, plus every provincial and territorial capital, so Whitehorse, Yellowknife, Iqaluit and Charlottetown are all on the list. Mark the ones you have been to on a free map of Canadian cities and turn it into a poster. #canadatravel #canadiancities #travelchecklist',
    link: `${SITE}/maps/canada-cities/`,
    board: BOARDS.canadaBucket,
    alt: 'A checklist of all 45 Canadian cities on the map, grouped by province and territory, with a box beside each name.',
    tags: ['Canada travel', 'Canadian cities', 'Travel checklist'],
  },
);

// ------------------------------------------------------------------ 26 · nobody's land

const noSovereign = pin(
  'four-places-with-no-country-over-them',
  NIGHT,
  (p, t) => {
    const lonely = TERRITORIES.filter((u) => !u.sovereign);
    tileGrid(p, t, {
      tag: 'Travel facts · the map',
      lines: ['Four places', 'no country', '[speaks for]'],
      mark: YELLOW,
      tiles: lonely.map((u) => ({ big: u.name, small: (WORLD_GROUPS.find((g) => g.id === u.group)?.name ?? '').toUpperCase() })),
      cols: 2,
      ratio: 0.52,
      fills: [YELLOW, SALMON, MINT, SKYBLUE],
      note: 'The other 38 territories are listed under the state responsible for them.',
      badge: { lines: ['Been to', 'any?'], fill: RED },
      cta: 'See what counts',
    });
  },
  {
    title: '4 Places on the World Map That No Country Is Listed For',
    description:
      'Of the 42 territories on the world map, 38 are listed under the state responsible for them: the United Kingdom for 14, France for 7, the United States for 5. Four are listed under nobody: Antarctica, Kosovo, Taiwan and Western Sahara. None of them is one of the 195 countries, and each is counted on a line of its own on a travel map. #geography #travelfacts #worldmap',
    link: `${SITE}/guides/what-counts-as-a-country/`,
    board: BOARDS.geography,
    alt: 'Four cards naming Antarctica, Kosovo, Taiwan and Western Sahara, the four places on the world map listed under no state.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 27 · two maps, one wall

const hisAndHers = pin(
  'two-travel-maps-on-one-wall',
  LAVENDER,
  (p, t) =>
    twoUp(p, t, {
      tag: 'Travel map posters',
      lines: ['Two maps,', 'one wall'],
      mark: RED,
      left: {
        label: 'Hers',
        settings: { template: 'travel-journal', title: 'Her Travels', name: 'Sample traveller', dates: '2010–2026', accent: 'brick' },
        frame: '#2A211B',
        sampleId: 'world-travel-journal',
        lines: ['Her own count and her own years', 'Her title across the top'],
      },
      right: {
        label: 'His',
        settings: { template: 'travel-journal', title: 'His Travels', name: 'Sample traveller', dates: '2008–2026', accent: 'teal' },
        frame: '#2A211B',
        sampleId: 'world-nordic-explorer',
        lines: ['Same design, so the pair matches', 'A different accent colour'],
      },
      map: 'world',
      points: ['Same design', 'Two counts', 'Free'],
      note: 'One design, two maps, two counts. Shown with sample data.',
      cta: 'Make the pair',
    }),
  {
    title: 'Two Travel Maps, One Wall: A Poster Each, in the Same Design',
    description:
      'A pair of posters instead of one: each of you marks your own countries, both in the same design and the same frame, hung side by side. The overlap is the holidays you took together and the rest is everything before. Each poster downloads as its own print-ready PDF, free on WorldTripMap with no sign-up. #gallerywall #travelposter #couplegoals',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Two framed world map posters side by side in the same design, one labelled Hers and one His, each with different countries coloured.',
    tags: ['Gallery wall', 'Travel poster', 'Wall art'],
  },
);

// ------------------------------------------------------------------ 28 · countries that changed name

const RENAMES: [string, string][] = [
  ['Burma', 'Myanmar'],
  ['Swaziland', 'Eswatini'],
  ['Ceylon', 'Sri Lanka'],
  ['Czech Republic', 'Czechia'],
  ['Turkey', 'Türkiye'],
  ['Macedonia', 'North Macedonia'],
  ['Cape Verde', 'Cabo Verde'],
  ['East Timor', 'Timor-Leste'],
];

const renames = pin(
  'countries-that-changed-their-name',
  TANGERINE,
  (p, t) =>
    countRows(p, t, {
      tag: 'Travel facts · names',
      lines: ['Countries that', 'changed their', '[name]'],
      mark: YELLOW,
      rows: RENAMES.map(([old, now]) => ({ left: old, right: now, strike: true })),
      note: 'A new name changes no borders and no count. The map finds the old names too.',
      badge: { lines: ['Same', 'country'], fill: RED },
      cta: 'Search either name',
    }),
  {
    title: 'Countries That Changed Their Name: Burma, Swaziland, Ceylon and More',
    description:
      'Burma became Myanmar, Swaziland became Eswatini, Ceylon became Sri Lanka, the Czech Republic shortened to Czechia in 2016, Turkey became Türkiye, Macedonia became North Macedonia, Cape Verde became Cabo Verde and East Timor became Timor-Leste. A rename changes no borders and no count: it is the same country, and it counts once. Type either name into the world map and it finds the right one. #geography #travelfacts #countries',
    link: `${SITE}/guides/countries-that-no-longer-exist/`,
    board: BOARDS.geography,
    alt: 'A list of eight countries that changed their names, each old name crossed out beside the name used today.',
    tags: ['Geography', 'Travel facts', 'Countries'],
  },
);

// ------------------------------------------------------------------ 29 · for a dad

const giftDad = pin(
  'christmas-gift-for-a-dad-who-travels',
  COBALT,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For Dad:', 'every country,', '[one frame]'],
      mark: YELLOW,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'Dad’s Map', name: 'Sample traveller', dates: '1988–2026', accent: 'brick' },
      map: 'world',
      sampleId: 'world-travel-journal',
      posterW: 630,
      frame: '#2A211B',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['To: Dad', 'From: the kids'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['His countries', 'His years', 'Print-ready PDF'],
      cta: 'Make his map',
      tagAt: [0.94, 0.72],
    }),
  {
    title: 'Christmas Gift for a Dad Who Travels: Every Country on One Map',
    description:
      'A Christmas gift for the dad who still talks about a trip he took in 1994: a poster of every country he has been to, with his own title and the years across the bottom. Ask him where he has been, colour it in on WorldTripMap, pick one of four designs and download a print-ready PDF to frame. Free to make, no sign-up. #christmasgifts #giftsfordad #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Dad’s Map with the years 1988 to 2026, a gold bow on the corner and a tag reading To: Dad.',
    tags: ['Christmas gifts', 'Gifts for dad', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 30 · start the new map

const newYearMap = pin(
  'start-your-travel-map-for-the-new-year',
  LIME,
  async (p, t) => {
    topBar(p, t, 'Travel planning');
    const head = shout(p, ['Start the map.', 'Fill it in', '[all year].'], M, 124, 112, t.ink, { mark: RED, markInk: WARM });
    const s = sample('world-midnight-atlas');
    const poster = await posterPng(
      { template: 'midnight-atlas', format: 'print-wide', title: 'Places I’ve Been', name: 'Sample traveller', dates: '2027', accent: 'gold' },
      'world',
      s.visited,
      [],
      660,
    );
    const frameW = 13;
    const mat = 30;
    const ow = poster.w + (frameW + mat) * 2;
    const oh = poster.h + (frameW + mat) * 2;
    const fy = head.y + 54;
    const fx = (W - ow) / 2;
    const overlays = await framed(poster, fx, fy, '#14161B', frameW, mat);
    const steps = ['Tick what you have already done', 'Mark where you want to go next', 'Print it when the year ends'];
    const listY = fy + oh + 64;
    steps.forEach((step, i) => {
      const y = listY + i * 58;
      p.circle(M + 28, y - 10, 27, { fill: t.accent, stroke: K, strokeWidth: 3.5 });
      p.text(String(i + 1), M + 28, y + 1, anton(32, K, { anchor: 'middle', tracking: 0 }));
      p.text(step, M + 76, y, p.fit(step, bold(31, t.ink), W - M - 100 - 76, 20));
    });
    p.text('Free, no account, and the map stays on your own device.', W / 2, FLOOR + 14, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Start your map');
    return { overlays };
  },
  {
    title: 'Start Your Travel Map for the New Year (Free, No Account)',
    description:
      'A new year is a good moment to start the map: tick off every country you have already been to, mark the ones you want to reach next in a second colour, and add to it as the year goes. Nothing to install and no account, and the map stays on your own device. At the end of the year, download it as a print-ready poster with the year on it. #travelgoals #travelplanning #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A framed dark world map poster dated 2027 above three steps: tick what you have done, mark where you want to go, print it at the end of the year.',
    tags: ['Travel goals', 'Travel planning', 'World map'],
  },
);

// ------------------------------------------------------------------ schedule

/** Ten days, three a day: a fact or quiz, a list or poster, and a gift. */
const SCHEDULE: Pin[][] = [
  [largestTen, why195, giftSister],
  [islandQuiz, territories, giftAbroad],
  [czechoslovakia, milestones, giftRetirement],
  [switzerland, sixContinents, giftWedding],
  [europeQuiz2, darkOrLight, giftColleague],
  [mergedStates, unescoCanada, giftRival],
  [continentQuiz, everyYear, giftTeacher],
  [microStates, twelveCountries, smallWall],
  [canadaCities, noSovereign, hisAndHers],
  [renames, newYearMap, giftDad],
];

await buildWeek(SCHEDULE, OUT, ONLY);
