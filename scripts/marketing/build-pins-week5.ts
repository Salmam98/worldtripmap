/**
 * Pinterest pins, fifth week: 21 pins at 2000 × 3000, three a day for seven days.
 *
 *   npm run geo:fetch                                    (once: the Natural Earth files)
 *   npx tsx scripts/marketing/build-pins-week5.ts <out-dir> [pin-id,pin-id…]
 *
 * The look follows week four's pop-kit, so the account reads as one account, but the layouts are
 * new: a timeline, then-and-now cards, letter tiles and a gift scene with a corner bow.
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
import { ADMISSIONS, FORMER_STATES } from '../../src/data/reference/un-membership';
import { SAMPLES } from '../../src/data/samples';
import type { Painter } from '../../src/lib/poster/painter';
import { rotate } from '../../src/lib/poster/scene';
import type { PosterSettings } from '../../src/lib/poster/settings';
import {
  BOARD, bold, buildWeek, framed, H, hand, M, posterPng, roundRect, sans, SITE, W,
  type Layers, type Pin, type Rect,
} from './pin-kit';
import {
  anton, band, BAND, BERRY, BLUE, box, card, check, CORAL, countryCentre, countryShape, drawShape, EMERALD, fitScale, geoMap, K, label,
  LAVENDER, LILAC, LIME, mapColour, MINT, NE, NIGHT, OCEAN, PEACH, perforated, PINK, rays, RED, regionMap, SALMON, SEAFOAM, shout,
  SKY, SKYBLUE, sticker, SUN, TANGERINE, TEAL, topBar, VANILLA, WARM, YELLOW, type Pop, type Shape,
} from './pop-kit';

const OUT = process.argv[2] ?? 'pins-week5';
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
      cornerBow(q, fx + ow - 44, fy + 30, g.bow[0], g.bow[1], 16);
      sticker(q, g.badge, fx + 18, fy + oh - 52, 80, { fill: g.badgeFill, ink: K, tilt: -8 });
      const [tx, ty] = g.tagAt ?? [0.94, 0.66];
      giftTag(q, [fx + ow * tx, fy + oh * ty], -4, g.tagLines, [fx + ow - 52, fy + 58], 33);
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

// ------------------------------------------------------------------ 1 · the newest countries

const newestCountry = pin(
  'newest-country-in-the-world',
  SUN,
  (p, t) => {
    const rows = [...ADMISSIONS].reverse().slice(0, 10).map((a) => ({ big: name(a.id), small: longDate(a.date) }));
    timeline(p, t, {
      tag: 'Travel facts · the 195',
      lines: ['Which country', 'is the', '[newest]?'],
      mark: RED,
      rows,
      note: 'Dates of admission to the United Nations, from the UN’s own list of member states.',
      badge: ['Since', '2011'],
      badgeFill: RED,
      cta: 'Count your countries',
    });
  },
  {
    title: 'Which Country Is the Newest? South Sudan, 2011 (and the 9 Before It)',
    description:
      'South Sudan is the newest country in the world: the United Nations admitted it on 14 July 2011. Before it came Montenegro in 2006, and Timor-Leste and Switzerland in 2002, the only other states admitted this century. Here are the ten most recent, with the date each one joined, from the UN’s own list of member states. Switzerland is the surprise: an old country, a new member. #geography #travelfacts #worldmap',
    link: `${SITE}/guides/newest-countries-in-the-world/`,
    board: BOARDS.geography,
    alt: 'A timeline of the ten most recent members of the United Nations, newest first: South Sudan in 2011, Montenegro in 2006, then Timor-Leste and Switzerland in 2002.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 2 · the Soviet Union

const sovietNow = pin(
  'the-ussr-is-now-15-countries',
  BERRY,
  (p, t) =>
    thenNow(p, t, {
      tag: 'Countries that no longer exist',
      lines: ['The Soviet Union', 'is now [15 countries]'],
      mark: YELLOW,
      then: 'Union of Soviet Socialist Republics',
      year: 1991,
      ids: former('ussr').today,
      centre: [68, 54],
      view: [18, 34, 180, 76],
      cols: 3,
      note: 'Russia continued the seat on 24 December 1991. Source: United Nations.',
      cta: 'Tick the ones you have seen',
    }),
  {
    title: 'The Soviet Union Is Now 15 Countries. How Many Have You Been To?',
    description:
      'The USSR was a founding member of the United Nations until Russia continued its seat on 24 December 1991. The same ground is now 15 countries: Russia, Ukraine, Belarus, Estonia, Latvia, Lithuania, Moldova, Armenia, Azerbaijan, Georgia, Kazakhstan, Kyrgyzstan, Tajikistan, Turkmenistan and Uzbekistan. A trip before 1991 counts for whichever one you were actually in. Source: United Nations. #geography #travelfacts #traveltips',
    link: `${SITE}/guides/countries-that-no-longer-exist/`,
    board: BOARDS.geography,
    alt: 'The name Union of Soviet Socialist Republics crossed out above a map of the fifteen countries that stand there today, each in its own colour, with a list to tick.',
    tags: ['Geography', 'Travel facts', 'Travel tips'],
  },
);

// ------------------------------------------------------------------ 3 · Yugoslavia

const yugoslaviaNow = pin(
  'yugoslavia-is-now-6-countries',
  TEAL,
  (p, t) =>
    thenNow(p, t, {
      tag: 'Countries that no longer exist',
      lines: ['Yugoslavia is now', '[6 countries]'],
      mark: YELLOW,
      then: 'Socialist Federal Republic of Yugoslavia',
      year: 1992,
      ids: former('yugoslavia').today,
      centre: [18.5, 44],
      view: [12.5, 40, 24, 47.5],
      cols: 3,
      note: 'Admitted between 1992 and 2006. Source: United Nations.',
      cta: 'Tick the ones you have seen',
    }),
  {
    title: 'Yugoslavia Is Now 6 Countries: Have You Ticked Them All?',
    description:
      'Yugoslavia was a founding member of the United Nations until it broke up, and six countries stand on the same ground today: Bosnia and Herzegovina, Croatia, Montenegro, North Macedonia, Serbia and Slovenia. Bosnia, Croatia and Slovenia were admitted in May 1992, North Macedonia in 1993, Serbia in 2000 and Montenegro in 2006. A holiday in Dubrovnik in 1985 counts as Croatia. #geography #balkans #travelfacts',
    link: `${SITE}/guides/countries-that-no-longer-exist/`,
    board: BOARDS.geography,
    alt: 'The name Socialist Federal Republic of Yugoslavia crossed out above a map of the six countries there today: Bosnia and Herzegovina, Croatia, Montenegro, North Macedonia, Serbia and Slovenia.',
    tags: ['Geography', 'Balkans', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 4 · seven in one day

const sevenInADay = pin(
  'seven-countries-joined-the-un-in-one-day',
  OCEAN,
  (p, t) => {
    const day = ADMISSIONS.filter((a) => a.date === '1991-09-17');
    const nine = ADMISSIONS.filter((a) => a.date === '1992-03-02');
    topBar(p, t, 'Travel facts · the 195');
    const head = shout(p, ['Seven countries', 'joined the UN', 'on [one day]'], M, 124, 118, t.ink, { mark: YELLOW, markInk: K });
    // The day itself, as a torn-off calendar page.
    const cal: Rect = { x: M, y: head.y + 48, w: 300, h: 300 };
    card(p, cal, { fill: WARM, shadow: 12 });
    p.rect(cal.x, cal.y, cal.w, 62, { fill: RED });
    p.text('SEPTEMBER', cal.x + cal.w / 2, cal.y + 42, anton(34, WARM, { anchor: 'middle' }));
    p.text('17', cal.x + cal.w / 2, cal.y + 212, anton(168, K, { anchor: 'middle' }));
    p.text('1991', cal.x + cal.w / 2, cal.y + 266, anton(52, RED, { anchor: 'middle' }));
    // The seven, beside it.
    const lx = cal.x + cal.w + 34;
    day.forEach((entry, i) => {
      const y = cal.y + 32 + i * 40;
      p.circle(lx + 11, y - 9, 11, { fill: t.accent, stroke: t.ink, strokeWidth: 3 });
      p.text(name(entry.id), lx + 34, y, bold(31, t.ink));
    });
    // What the rest of the stretch looked like.
    const r: Rect = { x: M, y: cal.y + cal.h + 34, w: W - M * 2, h: FLOOR - 26 - (cal.y + cal.h + 34) };
    card(p, r, { fill: t.tint, shadow: 10 });
    const facts: [string, string][] = [
      [String(nine.length), `more joined on ${longDate('1992-03-02')}`],
      ['29', 'states were admitted in the five years from 1990 to 1994'],
      ['38', 'have been admitted since 1990, the last in 2011'],
    ];
    const rowH = (r.h - 44) / facts.length;
    facts.forEach(([big, small], i) => {
      const y = r.y + 22 + i * rowH + rowH / 2;
      p.text(big, r.x + 34, y + 18, anton(62, t.ink));
      p.text(small, r.x + 150, y + 12, p.fit(small, bold(27, t.ink), r.w - 190, 18));
    });
    p.text('Source: United Nations, list of member states with dates of admission.', W / 2, FLOOR + 12, sans(20, t.soft, { anchor: 'middle' }));
    band(p, t, 'See the newest countries');
  },
  {
    title: '7 Countries Joined the UN on the Same Day: 17 September 1991',
    description:
      'On 17 September 1991 the United Nations admitted seven states at once: Estonia, Latvia, Lithuania, the Marshall Islands, Micronesia, North Korea and South Korea. Nine more followed on 2 March 1992. Twenty-nine states were admitted in the five years from 1990 to 1994, most of them out of two break-ups, the Soviet Union and Yugoslavia. Source: the UN’s own list of member states. #geography #history #travelfacts',
    link: `${SITE}/guides/newest-countries-in-the-world/`,
    board: BOARDS.geography,
    alt: 'A calendar page for 17 September 1991 beside the seven states admitted to the United Nations that day, with the nine admitted in March 1992 below.',
    tags: ['Geography', 'History', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 5 · Africa, by shape

const africaQuiz = pin(
  'guess-the-country-africa-shapes',
  TANGERINE,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · Africa',
      lines: ['Guess the country', 'by its [shape]'],
      mark: YELLOW,
      edition: 'Africa',
      shapes: [countryShape('EGY'), countryShape('MDG'), countryShape('KEN'), countryShape('MAR'), countryShape('NGA'), countryShape('TZA')],
      answers: ['Egypt', 'Madagascar', 'Kenya', 'Morocco', 'Nigeria', 'Tanzania'],
      cta: 'Map your countries',
      badge: ['6 out', 'of 6?'],
      badgeFill: BLUE,
    }),
  {
    title: 'Guess the Country by Its Shape: Africa Quiz (6 Outlines)',
    description:
      'Can you name these six African countries from their outlines alone? The answers are printed upside down at the bottom: Egypt, Madagascar, Kenya, Morocco, Nigeria and Tanzania. Every shape is drawn from Natural Earth map data in an equal-area projection centred on the country itself, so none of them is stretched. Africa has 54 countries, more than any other continent. #geographyquiz #africa #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps, each showing the outline of an African country to name: Egypt, Madagascar, Kenya, Morocco, Nigeria and Tanzania.',
    tags: ['Geography quiz', 'Africa', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 6 · three lonely letters

const lonelyLetters = pin(
  'only-one-country-starts-with-q',
  LAVENDER,
  (p, t) =>
    tileGrid(p, t, {
      tag: 'Geography quiz · A to Z',
      lines: ['Three letters,', 'one [country]', 'each'],
      mark: YELLOW,
      ratio: 1.9,
      tiles: [
        { big: 'O', small: 'OMAN' },
        { big: 'Q', small: 'QATAR' },
        { big: 'Y', small: 'YEMEN' },
      ],
      cols: 3,
      fills: [YELLOW, SALMON, MINT],
      note: 'Of the 195 countries, 26 start with S, more than any other letter, and none with W or X.',
      badge: { lines: ['Name', 'all 3?'], fill: RED },
      cta: 'See all 195',
    }),
  {
    title: 'Only One Country Starts With Q. Can You Name the Other Two Letters?',
    description:
      'Three letters belong to a single country each: O is Oman, Q is Qatar and Y is Yemen. At the other end, 26 of the 195 countries start with S, more than any other letter, and no country at all starts with W or X. Counted from the United Nations’ list: the 193 member states plus the Holy See and Palestine. How many of the three have you been to? #geographyquiz #trivia #travelfacts',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.geography,
    alt: 'Three cards, each with a single letter and the only country that starts with it: O for Oman, Q for Qatar and Y for Yemen.',
    tags: ['Geography quiz', 'Trivia', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 7 · South America, by shape

const southAmericaQuiz = pin(
  'guess-the-country-south-america-shapes',
  LIME,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · South America',
      lines: ['Name the country', 'from its [outline]'],
      mark: RED,
      edition: 'South America',
      shapes: [countryShape('CHL'), countryShape('BRA'), countryShape('ARG'), countryShape('PER'), countryShape('URY'), countryShape('COL')],
      answers: ['Chile', 'Brazil', 'Argentina', 'Peru', 'Uruguay', 'Colombia'],
      cta: 'Map your countries',
      badge: ['All 6', 'right?'],
      badgeFill: SALMON,
    }),
  {
    title: 'Name the Country From Its Outline: South America Quiz (6 Shapes)',
    description:
      'Six South American countries, drawn as outlines: can you name them? The answers are upside down at the bottom: Chile, Brazil, Argentina, Peru, Uruguay and Colombia. Each shape comes from Natural Earth map data in an equal-area projection centred on the country itself, so the proportions are true. South America has 12 countries, the fewest of any continent. #geographyquiz #southamerica #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps showing the outlines of Chile, Brazil, Argentina, Peru, Uruguay and Colombia to name.',
    tags: ['Geography quiz', 'South America', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 8 · short names

const SHORT_NAMES = COUNTRIES.filter((u) => u.name.replace(/[^A-Za-zÀ-ÿ]/g, '').length <= 4)
  .map((u) => ({ name: u.name, group: WORLD_GROUPS.find((g) => g.id === u.group)!.name }));
const LONGEST = [...COUNTRIES].sort((a, b) => b.name.length - a.name.length)[0].name;

const shortNames = pin(
  'countries-with-four-letter-names',
  SKY,
  (p, t) =>
    tileGrid(p, t, {
      tag: 'Geography quiz · names',
      lines: ['Ten countries,', '[four letters]', 'or less'],
      mark: YELLOW,
      tiles: SHORT_NAMES.map((n) => ({ big: n.name, small: n.group.toUpperCase() })),
      cols: 2,
      ratio: 0.46,
      fills: [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH],
      note: `The longest is ${LONGEST}, at ${LONGEST.replace(/[^A-Za-zÀ-ÿ]/g, '').length} letters.`,
      badge: { lines: ['Been to', 'all 10?'], fill: RED },
      cta: 'Count your countries',
    }),
  {
    title: '10 Countries With Four Letters or Fewer in Their Name',
    description:
      'Ten of the 195 countries have names of four letters or fewer: Chad, Cuba, Fiji, Iran, Iraq, Laos, Mali, Oman, Peru and Togo. The longest name on the list is Saint Vincent and the Grenadines. Counted from the United Nations’ list of 195 countries, the 193 member states plus the Holy See and Palestine. How many of the ten have you been to? #geographyquiz #trivia #travelfacts',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'Ten cards, each with the name of a country of four letters or fewer: Chad, Cuba, Fiji, Iran, Iraq, Laos, Mali, Oman, Peru and Togo.',
    tags: ['Geography quiz', 'Trivia', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 9 · what to tick instead

const goneButTicked = pin(
  'countries-that-no-longer-exist-what-to-tick',
  NIGHT,
  (p, t) =>
    countRows(p, t, {
      tag: 'Travel checklist',
      lines: ['Countries that', 'no longer', '[exist]'],
      mark: YELLOW,
      rows: FORMER_STATES.map((s) => ({
        left: s.name.replace('Yemen Arab Republic and People’s Democratic Republic of Yemen', 'The two Yemens').replace('Union of Soviet Socialist Republics', 'The Soviet Union').replace('Socialist Federal Republic of ', ''),
        right: `${s.today.length}`,
        strike: true,
      })),
      total: { left: 'COUNTRIES TO TICK TODAY', right: String(new Set(FORMER_STATES.flatMap((s) => s.today)).size) },
      note: 'Tick where you stood, not what the passport said. Source: United Nations.',
      badge: { lines: ['7 since', '1945'], fill: RED },
      cta: 'See what to tick',
    }),
  {
    title: 'Countries That No Longer Exist: What to Tick on Your Travel Map',
    description:
      'Seven member states of the United Nations have ended since 1945: the Soviet Union, Yugoslavia, Czechoslovakia, East Germany, the United Arab Republic, Tanganyika and Zanzibar, and the two Yemens. Between them they cover 28 of today’s countries. The rule for an old trip is simple: tick where you stood, not what the passport said, so Prague in 1990 counts as Czechia. #travelfacts #traveltips #geography',
    link: `${SITE}/guides/countries-that-no-longer-exist/`,
    board: BOARDS.checklists,
    alt: 'A list of seven former member states of the United Nations, each crossed out, with how many countries stand on the same ground today, 28 in all.',
    tags: ['Travel facts', 'Travel tips', 'Geography'],
  },
);

// ------------------------------------------------------------------ 10 · the missing continent

const missingContinent = pin(
  'which-continent-are-you-missing',
  EMERALD,
  (p, t) => {
    const rows = WORLD_GROUPS
      .map((g) => ({ name: g.name, count: COUNTRIES.filter((u) => u.group === g.id).length }))
      .filter((g) => g.count > 0)
      .sort((a, b) => b.count - a.count);
    tileGrid(p, t, {
      tag: 'Travel checklist',
      lines: ['Which continent', 'are you', '[missing]?'],
      mark: YELLOW,
      tiles: rows.map((r) => ({ big: String(r.count), small: r.name.toUpperCase() })),
      cols: 2,
      ratio: 0.52,
      fills: [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH],
      note: `${rows.reduce((a, b) => a + b.count, 0)} countries in all, grouped the way the United Nations groups them.`,
      badge: { lines: ['All 6', 'ticked?'], fill: RED },
      cta: 'Find your blank one',
    });
  },
  {
    title: 'Which Continent Are You Missing? All 195 Countries, Counted',
    description:
      'The 195 countries by continent: Africa 54, Asia 48, Europe 44, North America 23, Oceania 14 and South America 12. Most travellers have one continent they have never set foot on, and it is usually not the one they expect. Tick the countries you have been to on a free world map and see which continent is still blank. Grouped the way the United Nations groups them. #travelbucketlist #travelchecklist #worldmap',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'Six cards, one per continent, with the number of countries on each: Africa 54, Asia 48, Europe 44, North America 23, Oceania 14 and South America 12.',
    tags: ['Travel bucket list', 'Travel checklist', 'World map'],
  },
);

// ------------------------------------------------------------------ 11 · the year ahead

const yearAhead = pin(
  'plan-next-years-travel-on-a-map',
  PINK,
  async (p, t) => {
    topBar(p, t, 'Travel planning');
    const head = shout(p, ['Been there,', 'going [next]'], M, 124, 136, t.ink, { mark: YELLOW, markInk: K });
    const s = sample('world-nordic-explorer');
    const poster = await posterPng(
      { template: 'nordic-explorer', format: 'print-wide', title: 'Been There, Going Next', name: 'Sample traveller', showWishlist: true },
      'world',
      s.visited,
      ['PER', 'MAR', 'NOR', 'LKA', 'NAM', 'GTM'],
      790,
    );
    const frameW = 13;
    const mat = 30;
    const ow = poster.w + (frameW + mat) * 2;
    const oh = poster.h + (frameW + mat) * 2;
    const fy = head.y + 56;
    const fx = (W - ow) / 2;
    const overlays = await framed(poster, fx, fy, '#2B2622', frameW, mat);
    const keyY = fy + oh + 60;
    p.text('Where you have been, and where you are going, on one map.', W / 2, keyY, bold(28, t.ink, { anchor: 'middle' }));
    ticks(p, t, ['No account', 'Free', 'Save it as a poster'], keyY + 64);
    band(p, t, 'Plan your year');
    return { overlays };
  },
  {
    title: 'Plan Next Year’s Travel: Mark Where You’ve Been and Where You’re Going',
    description:
      'A simple way to plan the year ahead: colour every country you have already been to in one shade and the ones you want to reach next in another, then look at the gaps. Free on WorldTripMap, no account and nothing to install, and you can save the result as a print-ready poster when the plan is settled. It works the same way for Canada’s provinces and for Canadian cities. #travelplanning #travelbucketlist #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A framed world map poster with visited countries in green and the countries planned for next year in a lighter gold, with a key below.',
    tags: ['Travel planning', 'Travel bucket list', 'World map'],
  },
);

// ------------------------------------------------------------------ 12 · for grandparents

const giftGrandparents = pin(
  'christmas-gift-for-grandparents-travel-map',
  BERRY,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For Grandma & Grandad:', 'everywhere [they’ve been]'],
      mark: YELLOW,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'A Lifetime of Travel', name: 'Sample travellers', dates: '1972–2026', accent: 'brick' },
      map: 'world',
      sampleId: 'world-travel-journal',
      posterW: 630,
      frame: '#2A211B',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['To: Grandma & Grandad', 'From: all of us'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['Their countries', 'Their years', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Christmas Gift for Grandparents: Every Country They’ve Been To',
    description:
      'A Christmas gift for grandparents who have travelled all their lives: one poster of every country they have been to, with a title and the years across the bottom. Ask them where they have been, colour it in on WorldTripMap, pick one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and the grandchildren can do the colouring in. #christmasgifts #giftsforgrandparents #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled A Lifetime of Travel with a gold bow on the corner and a tag reading To: Grandma and Grandad.',
    tags: ['Christmas gifts', 'Gifts for grandparents', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 13 · has everything

const giftHasEverything = pin(
  'gift-for-the-traveller-who-has-everything',
  EMERALD,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the traveller', 'who [has everything]'],
      mark: YELLOW,
      settings: { template: 'midnight-atlas', format: 'print-wide', title: 'Everywhere, So Far', name: 'Sample traveller', dates: '2004–2026', accent: 'copper' },
      map: 'world',
      sampleId: 'world-midnight-atlas',
      posterW: 630,
      frame: '#14161B',
      bow: [RED, '#D63C20'],
      tagLines: ['One of a kind,', 'like the trips'],
      badge: ['No two', 'alike'],
      badgeFill: YELLOW,
      design: 'Midnight Atlas',
      points: ['Their own countries', 'Their title', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Gift for the Traveller Who Has Everything: A Map Only They Could Own',
    description:
      'The hardest person to buy for is the one who has been everywhere. This is the one gift they cannot already have: a poster of the countries they themselves have visited, with their own title and years. Colour it in on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and it takes a few minutes. #giftideas #travelgifts #christmasgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed dark world map poster titled Everywhere, So Far, with a red bow on the corner and a handwritten tag.',
    tags: ['Travel gifts', 'Gift ideas', 'Christmas gifts'],
  },
);

// ------------------------------------------------------------------ 14 · a stocking stuffer

const stockingStuffer = pin(
  'stocking-stuffer-printable-countries-checklist',
  CORAL,
  (p, t) => {
    topBar(p, t, 'Stocking stuffer');
    const head = shout(p, ['A gift that costs', 'nothing: the', '[195 checklist]'], M, 124, 112, t.ink, { mark: YELLOW, markInk: K });
    // A printed sheet, with a rolled one behind it.
    const sheetW = 470;
    const sheetH = 620;
    const sx = (W - sheetW) / 2 - 40;
    const sy = head.y + 70;
    p.group({ transform: rotate(-7, sx + 60, sy + sheetH / 2) }, () => {
      p.path(roundRect(sx - 150, sy + 60, 112, sheetH - 60, 56), { fill: K });
      p.path(roundRect(sx - 158, sy + 52, 112, sheetH - 60, 56), { fill: WARM, stroke: K, strokeWidth: 4 });
      p.path(roundRect(sx - 158, sy + 52, 112, 46, 23), { fill: t.tint, stroke: K, strokeWidth: 4 });
      // The string round the roll.
      p.rect(sx - 168, sy + 300, 132, 26, { fill: RED, stroke: K, strokeWidth: 3.5 });
    });
    p.group({ transform: rotate(3, sx + sheetW / 2, sy + sheetH / 2) }, () => {
      card(p, { x: sx, y: sy, w: sheetW, h: sheetH }, { fill: '#FFFFFF', shadow: 13 });
      p.text('COUNTRIES VISITED', sx + 34, sy + 60, anton(38, K));
      p.text('All 195, by continent', sx + 34, sy + 92, bold(21, '#6B6B72'));
      p.line(sx + 34, sy + 112, sx + sheetW - 34, sy + 112, { stroke: K, strokeWidth: 3 });
      p.text('AFRICA', sx + 34, sy + 140, bold(19, K, { tracking: 140 }));
      // Two columns of ruled lines with a box each, as the PDF looks.
      const names = COUNTRIES.filter((u) => u.group === 'africa').slice(0, 30).map((u) => u.name);
      names.forEach((n, i) => {
        const col = Math.floor(i / 15);
        const x = sx + 34 + col * (sheetW - 68) / 2;
        const y = sy + 164 + (i % 15) * 29;
        box(p, x, y, 17);
        p.text(n, x + 25, y + 14, p.fit(n, bold(17, K), (sheetW - 68) / 2 - 46, 11));
      });
    });
    sticker(p, ['Free', 'PDF'], sx + sheetW - 16, sy + 26, 82, { fill: YELLOW, ink: K, tilt: 10 });
    ticks(p, t, ['Letter and A4', 'By continent', 'Free to print'], FLOOR - 4);
    band(p, t, 'Download the checklist');
  },
  {
    title: 'Stocking Stuffer for a Traveller: A Free Printable Countries Checklist',
    description:
      'A small gift that costs nothing to make: print the checklist of all 195 countries, roll it up and tie it with string. The free PDF comes in Letter and A4, groups the countries by continent and leaves a box beside each one, so they can tick as they go. Pair it with a good pen and it is a stocking stuffer for anyone who travels. #stockingstuffers #travelgifts #printables',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.gifts,
    alt: 'A printed checklist of countries with a box beside each name, with a second copy rolled up and tied with red string beside it.',
    tags: ['Stocking stuffers', 'Travel gifts', 'Printables'],
  },
);

// ------------------------------------------------------------------ 15 · for a road trip family

const giftRoadTrip = pin(
  'gift-for-a-family-that-road-trips',
  SUN,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea · Canada',
      lines: ['For the family', 'that [road trips]'],
      mark: RED,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Our Road Trips', name: 'Sample family', dates: '2011–2026', accent: 'brick' },
      map: 'canada',
      sampleId: 'canada-nordic-explorer',
      posterW: 630,
      frame: '#23201C',
      bow: [RED, '#D63C20'],
      tagLines: ['Every summer,', 'one more province'],
      tagAt: [0.94, 0.84],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['All 13 regions', 'Places inside each', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Gift for a Family That Road Trips: A Map of Every Province They’ve Seen',
    description:
      'A gift for the family that drives somewhere new every summer: a poster of the provinces and territories they have been to, with their own title and years. Colour in all 13 on the free Canada map, go a level deeper and tick the cities, parks and landmarks inside each one, then download a print-ready PDF. Free to make, no sign-up. #familytravel #canadatravel #travelgifts',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.gifts,
    alt: 'A framed map poster of Canada titled Our Road Trips, with a red bow on the corner and a tag reading Every summer, one more province.',
    tags: ['Family travel', 'Canada travel', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 16 · a housewarming

const giftHousewarming = pin(
  'housewarming-gift-travel-map-poster',
  SEAFOAM,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Housewarming gift',
      lines: ['A new wall needs', '[one good map]'],
      mark: RED,
      settings: { template: 'modern-cartographer', format: 'print-wide', title: 'Where We’ve Been', name: 'Sample travellers', dates: '2013–2026', accent: 'cobalt' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 630,
      frame: '#3A3A3C',
      bow: [BLUE, '#1F3FB8'],
      tagLines: ['For the new place'],
      badge: ['Ready', 'to frame'],
      badgeFill: YELLOW,
      design: 'Modern Cartographer',
      points: ['Their countries', 'Four designs', 'Print-ready PDF'],
      cta: 'Make the poster',
    }),
  {
    title: 'Housewarming Gift Idea: A Travel Map Poster for the New Wall',
    description:
      'A housewarming gift with something to say: a map of every country they have been to, ready to hang in the new place. Pick the countries on WorldTripMap, add a title and the years, choose one of four designs and download a print-ready PDF in the shape that fits a standard frame. Free to make, no sign-up. #housewarminggift #travelgifts #wallart',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed light world map poster titled Where We’ve Been, with a blue bow on the corner and a tag reading For the new place.',
    tags: ['Housewarming gift', 'Travel gifts', 'Wall art'],
  },
);

// ------------------------------------------------------------------ 17 · four designs

const fourDesigns = pin(
  'four-travel-map-poster-designs',
  VANILLA,
  async (p, t) => {
    topBar(p, t, 'Travel map posters');
    const head = shout(p, ['Four designs.', 'Which one suits', '[your wall]?'], M, 124, 112, t.ink, { mark: RED, markInk: WARM });
    const designs: [string, Partial<PosterSettings>, string][] = [
      ['Midnight Atlas', { template: 'midnight-atlas', accent: 'gold' }, '#14161B'],
      ['Nordic Explorer', { template: 'nordic-explorer', accent: 'forest' }, '#2B2622'],
      ['Modern Cartographer', { template: 'modern-cartographer', accent: 'cobalt' }, '#E8E2D6'],
      ['Travel Journal', { template: 'travel-journal', accent: 'brick' }, '#2A211B'],
    ];
    const visited = sample('world-midnight-atlas').visited;
    const gap = 30;
    const cellW = (W - M * 2 - gap) / 2;
    const posterW = cellW - 72;
    const overlays = [];
    const top = head.y + 70;
    let rowY = top;
    for (const [i, [label_, settings, frame]] of designs.entries()) {
      const poster = await posterPng({ ...settings, format: 'print-wide', title: 'Places I’ve Been', name: 'Sample traveller' }, 'world', visited, [], posterW);
      const frameW = 11;
      const mat = 22;
      const ow = poster.w + (frameW + mat) * 2;
      const oh = poster.h + (frameW + mat) * 2;
      const x = M + (i % 2) * (cellW + gap) + (cellW - ow) / 2;
      if (i === 2) rowY = top + oh + 92;
      overlays.push(...(await framed(poster, x, rowY, frame, frameW, mat)));
      p.text(label_, x + ow / 2, rowY + oh + 44, p.fit(label_, anton(34, K, { anchor: 'middle' }), cellW - 10, 22));
    }
    p.text('Every design takes the same map, your title and your years. Shown with sample data.', W / 2, FLOOR + 8, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Try all four free');
    return { overlays };
  },
  {
    title: '4 Travel Map Poster Designs: Which One Suits Your Wall?',
    description:
      'The same countries, four ways: Midnight Atlas is dark and gold, Nordic Explorer is calm and muted, Modern Cartographer is clean and bright, and Travel Journal looks like a page from an old notebook. Each takes your own countries, your title and your travel years, and downloads as a print-ready PDF. Free to make on WorldTripMap, with no sign-up. #travelposter #wallart #homedecor',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Four framed world map posters side by side in the four designs: Midnight Atlas, Nordic Explorer, Modern Cartographer and Travel Journal.',
    tags: ['Travel poster', 'Wall art', 'Home decor'],
  },
);

// ------------------------------------------------------------------ 18 · home or print shop

const homeOrShop = pin(
  'print-at-home-or-at-a-print-shop',
  SKY,
  (p, t) => {
    topBar(p, t, 'Printing a map poster');
    const head = shout(p, ['Print at home,', 'or at a [print shop]?'], M, 124, 116, t.ink, { mark: RED, markInk: WARM });
    const cols: [string, string, string[]][] = [
      ['AT HOME', 'Letter or A4', ['Leave bleed off', 'Borderless, or trim the margin', 'Set quality to best or photo', 'Tell the printer the paper']],
      ['PRINT SHOP', 'Up to 18×24 in', ['Send the PDF, not the image', 'Tick 3 mm bleed so they can trim', 'Matte, 170 to 230 gsm', 'Standard sRGB is fine']],
    ];
    const gap = 26;
    const cw = (W - M * 2 - gap) / 2;
    const top = head.y + 56;
    const ch = FLOOR - 60 - top;
    cols.forEach(([title, sub, points], i) => {
      const x = M + i * (cw + gap);
      card(p, { x, y: top, w: cw, h: ch }, { fill: WARM, shadow: 12 });
      p.rect(x, top, cw, 86, { fill: i === 0 ? K : RED });
      p.text(title, x + cw / 2, top + 58, anton(44, WARM, { anchor: 'middle' }));
      p.text(sub, x + cw / 2, top + 126, bold(25, K, { anchor: 'middle' }));
      // The points share out the card's height, rather than bunching at the top.
      const first = top + 196;
      const step = (top + ch - 56 - first) / (points.length - 1);
      points.forEach((point, k) => {
        const y = first + k * step;
        p.circle(x + 40, y, 17, { fill: i === 0 ? RED : K });
        check(p, x + 40.5, y + 1, 19, WARM, 4);
        const lines = p.wrap(point, bold(25, K), cw - 100, 2);
        lines.forEach((line, j) => p.text(line, x + 70, y + 9 + j * 32, bold(25, K)));
      });
    });
    p.text('Both from the same free PDF. Full guide on worldtripmap.com.', W / 2, FLOOR - 16, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Read the print guide');
  },
  {
    title: 'Print a Map Poster at Home or at a Print Shop? What Changes',
    description:
      'At home: leave the bleed off, choose borderless or trim the white margin, set the quality to best or photo and tell the printer which paper is loaded. At a print shop: send the PDF rather than the image, tick the 3 mm bleed box so a trim that lands a hair off leaves no white sliver, and ask for matte paper of 170 to 230 gsm. Both come from the same free file. #printables #posterprinting #wallart',
    link: `${SITE}/guides/print-a-travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Two columns comparing printing a map poster at home and at a print shop, with four points under each.',
    tags: ['Printables', 'Poster printing', 'Wall art'],
  },
);

// ------------------------------------------------------------------ 19 · what to call it

const TITLE_IDEAS = [
  'Places I’ve Been', 'Everywhere, So Far', 'Our Adventures', 'The World, So Far',
  'Been There', 'Where We’ve Been', 'A Lifetime of Travel', 'Our Road Trips',
  'Twenty Years of Travel', 'Home and Away', 'The Map of Us', 'Still Counting',
];

const titleIdeas = pin(
  'what-to-write-on-a-travel-map-poster',
  CORAL,
  (p, t) => {
    rays(p, W / 2, 300, t.tint, 20);
    topBar(p, t, 'Travel map posters');
    const lines = ['What to write', 'on your', '[poster]'];
    const head = shout(p, lines, M, 124, 128, t.ink, { mark: YELLOW, markInk: K });
    headBadge(p, lines, head, ['12', 'ideas'], YELLOW);
    const top = head.y + 80;
    const gap = 20;
    const cw = (W - M * 2 - gap) / 2;
    const rows = TITLE_IDEAS.length / 2;
    const rh = (FLOOR - 54 - top - gap * (rows - 1)) / rows;
    TITLE_IDEAS.forEach((idea, i) => {
      const x = M + (i % 2) * (cw + gap);
      const y = top + Math.floor(i / 2) * (rh + gap);
      const tilt = [-1.2, 1.1, 0.9, -1.4, 1.3, -0.8][i % 6];
      p.group({ transform: rotate(tilt, x + cw / 2, y + rh / 2) }, () => {
        card(p, { x, y, w: cw, h: rh }, { fill: WARM, shadow: 8 });
        p.text(`“${idea}”`, x + cw / 2, y + rh / 2 + 14, p.fit(`“${idea}”`, hand(44, K, { anchor: 'middle' }), cw - 34, 26));
      });
    });
    p.text('Add your name and the years underneath, and the poster dates itself.', W / 2, FLOOR + 8, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Make yours free');
  },
  {
    title: 'What to Write on a Travel Map Poster: 12 Title Ideas',
    description:
      'The hardest part of a travel map poster is the title. Twelve that work: Places I’ve Been, Everywhere So Far, Our Adventures, The World So Far, Been There, Where We’ve Been, A Lifetime of Travel, Our Road Trips, Twenty Years of Travel, Home and Away, The Map of Us, and Still Counting. Add a name and the years underneath and the poster dates itself. Free to make on WorldTripMap. #travelposter #wallart #giftideas',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'Twelve handwritten title ideas for a travel map poster on separate cards, such as Places I’ve Been and Still Counting.',
    tags: ['Travel poster', 'Wall art', 'Gift ideas'],
  },
);

// ------------------------------------------------------------------ 20 · the Prairies

const prairies = pin(
  'prairie-bucket-list-manitoba-saskatchewan',
  LIME,
  (p, t) =>
    placesPin(p, t, {
      tag: 'Canada bucket list',
      lines: ['Prairie bucket list:', '[17 places]'],
      mark: RED,
      provinces: [
        { id: 'CA-MB', label: 'Manitoba', fill: YELLOW },
        { id: 'CA-SK', label: 'Saskatchewan', fill: SALMON },
      ],
      centre: [-101, 53],
      view: [-114, 46.4, -87, 61.5],
      note: 'Every national park in both provinces is on the list. Tick them on a free map of Canada.',
      badge: { lines: ['2', 'provinces'], fill: MINT },
      cta: 'Tick them off',
    }),
  {
    title: 'Prairie Bucket List: 17 Places to See in Manitoba and Saskatchewan',
    description:
      'Seventeen places to see across Manitoba and Saskatchewan: Winnipeg, The Forks, the Canadian Museum for Human Rights, Churchill for the polar bears, Assiniboine Park, Saskatoon, Regina, Wanuskewin Heritage Park, the RCMP Heritage Centre, Cypress Hills, the Tunnels of Moose Jaw and Wascana Centre, plus every national park in both provinces and Pimachiowin Aki, a UNESCO World Heritage Site. #canadatravel #manitoba #saskatchewan',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A map of Manitoba and Saskatchewan with a checklist of seventeen places to see in the two provinces, from Churchill to Grasslands National Park.',
    tags: ['Canada travel', 'Manitoba', 'Saskatchewan'],
  },
);

// ------------------------------------------------------------------ 21 · the North

const north = pin(
  'canadas-north-bucket-list',
  OCEAN,
  (p, t) =>
    placesPin(p, t, {
      tag: 'Canada bucket list',
      lines: ['Canada’s North:', '[29 places]'],
      mark: YELLOW,
      provinces: [
        { id: 'CA-YT', label: 'Yukon', fill: YELLOW },
        { id: 'CA-NT', label: 'Northwest Terr.', fill: SALMON },
        { id: 'CA-NU', label: 'Nunavut', fill: MINT },
      ],
      centre: [-105, 68],
      view: [-145, 58, -62, 80],
      note: 'The three territories are 39% of Canada. Tick them on a free map of Canada.',
      badge: { lines: ['3', 'territories'], fill: SKYBLUE },
      cta: 'Tick them off',
    }),
  {
    title: 'Canada’s North Bucket List: 29 Places in Yukon, NWT and Nunavut',
    description:
      'Twenty-nine places to see in Canada’s three territories: Whitehorse, Carcross and Tombstone Territorial Park in Yukon; Yellowknife, Great Slave Lake and Tuktoyaktuk on the Arctic Ocean in the Northwest Territories; Iqaluit, Pond Inlet and Pangnirtung in Nunavut. Every national park in the three is on the list, from Kluane in Yukon to Quttinirpaaq on Ellesmere Island. #canadatravel #yukon #nunavut',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A map of Yukon, the Northwest Territories and Nunavut with a checklist of twenty-nine places to see across the three territories.',
    tags: ['Canada travel', 'Yukon', 'Nunavut'],
  },
);

// ------------------------------------------------------------------ schedule

/** Seven days, three a day: a fact or quiz, a checklist or poster, and a gift. */
const SCHEDULE: Pin[][] = [
  [newestCountry, missingContinent, giftGrandparents],
  [sovietNow, fourDesigns, stockingStuffer],
  [africaQuiz, goneButTicked, giftHasEverything],
  [yugoslaviaNow, titleIdeas, giftRoadTrip],
  [lonelyLetters, prairies, giftHousewarming],
  [southAmericaQuiz, yearAhead, homeOrShop],
  [sevenInADay, shortNames, north],
];

await buildWeek(SCHEDULE, OUT, ONLY);
