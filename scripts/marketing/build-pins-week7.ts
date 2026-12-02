/**
 * Pinterest pins, seventh week: 30 pins at 2000 × 3000, three a day for ten days.
 *
 *   npm run geo:fetch                                    (once: the Natural Earth files)
 *   npx tsx scripts/marketing/build-pins-week7.ts <out-dir> [pin-id,pin-id…]
 *
 * The look is week four's pop-kit again, with the layouts built up over weeks five and six. New
 * here: a poster with its own parts called out, and two outlines drawn to one scale to compare.
 *
 * Every figure on a pin comes from the site's data files or from the guide the pin links to:
 *   - countries and continents: src/data/definitions/world.ts (the UN's list of 195 and its regions)
 *   - admissions to the United Nations and the member states that ended:
 *     src/data/reference/un-membership.ts (un.org and the Dag Hammarskjöld Library)
 *   - Canada's 13, their areas and their regions: src/data/definitions/canada.ts (Statistics Canada)
 *   - land areas: src/data/reference/land-area.ts (World Bank)
 *   - shapes: Natural Earth 5.1.2, each drawn in an equal-area projection centred on itself
 * The copy for each pin is written answer first, with its source, to pins.json.
 */
import { CANADA_PLACES } from '../../src/data/definitions/canada-places';
import { WORLD_GROUPS, WORLD_UNITS } from '../../src/data/definitions/world';
import { CANADA_GROUPS, CANADA_REGIONS, CANADA_TOTAL_AREA_KM2 } from '../../src/data/definitions/canada';
import { LAND_AREA_YEAR, LAND_KM2, LARGEST_TEN, WORLD_LAND_KM2 } from '../../src/data/reference/land-area';
import { ADMISSIONS, FORMER_STATES } from '../../src/data/reference/un-membership';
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
  LAVENDER, LILAC, LIME, mapColour, MINT, NE, NIGHT, OCEAN, PEACH, perforated, PINK, provinceShape, rays, RED, regionMap, SALMON, SEAFOAM, shout,
  SKY, SKYBLUE, sticker, SUN, TANGERINE, TEAL, topBar, VANILLA, WARM, YELLOW, type Pop, type Shape,
} from './pop-kit';

const OUT = process.argv[2] ?? 'pins-week7';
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
  /** Mark the sample's countries as places to go rather than places visited. */
  wish?: boolean;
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
  const poster = await posterPng(g.settings, g.map, g.wish ? [] : s.visited, g.wish ? s.visited : [], g.posterW);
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
      const bx = corner === 'top-left' ? fx - 6 : fx + ow - 44;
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
  });
  s.parts.forEach((_, i) => {
    if (i < s.parts.length - 1) p.text('+', M + i * (cw + gap) + cw + gap / 2, top + ch / 2 + 22, anton(64, t.ink, { anchor: 'middle' }));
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

const fmt = (n: number) => Math.round(n).toLocaleString('en-GB');
const pct = (km2: number) => `${((km2 / CANADA_TOTAL_AREA_KM2) * 100).toFixed(1)}%`;
const groupArea = (id: string) => CANADA_REGIONS.filter((r) => r.group === id).reduce((n, r) => n + r.areaKm2, 0);
const letters = (s: string) => s.replace(/[^A-Za-zÀ-ÿ]/g, '').length;
const S_COUNTRIES = COUNTRIES.filter((u) => u.name.startsWith('S')).map((u) => u.name);

// ------------------------------------------------------------------ an annotated poster

interface Callouts {
  tag: string;
  lines: string[];
  mark: string;
  settings: Partial<PosterSettings>;
  sampleId: string;
  frame: string;
  /** Each note points at a spot on the poster, given as fractions of its width and height. */
  notes: { at: [number, number]; text: string }[];
  foot: string;
  cta: string;
}

/** A poster with lines drawn out to short notes, to say what is actually on it. */
async function calloutPoster(p: Painter, t: Pop, c: Callouts): Promise<Layers> {
  topBar(p, t, c.tag);
  const head = shout(p, c.lines, M, 124, 122, t.ink, { mark: c.mark, markInk: K });
  const poster = await posterPng({ ...c.settings, format: 'print-wide' }, 'world', sample(c.sampleId).visited, [], 740);
  const frameW = 13;
  const mat = 26;
  const ow = poster.w + (frameW + mat) * 2;
  const oh = poster.h + (frameW + mat) * 2;
  const fx = (W - ow) / 2;
  const fy = head.y + 58;
  const overlays = await framed(poster, fx, fy, c.frame, frameW, mat);
  // Numbered pointers on the poster itself, with the key under it.
  const marks = c.notes.map((note, i) => ({
    i,
    text: note.text,
    x: fx + frameW + mat + poster.w * note.at[0],
    y: fy + frameW + mat + poster.h * note.at[1],
  }));
  const keyTop = fy + oh + 26;
  const rows = Math.ceil(marks.length / 2);
  const rowH = (FLOOR - 36 - keyTop) / rows;
  const colW = (W - M * 2) / 2;
  for (const m of marks) {
    const kx = M + (m.i % 2) * colW;
    const ky = keyTop + Math.floor(m.i / 2) * rowH;
    p.circle(kx + 22, ky + rowH / 2 - 6, 20, { fill: K });
    p.text(String(m.i + 1), kx + 22, ky + rowH / 2 + 3, anton(26, WARM, { anchor: 'middle', tracking: 0 }));
    const spec = bold(24, t.ink);
    p.wrap(m.text, spec, colW - 76, 2).forEach((line, k) => p.text(line, kx + 52, ky + rowH / 2 - 2 + k * 29, spec));
  }
  p.text(c.foot, W / 2, FLOOR + 4, sans(21, t.soft, { anchor: 'middle' }));
  band(p, t, c.cta);
  // The numbers sit on the poster, so they are drawn over it rather than under.
  return {
    overlays,
    over: (q) => {
      for (const m of marks) {
        q.circle(m.x, m.y, 18, { fill: t.accent, stroke: K, strokeWidth: 3.5 });
        q.text(String(m.i + 1), m.x, m.y + 8.5, anton(24, K, { anchor: 'middle', tracking: 0 }));
      }
    },
  };
}

// ------------------------------------------------------------------ two shapes, one scale

interface Duels {
  tag: string;
  lines: string[];
  mark: string;
  lead: string;
  pairs: [string, string][];
  answers: string[];
  note: string;
  cta: string;
}

/** Four pairs of outlines, each pair drawn to one scale, with the answers upside down. */
function duelPin(p: Painter, t: Pop, d: Duels): void {
  rays(p, W / 2, 250, t.tint, 22);
  topBar(p, t, d.tag);
  const head = shout(p, d.lines, M, 124, 134, t.ink, { mark: d.mark, markInk: WARM });
  p.text(d.lead, M, head.y + 52, bold(27, t.ink));
  const top = head.y + 92;
  const gap = 26;
  const cw = (W - M * 2 - gap) / 2;
  const ch = (1216 - top - gap) / 2;
  d.pairs.forEach((pair, i) => {
    const x = M + (i % 2) * (cw + gap);
    const y = top + Math.floor(i / 2) * (ch + gap);
    card(p, { x, y, w: cw, h: ch }, { shadow: 10 });
    const shapes = pair.map((id) => countryShape(id));
    const boxW = cw / 2 - 34;
    const boxH = ch - 150;
    const s = Math.min(...shapes.map((sh) => fitScale(sh, boxW, boxH)));
    shapes.forEach((sh, k) => {
      const cx = x + cw / 4 + (k * cw) / 2 + (k ? -6 : 6);
      drawShape(p, sh, cx, y + 44 + boxH / 2, s, { fill: k ? SKYBLUE : SALMON, shadow: 4 });
      const who = name(pair[k]);
      p.text(who, cx + (k ? 10 : -10), y + ch - 46, p.fit(who, anton(31, K, { anchor: 'middle' }), cw / 2 - 62, 20));
    });
    p.circle(x + cw / 2, y + ch - 56, 25, { fill: K });
    p.text('or', x + cw / 2, y + ch - 45.5, anton(24, YELLOW, { anchor: 'middle' }));
    p.circle(x + 36, y + 36, 21, { fill: K });
    p.text(String(i + 1), x + 36, y + 46.5, anton(25, WARM, { anchor: 'middle', tracking: 0 }));
  });
  answers(p, t, [d.answers.slice(0, 2).join('   ·   '), d.answers.slice(2).join('   ·   ')], 1292);
  p.text(d.note, W - M, 1352, bold(15, t.soft, { anchor: 'end' }));
  band(p, t, d.cta);
}

// ------------------------------------------------------------------ 1 · the Middle East

const middleEastQuiz = pin(
  'guess-the-country-middle-east-shapes',
  TANGERINE,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · the Middle East',
      lines: ['Guess the country', 'by its [outline]'],
      mark: YELLOW,
      edition: 'Middle East',
      shapes: [countryShape('SAU'), countryShape('TUR'), countryShape('ISR'), countryShape('JOR'), countryShape('OMN'), countryShape('ARE')],
      answers: ['Saudi Arabia', 'Türkiye', 'Israel', 'Jordan', 'Oman', 'United Arab Emirates'],
      cta: 'Map your countries',
      badge: ['6 out', 'of 6?'],
      badgeFill: BLUE,
    }),
  {
    title: 'Guess the Country by Its Shape: Middle East Quiz (6 Outlines)',
    description:
      'Six countries of the Middle East as outlines, with no names and no borders to help. The answers are printed upside down at the bottom: Saudi Arabia, Türkiye, Israel, Jordan, Oman and the United Arab Emirates. Every shape is drawn from Natural Earth map data in an equal-area projection centred on the country itself, so nothing is stretched. The United Nations counts all six in Asia. #geographyquiz #mapquiz #middleeast',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps showing the outlines of Saudi Arabia, Türkiye, Israel, Jordan, Oman and the United Arab Emirates to name.',
    tags: ['Geography quiz', 'Trivia', 'Middle East'],
  },
);

// ------------------------------------------------------------------ 2 · how much of Canada

const canadaShare = pin(
  'how-much-of-canada-have-you-actually-seen',
  OCEAN,
  (p, t) =>
    countRows(p, t, {
      tag: 'Canada facts',
      lines: ['How much of', 'Canada have', 'you [seen]?'],
      mark: YELLOW,
      rows: CANADA_GROUPS.map((g) => ({
        left: `${g.name} (${CANADA_REGIONS.filter((r) => r.group === g.id).length})`,
        right: pct(groupArea(g.id)),
      })),
      total: { left: 'ALL 13, LAND AND WATER', right: '100%' },
      note: `Canada covers ${fmt(CANADA_TOTAL_AREA_KM2)} km², fresh water included. Source: Statistics Canada.`,
      badge: { lines: ['Count', 'yours'], fill: RED },
      cta: 'Map your provinces',
    }),
  {
    title: 'How Much of Canada Have You Actually Seen? The 5 Regions by Area',
    description:
      'Three provinces can be 5% of Canada or 60% of it. The North is the largest share at 39.3% across Yukon, the Northwest Territories and Nunavut, then Central Canada at 26.2%, the Prairies at 19.6%, the West Coast at 9.5% and the four Atlantic provinces at 5.4%. The whole country is 9,984,670 km², fresh water included. Tick what you have seen on the free Canada map. Source: Statistics Canada. #canada #canadatravel #canadafacts',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A card listing Canada’s five regions with each one’s share of the country’s area, from the North at 39.3% to Atlantic Canada at 5.4%.',
    tags: ['Canada', 'Canada travel', 'Canada facts'],
  },
);

// ------------------------------------------------------------------ 3 · for Mum

const giftMum = pin(
  'christmas-gift-for-mum-who-loves-to-travel',
  BERRY,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For Mum:', 'every trip,', '[one frame]'],
      mark: YELLOW,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'Mum’s Travels', name: 'Sample traveller', dates: '1984–2026', accent: 'brick' },
      map: 'world',
      sampleId: 'world-travel-journal',
      posterW: 630,
      frame: '#2A211B',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['To: Mum', 'From: all of us'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['Her countries', 'Her years', 'Print-ready PDF'],
      cta: 'Make her map',
      tagAt: [0.94, 0.72],
    }),
  {
    title: 'Christmas Gift for Mum: A Map of Everywhere She’s Travelled',
    description:
      'A Christmas gift for a mum who has been collecting trips for decades: a poster of every country she has been to, with her own title and the years across the bottom. Ask her where she has been, colour it in on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and the asking is half the gift. #christmasgifts #giftsformum #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Mum’s Travels with the years 1984 to 2026, a gold bow on the corner and a tag reading To: Mum.',
    tags: ['Christmas gifts', 'Gifts for mum', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 4 · four Guineas

const sameNames = pin(
  'four-countries-called-guinea',
  LIME,
  (p, t) =>
    tileGrid(p, t, {
      tag: 'Geography quiz · names',
      lines: ['Four countries', 'are called', '[Guinea]'],
      mark: RED,
      tiles: COUNTRIES.filter((u) => u.name.includes('Guinea')).map((u) => ({
        big: u.name,
        small: (WORLD_GROUPS.find((g) => g.id === u.group)?.name ?? '').toUpperCase(),
      })),
      cols: 2,
      ratio: 0.75,
      fills: [YELLOW, SALMON, MINT, SKYBLUE],
      note: 'Two countries are called Congo and two are called Korea. None of them is the same place.',
      badge: { lines: ['Name', 'all 4?'], fill: RED },
      cta: 'Tick the ones you know',
    }),
  {
    title: '4 Countries Have “Guinea” in Their Name. Can You Name Them All?',
    description:
      'Guinea, Guinea-Bissau and Equatorial Guinea are three separate countries in Africa, and Papua New Guinea is a fourth, in Oceania. None of them is the same place. While you are counting: two countries are called Congo, Congo and DR Congo, and two are called Korea. It is the easiest way to get your country count wrong. #geographyquiz #trivia #travelfacts',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.geography,
    alt: 'Four cards naming the four countries with Guinea in their name: Equatorial Guinea, Guinea, Guinea-Bissau and Papua New Guinea.',
    tags: ['Geography quiz', 'Trivia', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 5 · what is on a poster

const posterParts = pin(
  'whats-on-a-travel-map-poster',
  VANILLA,
  (p, t) =>
    calloutPoster(p, t, {
      tag: 'Travel map posters',
      lines: ['What goes on', 'your [poster]'],
      mark: RED,
      settings: { template: 'midnight-atlas', title: 'Places I’ve Been', name: 'Sample traveller', dates: '2004–2026', accent: 'gold' },
      sampleId: 'world-midnight-atlas',
      frame: '#14161B',
      notes: [
        { at: [0.048, 0.1], text: 'Your own title' },
        { at: [0.048, 0.245], text: 'Your name and the years' },
        { at: [0.7, 0.1], text: 'The count, out of 195' },
        { at: [0.7, 0.255], text: 'Your share of the world' },
        { at: [0.33, 0.47], text: 'Every country you ticked' },
        { at: [0.058, 0.878], text: 'The names along the foot' },
      ],
      foot: 'Turn off the labels, the list or the seal before you download.',
      cta: 'Make yours free',
    }),
  {
    title: 'What’s Actually on a Travel Map Poster? Every Part, Labelled',
    description:
      'A travel map poster carries more than the map: your own title, your name and travel years, the number of countries out of 195, your share of the world by land area, every country you ticked in a colour you choose, and the list of names along the bottom. Each part can be turned off before you download, and the preview is drawn by the same code that makes the file, so what you see is what prints. Free on WorldTripMap. #travelposter #wallart #printables',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'A framed world map poster with lines drawn out to notes naming each part: the title, the name and years, the count, the share of the world and the list of countries.',
    tags: ['Travel poster', 'Wall art', 'Printables'],
  },
);

// ------------------------------------------------------------------ 6 · Southeast Asia

const seAsiaQuiz = pin(
  'guess-the-country-southeast-asia-shapes',
  SEAFOAM,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · Southeast Asia',
      lines: ['Can you name', 'these [six]?'],
      mark: RED,
      edition: 'SE Asia',
      shapes: [countryShape('MYS'), countryShape('KHM'), countryShape('MMR'), countryShape('SGP'), countryShape('LAO'), countryShape('BRN')],
      answers: ['Malaysia', 'Cambodia', 'Myanmar', 'Singapore', 'Laos', 'Brunei'],
      cta: 'Map your countries',
      badge: ['Harder', 'than it looks'],
      badgeFill: YELLOW,
    }),
  {
    title: 'Southeast Asia Map Quiz: Name 6 Countries by Their Shape',
    description:
      'Six countries of Southeast Asia drawn as outlines: Malaysia in two pieces, Cambodia, Myanmar, Singapore, Laos and Brunei. The answers are upside down at the bottom. Each shape comes from Natural Earth map data in an equal-area projection centred on the country, so the proportions are true, even for the small ones. Asia holds 48 of the 195 countries. #geographyquiz #mapquiz #southeastasia',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps showing the outlines of Malaysia, Cambodia, Myanmar, Singapore, Laos and Brunei to name.',
    tags: ['Geography quiz', 'Trivia', 'Southeast Asia'],
  },
);

// ------------------------------------------------------------------ 7 · 26 with S

const sCountries = pin(
  'the-26-countries-that-start-with-s',
  LAVENDER,
  (p, t) =>
    tickList(p, t, {
      tag: 'Travel checklist',
      lines: ['26 countries', 'start with', '[the letter S]'],
      mark: YELLOW,
      groups: [
        { head: '', items: S_COUNTRIES.slice(0, 13) },
        { head: '', items: S_COUNTRIES.slice(13) },
      ],
      cols: 2,
      note: 'More than any other letter. M has 18, B has 17, and no country starts with W or X.',
      badge: { lines: ['How', 'many?'], fill: RED },
      cta: 'Tick yours off',
    }),
  {
    title: 'The 26 Countries That Start With S (More Than Any Other Letter)',
    description:
      'Twenty-six of the 195 countries start with S, more than any other letter: Saint Kitts and Nevis, Saint Lucia, Saint Vincent and the Grenadines, Samoa, San Marino, São Tomé and Príncipe, Saudi Arabia, Senegal, Serbia, Seychelles, Sierra Leone, Singapore, Slovakia, Slovenia, Solomon Islands, Somalia, South Africa, South Korea, South Sudan, Spain, Sri Lanka, Sudan, Suriname, Sweden, Switzerland and Syria. M is next with 18. How many have you been to? #travelchecklist #geography #trivia',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A checklist of the 26 countries whose names start with the letter S, in two columns with a box beside each one.',
    tags: ['Travel checklist', 'Geography', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 8 · for a brother

const giftBrother = pin(
  'christmas-gift-for-a-brother-who-travels',
  COBALT,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For the brother', 'who [never writes]'],
      mark: YELLOW,
      settings: { template: 'modern-cartographer', format: 'print-wide', title: 'Still Out There', name: 'Sample traveller', dates: '2012–2026', accent: 'cobalt' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 630,
      frame: '#3A3A3C',
      bow: [RED, '#D63C20'],
      tagLines: ['Call home sometime'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Modern Cartographer',
      points: ['His countries', 'His years', 'Print-ready PDF'],
      cta: 'Make his map',
      bowAt: 'top-left',
    }),
  {
    title: 'Christmas Gift for a Brother Who Travels: A Map of Where He’s Been',
    description:
      'A Christmas gift for the brother who is always off somewhere: a poster of every country he has been to, with a title of your own and the years underneath. Work out his countries, colour them in on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and it beats another pair of socks. #christmasgifts #giftsforhim #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed light world map poster titled Still Out There with a red bow on the top left corner and a tag reading Call home sometime.',
    tags: ['Christmas gifts', 'Gifts for him', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 9 · Quebec and Europe

const QC = CANADA_REGIONS.find((r) => r.id === 'CA-QC')!;
const QC_RIVALS = ['ESP', 'FRA', 'DEU'];
const QC_RIVAL_SUM = QC_RIVALS.reduce((n, id) => n + LAND_KM2[id], 0);

const quebecVsEurope = pin(
  'quebec-is-bigger-than-spain-france-and-germany',
  SUN,
  (p, t) =>
    sumCard(p, t, {
      tag: 'Canada facts',
      lines: ['Quebec is bigger', 'than these three', '[put together]'],
      mark: RED,
      parts: QC_RIVALS.map((id, i) => ({ big: fmt(LAND_KM2[id]), small: `${name(id)}, km² of land`, fill: [YELLOW, SALMON, MINT][i] })),
      total: { big: fmt(QC.areaKm2), small: `QUEBEC, KM² — ${fmt(QC.areaKm2 - QC_RIVAL_SUM)} KM² MORE THAN ALL THREE` },
      note: `Quebec: Statistics Canada, land and fresh water. The three: World Bank land area, ${LAND_AREA_YEAR}.`,
      cta: 'See all 13',
    }),
  {
    title: 'Quebec Is Bigger Than Spain, France and Germany Put Together',
    description:
      'Quebec covers 1,542,056 km². Spain (499,714 km²), France (538,950) and Germany (349,360) come to 1,388,024 between them, so Quebec is larger by over 154,000 km² — and it is one province out of Canada’s 13. Add Italy and Europe finally edges ahead. Quebec’s area includes fresh water: Statistics Canada. Land areas: World Bank, 2022. #canada #canadafacts #geography',
    link: `${SITE}/guides/canada-provinces-and-territories/`,
    board: BOARDS.canadaChecklists,
    alt: 'Three cards giving the land areas of Spain, France and Germany added together, under a black band showing Quebec’s larger area.',
    tags: ['Canada', 'Canada facts', 'Geography'],
  },
);

// ------------------------------------------------------------------ 10 · the three Uniteds

const unitedCountries = pin(
  'three-countries-start-with-united',
  SKY,
  (p, t) =>
    tileGrid(p, t, {
      tag: 'Geography quiz · names',
      lines: ['Three countries', 'start with', '[“United”]'],
      mark: YELLOW,
      tiles: COUNTRIES.filter((u) => u.name.startsWith('United')).map((u) => ({
        big: u.name,
        small: (WORLD_GROUPS.find((g) => g.id === u.group)?.name ?? '').toUpperCase(),
      })),
      cols: 1,
      ratio: 0.32,
      fills: [YELLOW, SALMON, MINT],
      note: 'Three more start with “Saint”, all of them in the Caribbean.',
      badge: { lines: ['All 3', 'ticked?'], fill: RED },
      cta: 'Count your countries',
    }),
  {
    title: 'Only 3 Countries Start With “United”. Can You Name Them?',
    description:
      'Three of the 195 countries start with the word United: the United Arab Emirates in Asia, the United Kingdom in Europe and the United States in North America. Three more start with Saint, all of them in the Caribbean: Saint Kitts and Nevis, Saint Lucia and Saint Vincent and the Grenadines. Counted from the United Nations’ 193 member states plus the Holy See and Palestine. #geographyquiz #trivia #travelfacts',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'Three cards naming the only countries that start with United: the United Arab Emirates, the United Kingdom and the United States.',
    tags: ['Geography quiz', 'Trivia', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 11 · a gift to email

const giftByEmail = pin(
  'a-christmas-gift-you-can-email',
  CORAL,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Late gift idea',
      lines: ['A gift you can', 'send [tonight]'],
      mark: YELLOW,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Everywhere You’ve Been', name: 'Sample traveller', dates: '2011–2026', accent: 'forest' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 620,
      frame: '#2B2622',
      bow: [RED, '#D63C20'],
      tagLines: ['Print it when', 'you get home'],
      badge: ['No', 'postage'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['Make it in minutes', 'Email the PDF', 'They print and frame'],
      cta: 'Make the file',
      bowAt: 'bottom-right',
      tagAt: [0.9, 0.3],
    }),
  {
    title: 'A Christmas Gift You Can Email Tonight: Their Travel Map as a PDF',
    description:
      'For a gift that has to arrive by Thursday and has not been bought yet: make a poster of every country they have been to, download the print-ready PDF and email it. They print it at home on Letter or A4, or take the file to a print shop for a larger size. Free to make on WorldTripMap, no sign-up, and nothing has to be posted. #lastminutegifts #christmasgifts #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Everywhere You’ve Been with a red bow at the lower corner and a tag reading Print it when you get home.',
    tags: ['Last minute gifts', 'Christmas gifts', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 12 · Central America

const centralAmericaQuiz = pin(
  'guess-the-country-central-america-caribbean-shapes',
  LIME,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · the Americas',
      lines: ['Name these six', '[countries]'],
      mark: RED,
      edition: 'Americas',
      shapes: [countryShape('GTM'), countryShape('PAN'), countryShape('CRI'), countryShape('DOM'), countryShape('HTI'), countryShape('BHS')],
      answers: ['Guatemala', 'Panama', 'Costa Rica', 'Dominican Republic', 'Haiti', 'Bahamas'],
      cta: 'Map your countries',
      badge: ['All 6', 'right?'],
      badgeFill: SALMON,
    }),
  {
    title: 'Central America and the Caribbean: Name These 6 Countries by Shape',
    description:
      'Six countries between Mexico and Colombia drawn as outlines: Guatemala, Panama, Costa Rica, the Dominican Republic, Haiti and the Bahamas. The answers are upside down at the bottom. Haiti and the Dominican Republic share one island, which is the clue for both. North America holds 23 of the 195 countries once the Caribbean is counted in. #geographyquiz #mapquiz #caribbean',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz of six postage stamps showing the outlines of Guatemala, Panama, Costa Rica, the Dominican Republic, Haiti and the Bahamas.',
    tags: ['Geography quiz', 'Trivia', 'Caribbean'],
  },
);

// ------------------------------------------------------------------ 13 · no account

const noAccount = pin(
  'no-account-your-map-stays-on-your-device',
  EMERALD,
  (p, t) => {
    topBar(p, t, 'How it works');
    const head = shout(p, ['No account.', 'No upload.', '[Just the map.]'], M, 124, 118, t.ink, { mark: RED, markInk: WARM });
    const top = head.y + 70;
    const rows: [string, string][] = [
      ['Nothing to sign up for', 'Open the map and start ticking. There is no account and no email to give.'],
      ['It stays in your browser', 'What you mark is kept on your own device, not on a server of ours.'],
      ['Nothing leaves unless you send it', 'A share link carries the map only when you choose to make one.'],
      ['Free, and no watermark', 'The poster you download is the poster you saw on screen.'],
    ];
    const gap = 20;
    const rh = (FLOOR - 40 - top - gap * (rows.length - 1)) / rows.length;
    rows.forEach(([title, body], i) => {
      const y = top + i * (rh + gap);
      card(p, { x: M, y, w: W - M * 2, h: rh }, { fill: WARM, shadow: 10 });
      p.circle(M + 56, y + rh / 2, 30, { fill: t.accent, stroke: K, strokeWidth: 4 });
      check(p, M + 56.5, y + rh / 2 + 1, 34, K, 6);
      p.text(title, M + 110, y + rh / 2 - 6, p.fit(title, anton(42, K), W - M * 2 - 150, 24));
      p.wrap(body, bold(24, '#3C3C44'), W - M * 2 - 150, 2).forEach((line, k) => p.text(line, M + 110, y + rh / 2 + 32 + k * 30, bold(24, '#3C3C44')));
    });
    p.text('worldtripmap.com — free maps of the world, Canada and Canadian cities.', W / 2, FLOOR + 8, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Open the map');
  },
  {
    title: 'A Travel Map With No Account: Your Map Stays on Your Own Device',
    description:
      'No sign-up, no email and nothing uploaded: open the world map, tick the countries you have been to, and the map is kept in your own browser rather than on a server. It leaves your device only if you make a share link or download a poster, and the poster has no watermark. Free for the world map, the Canada map and the map of 45 Canadian cities. #travelmap #travelplanning #worldmap',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'Four cards explaining that the travel map needs no account, stays in your own browser, only leaves if you share it, and has no watermark.',
    tags: ['Travel map', 'Travel planning', 'World map'],
  },
);

// ------------------------------------------------------------------ 14 · longest names

const longestNames = pin(
  'the-longest-country-names',
  NIGHT,
  (p, t) =>
    countRows(p, t, {
      tag: 'Geography quiz · names',
      lines: ['The longest', 'country', '[names]'],
      mark: YELLOW,
      rows: [...COUNTRIES]
        .sort((a, b) => letters(b.name) - letters(a.name))
        .slice(0, 6)
        .map((u) => ({ left: u.name, right: String(letters(u.name)) })),
      total: { left: 'SHORTEST: CHAD, CUBA, FIJI, IRAN…', right: '4' },
      note: 'Letters only, spaces and punctuation left out. Ten countries have four letters or fewer.',
      badge: { lines: ['Say it', 'in one go'], fill: RED },
      cta: 'See all 195',
    }),
  {
    title: 'The Longest Country Names in the World (Saint Vincent Wins)',
    description:
      'Saint Vincent and the Grenadines is the longest country name on the list at 28 letters, then the Central African Republic at 22, Bosnia and Herzegovina at 20, and Saint Kitts and Nevis, São Tomé and Príncipe and the United Arab Emirates at 18 each. At the other end, ten countries have four letters or fewer: Chad, Cuba, Fiji, Iran, Iraq, Laos, Mali, Oman, Peru and Togo. #geographyquiz #trivia #travelfacts',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.geography,
    alt: 'A list of the six longest country names with their letter counts, from Saint Vincent and the Grenadines at 28 letters down to 18.',
    tags: ['Geography quiz', 'Trivia', 'Travel facts'],
  },
);

// ------------------------------------------------------------------ 15 · for a best friend

const giftFriend = pin(
  'christmas-gift-for-a-best-friend-who-travels',
  PINK,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For the friend', 'you [always miss]'],
      mark: YELLOW,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Go Everywhere', name: 'Sample traveller', dates: '2014–2026', accent: 'teal' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 630,
      frame: '#2B2622',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['Next one’s together'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['Their countries', 'Your message', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Christmas Gift for a Best Friend Who Travels: Their Map, Your Words',
    description:
      'A Christmas gift for the friend whose trips you follow from home: a poster of every country they have been to, with a title you choose and the years underneath. Mark the countries on WorldTripMap, pick one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and the title is where the joke goes. #christmasgifts #giftsforfriends #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Go Everywhere with a gold bow on the corner and a tag reading Next one’s together.',
    tags: ['Christmas gifts', 'Gifts for friends', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 16 · bigger, round two

const PAIRS: [string, string][] = [
  ['FRA', 'ESP'],
  ['IND', 'ARG'],
  ['KAZ', 'DZA'],
  ['ITA', 'GBR'],
];
const bigger = ([a, b]: [string, string]) => (LAND_KM2[a] > LAND_KM2[b] ? a : b);
const margin = ([a, b]: [string, string]) => Math.abs(LAND_KM2[a] - LAND_KM2[b]);

const biggerRound2 = pin(
  'which-country-is-bigger-round-2',
  TEAL,
  (p, t) =>
    duelPin(p, t, {
      tag: 'Geography quiz · round 2',
      lines: ['Which is [bigger]?'],
      mark: t.accent,
      lead: 'Four more pairs. Each pair is drawn to the same scale.',
      pairs: PAIRS,
      answers: PAIRS.map((pair, i) => `${i + 1} ${name(bigger(pair))}, by ${fmt(margin(pair))} km²`),
      note: `Land area: World Bank, ${LAND_AREA_YEAR}`,
      cta: 'Map your world',
    }),
  {
    title: 'Which Country Is Bigger? Round 2 of the Land Area Quiz',
    description:
      'France or Spain? India or Argentina? Kazakhstan or Algeria? Italy or the United Kingdom? By land area the answers are France (538,950 km² to Spain’s 499,714), India (2,973,190 to Argentina’s 2,736,690), Kazakhstan (2,699,700 to Algeria’s 2,381,740) and Italy (295,720 to the UK’s 241,930). Each pair is drawn to the same scale. Source: World Bank, 2022. #geographyquiz #geography #maps',
    link: `${SITE}/guides/what-percentage-of-the-world-have-you-visited/`,
    board: BOARDS.geography,
    alt: 'A quiz with four pairs of country outlines drawn to the same scale: France or Spain, India or Argentina, Kazakhstan or Algeria, Italy or the United Kingdom.',
    tags: ['Geography quiz', 'Geography', 'Maps'],
  },
);

// ------------------------------------------------------------------ 17 · a child's room

const kidsRoom = pin(
  'a-travel-map-for-a-childs-room',
  SKY,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea · for a child',
      lines: ['A map for the', 'wall they', '[grow up with]'],
      mark: RED,
      settings: { template: 'modern-cartographer', format: 'print-wide', title: 'Places We’ve Been', name: 'Sample family', dates: '2020–2026', accent: 'cobalt' },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      posterW: 600,
      frame: '#E8C34A',
      bow: [BLUE, '#1F3FB8'],
      tagLines: ['One per holiday'],
      badge: ['Add to', 'it later'],
      badgeFill: YELLOW,
      design: 'Modern Cartographer',
      points: ['Bright and simple', 'Print it again as it fills', 'Free PDF'],
      cta: 'Make the map',
    }),
  {
    title: 'A Travel Map Poster for a Child’s Room: Print It Again as It Fills',
    description:
      'A world map for a child’s wall that means something: colour in the countries the family has been to, add a title like Places We’ve Been, and print it. When the next holiday is done, make it again with one more country and swap the print in the frame. The Modern Cartographer design is the clearest of the four for a young reader. Free on WorldTripMap. #kidsroomdecor #familytravel #wallart',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'A world map poster titled Places We’ve Been in a bright yellow frame with a blue bow and a tag reading One per holiday.',
    tags: ['Kids room decor', 'Family travel', 'Wall art'],
  },
);

// ------------------------------------------------------------------ 18 · four this century

const thisCentury = pin(
  'only-four-countries-joined-the-un-this-century',
  TANGERINE,
  (p, t) =>
    countRows(p, t, {
      tag: 'Countries and the United Nations',
      lines: ['Only four joined', 'the UN this', '[century]'],
      mark: YELLOW,
      rows: ADMISSIONS.filter((a) => a.date >= '2001-01-01')
        .slice()
        .reverse()
        .map((a) => ({ left: name(a.id), right: longDate(a.date) })),
      total: { left: 'COUNTRIES ON THE LIST TODAY', right: '195' },
      note: 'Tuvalu and Serbia were the last of the 1900s, both in 2000. Source: United Nations.',
      badge: { lines: ['Since', '2011: 0'], fill: RED },
      cta: 'See the newest countries',
    }),
  {
    title: 'Only 4 Countries Have Joined the UN This Century',
    description:
      'South Sudan on 14 July 2011, Montenegro on 28 June 2006, Timor-Leste on 27 September 2002 and Switzerland on 10 September 2002 are the only states admitted to the United Nations since 2001, and nothing has changed since 2011. That is why the 195 on a travel map has held still for over a decade. Tuvalu and Serbia, both in 2000, were the last of the old century. Source: United Nations. #geography #travelfacts #worldmap',
    link: `${SITE}/guides/newest-countries-in-the-world/`,
    board: BOARDS.geography,
    alt: 'A list of the four countries admitted to the United Nations since 2001 with their dates, above a total of 195 countries today.',
    tags: ['Geography', 'Travel facts', 'World map'],
  },
);

// ------------------------------------------------------------------ 19 · for the in-laws

const giftHosts = pin(
  'gift-for-the-in-laws-who-host-christmas',
  EMERALD,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Host gift idea',
      lines: ['For whoever', 'is [hosting]'],
      mark: YELLOW,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'The Family Map', name: 'Sample family', dates: '1979–2026', accent: 'brick' },
      map: 'world',
      sampleId: 'world-travel-journal',
      posterW: 630,
      frame: '#2A211B',
      bow: [RED, '#D63C20'],
      tagLines: ['Thank you for', 'the table'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['Everyone’s countries', 'One title', 'Print-ready PDF'],
      cta: 'Make the map',
      tagAt: [0.94, 0.72],
    }),
  {
    title: 'Host Gift Idea: One Map of Everywhere the Whole Family Has Been',
    description:
      'A gift for whoever is hosting this year: ask everyone round the table which countries they have been to, colour them all onto one world map, and print it with a title like The Family Map. It costs nothing to make on WorldTripMap, it takes one conversation over dinner, and it hangs in the house where everybody gathers. #hostessgift #familytravel #christmasgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled The Family Map with a red bow on the corner and a tag reading Thank you for the table.',
    tags: ['Hostess gift', 'Family travel', 'Christmas gifts'],
  },
);

// ------------------------------------------------------------------ 20 · Canada milestones

const canadaMilestones = pin(
  'canada-travel-milestones-1-to-13',
  COBALT,
  (p, t) =>
    timeline(p, t, {
      tag: 'Canada bucket list',
      lines: ['13 to tick.', 'How far have', 'you [got]?'],
      mark: YELLOW,
      rows: [
        { big: 'All 13', small: 'Every province and territory' },
        { big: '10 of 13', small: 'All ten provinces, the North still to go' },
        { big: '7 of 13', small: 'Over half the map' },
        { big: '5 of 13', small: 'One from each of the five regions' },
        { big: '1 of 13', small: 'You have started' },
      ],
      note: `10 provinces and 3 territories. The North alone is ${pct(groupArea('north'))} of the land.`,
      badge: ['Start', 'ticking'],
      badgeFill: RED,
      cta: 'Map your provinces',
    }),
  {
    title: 'Canada Travel Milestones: 1, 5, 7, 10, Then All 13',
    description:
      'Canada has 10 provinces and 3 territories, so the whole country is 13 ticks. Five is one from each of the five regions, seven is over half, ten is every province, and 13 means the North as well: Yukon, the Northwest Territories and Nunavut, which are 39.3% of the land between them. Mark yours on the free Canada map and watch the count. Source: Statistics Canada. #canada #canadatravel #bucketlist',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A ladder of Canada travel milestones from one province ticked up to all 13 provinces and territories.',
    tags: ['Canada', 'Canada travel', 'Bucket list'],
  },
);

// ------------------------------------------------------------------ 21 · the letters challenge

const letterChallenge = pin(
  'a-country-for-every-letter-challenge',
  BERRY,
  (p, t) => {
    const live = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((l) => COUNTRIES.some((u) => u.name.startsWith(l)));
    tileGrid(p, t, {
      tag: 'Travel bucket list',
      lines: ['One country', 'for every', '[letter]'],
      mark: YELLOW,
      tiles: live.map((l) => ({ big: l, small: String(COUNTRIES.filter((u) => u.name.startsWith(l)).length) })),
      cols: 6,
      ratio: 1,
      fills: [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH],
      note: `${live.length} letters: no country starts with W or X. The number is how many to choose from.`,
      badge: { lines: ['24 to', 'collect'], fill: RED },
      cta: 'Start collecting',
    });
  },
  {
    title: 'The A to Z Travel Challenge: One Country for Every Letter',
    description:
      'A bucket list with a shape to it: visit one country starting with each letter of the alphabet. It is 24 countries, not 26, because none begins with W or X. Some letters are easy, with 26 countries to choose from for S and 18 for M, and three come down to a single choice: O is Oman, Q is Qatar and Y is Yemen. Keep score on a free world map. #travelbucketlist #travelgoals #travelchallenge',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A grid of the 24 letters that start a country name, each with how many countries there are to choose from.',
    tags: ['Travel bucket list', 'Travel goals', 'Travel challenge'],
  },
);

// ------------------------------------------------------------------ 22 · for a teenager

const giftTeen = pin(
  'gift-for-a-teenager-who-wants-to-travel',
  LIME,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the one', 'planning their', '[first trip]'],
      mark: RED,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Not Yet, But Soon', name: 'Sample traveller', dates: 'The wishlist', accent: 'forest', showWishlist: true },
      map: 'world',
      sampleId: 'world-nordic-explorer',
      wish: true,
      posterW: 620,
      frame: '#2B2622',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['Fill it in'],
      badge: ['Start', 'empty'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['Mark the wishlist', 'Print it again later', 'Free PDF'],
      cta: 'Make the map',
      bowAt: 'top-left',
    }),
  {
    title: 'Gift for a Teenager Who Wants to Travel: A Map Waiting to Be Filled',
    description:
      'A gift for someone who has not been far yet but intends to: a world map poster with the wishlist marked rather than the history. Pick the countries they talk about, mark them as places to go, add a title and print it. When they come back from the first one, make it again with that country coloured in as visited. Free on WorldTripMap, no sign-up. #giftsforteens #travelgoals #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Not Yet, But Soon with the wishlist countries marked, a gold bow and a tag reading Fill it in.',
    tags: ['Gifts for teens', 'Travel goals', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 23 · provinces by shape

const provinceQuiz2 = pin(
  'guess-the-canadian-province-round-2',
  OCEAN,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Canada quiz · round 2',
      lines: ['Six more Canadian', '[outlines]'],
      mark: YELLOW,
      edition: 'Canada II',
      shapes: [provinceShape('CA-AB'), provinceShape('CA-QC'), provinceShape('CA-NB'), provinceShape('CA-PE'), provinceShape('CA-NT'), provinceShape('CA-YT')],
      answers: ['Alberta', 'Quebec', 'New Brunswick', 'Prince Edward Island', 'Northwest Territories', 'Yukon'],
      cta: 'Map your provinces',
      badge: ['Round', 'two'],
      badgeFill: SALMON,
    }),
  {
    title: 'Guess the Canadian Province by Its Shape: Round 2 (6 Outlines)',
    description:
      'Six more of Canada’s provinces and territories as outlines, with no names. The answers are upside down at the bottom: Alberta, Quebec, New Brunswick, Prince Edward Island, the Northwest Territories and Yukon. Each shape is drawn from Natural Earth map data in an equal-area projection centred on itself, so the proportions are true even for the small ones. #canada #geographyquiz #canadafacts',
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: 'A quiz of six postage stamps showing the outlines of Alberta, Quebec, New Brunswick, Prince Edward Island, the Northwest Territories and Yukon.',
    tags: ['Canada', 'Geography quiz', 'Canada facts'],
  },
);

// ------------------------------------------------------------------ 24 · the continent quiz again

const continentQuiz2 = pin(
  'name-the-continent-round-2',
  LAVENDER,
  (p, t) =>
    groupQuiz(p, t, {
      tag: 'Geography quiz · round 2',
      lines: ['Three countries.', 'One [continent].'],
      mark: YELLOW,
      rounds: [
        { clues: ['Mali', 'Rwanda', 'Zambia'], answer: 'Africa' },
        { clues: ['Bhutan', 'Qatar', 'Brunei'], answer: 'Asia' },
        { clues: ['Andorra', 'Croatia', 'Estonia'], answer: 'Europe' },
        { clues: ['Cuba', 'Honduras', 'Barbados'], answer: 'North America' },
        { clues: ['Peru', 'Suriname', 'Paraguay'], answer: 'South America' },
        { clues: ['Fiji', 'Samoa', 'Kiribati'], answer: 'Oceania' },
      ],
      cta: 'Map your countries',
      badge: ['Round', 'two'],
      badgeFill: SALMON,
      note: 'Continents as the United Nations groups them, with the Americas split in two.',
    }),
  {
    title: 'Name the Continent From Three Countries: Round 2',
    description:
      'Six more rounds, three countries each. Mali, Rwanda and Zambia. Bhutan, Qatar and Brunei. Andorra, Croatia and Estonia. Cuba, Honduras and Barbados. Peru, Suriname and Paraguay. Fiji, Samoa and Kiribati. The answers are upside down at the bottom. Continents follow the United Nations’ grouping, which splits the Americas into North and South. #geographyquiz #trivia #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz with six cards, each listing three countries to match to a continent, such as Mali, Rwanda and Zambia.',
    tags: ['Geography quiz', 'Trivia', 'World map'],
  },
);

// ------------------------------------------------------------------ 25 · no clutter

const giftNoClutter = pin(
  'gift-for-someone-who-hates-clutter',
  SEAFOAM,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the one who', 'wants [nothing]'],
      mark: RED,
      settings: { template: 'modern-cartographer', format: 'print-wide', title: 'Been There', name: 'Sample traveller', dates: '2007–2026', accent: 'cobalt' },
      map: 'world',
      sampleId: 'world-midnight-atlas',
      posterW: 620,
      frame: '#3A3A3C',
      bow: [RED, '#D63C20'],
      tagLines: ['One thing,', 'on one wall'],
      badge: ['No', 'clutter'],
      badgeFill: YELLOW,
      design: 'Modern Cartographer',
      points: ['One frame', 'No shipping', 'Print-ready PDF'],
      cta: 'Make their map',
      bowAt: 'top-left',
    }),
  {
    title: 'Gift for Someone Who Hates Clutter: One Poster, Nothing Else',
    description:
      'Some people do not want another object. A map of the countries they have been to is one thing on one wall, with their own title and years on it, and nothing arrives in a box. Make it on WorldTripMap, download the print-ready PDF and either print it yourself or send them the file to print. Free to make, no sign-up. #minimalistgifts #travelgifts #giftideas',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed light world map poster titled Been There with a red bow on the top corner and a tag reading One thing, on one wall.',
    tags: ['Minimalist gifts', 'Travel gifts', 'Gift ideas'],
  },
);

// ------------------------------------------------------------------ 26 · the checklist together

const familyChecklist = pin(
  'print-the-checklist-and-tick-it-together',
  CORAL,
  (p, t) => {
    topBar(p, t, 'Free printable');
    const head = shout(p, ['Print one.', 'Tick it', '[together].'], M, 124, 120, t.ink, { mark: YELLOW, markInk: K });
    const sheetW = 500;
    const sheetH = 650;
    const sx = (W - sheetW) / 2;
    const sy = head.y + 72;
    p.group({ transform: rotate(-2.2, sx + sheetW / 2, sy + sheetH / 2) }, () => {
      card(p, { x: sx, y: sy, w: sheetW, h: sheetH }, { fill: '#FFFFFF', shadow: 14 });
      p.text('COUNTRIES VISITED', sx + 36, sy + 58, anton(40, K));
      p.text('All 195, by continent', sx + 36, sy + 90, bold(21, '#6B6B72'));
      p.line(sx + 36, sy + 110, sx + sheetW - 36, sy + 110, { stroke: K, strokeWidth: 3 });
      p.text('EUROPE', sx + 36, sy + 140, bold(19, RED, { tracking: 140 }));
      COUNTRIES.filter((u) => u.group === 'europe')
        .slice(0, 32)
        .forEach((u, i) => {
          const col = Math.floor(i / 16);
          const x = sx + 36 + col * ((sheetW - 72) / 2);
          const y = sy + 160 + (i % 16) * 29;
          box(p, x, y, 17);
          if ([0, 3, 4, 9, 17, 19, 24].includes(i)) check(p, x + 8.5, y + 8.5, 19, RED, 3);
          p.text(u.name, x + 25, y + 14, p.fit(u.name, bold(17, K), (sheetW - 72) / 2 - 46, 11));
        });
    });
    sticker(p, ['Free', 'PDF'], sx + sheetW - 4, sy + 24, 84, { fill: YELLOW, ink: K, tilt: 10 });
    ticks(p, t, ['Letter and A4', 'By continent', 'Free to print'], FLOOR + 4);
    band(p, t, 'Download the PDF');
  },
  {
    title: 'Print the Countries Checklist and Tick It Together Over Christmas',
    description:
      'Something to do when everyone is in one room: print the free checklist of all 195 countries, hand it round and have each person tick what they have been to in a different colour. The PDF comes in Letter and A4 and groups the countries by continent, so it reads quickly. It usually ends in an argument about whether an airport counts. #printables #familyactivities #travelchecklist',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A printed checklist of European countries with some boxes already ticked in red, as a sheet being filled in.',
    tags: ['Printables', 'Family activities', 'Travel checklist'],
  },
);

// ------------------------------------------------------------------ 27 · challenge a friend

const challengeFriend = pin(
  'challenge-a-friend-to-compare-travel-maps',
  SUN,
  (p, t) => {
    topBar(p, t, 'How it works');
    const head = shout(p, ['Who has been', 'to [more]?'], M, 124, 132, t.ink, { mark: RED, markInk: WARM });
    const top = head.y + 76;
    const steps: [string, string][] = [
      ['Mark your map', 'Tick the countries you have been to on the free world map.'],
      ['Send the challenge', 'The map page gives you a link to send to a friend.'],
      ['They mark theirs', 'Your friend opens the link and ticks their own countries.'],
      ['See both at once', 'The two maps come up together, with both counts.'],
    ];
    const gap = 20;
    const rh = (FLOOR - 36 - top - gap * (steps.length - 1)) / steps.length;
    steps.forEach(([title, body], i) => {
      const y = top + i * (rh + gap);
      card(p, { x: M, y, w: W - M * 2, h: rh }, { fill: WARM, shadow: 11 });
      p.circle(M + 58, y + rh / 2, 34, { fill: i === steps.length - 1 ? RED : K });
      p.text(String(i + 1), M + 58, y + rh / 2 + 14, anton(44, WARM, { anchor: 'middle', tracking: 0 }));
      p.text(title, M + 118, y + rh / 2 - 8, p.fit(title, anton(44, K), W - M * 2 - 160, 26));
      p.wrap(body, bold(24, '#3C3C44'), W - M * 2 - 160, 2).forEach((line, k) => p.text(line, M + 118, y + rh / 2 + 32 + k * 30, bold(24, '#3C3C44')));
    });
    p.text('No account for either of you. The link carries the map, nothing else.', W / 2, FLOOR + 6, sans(21, t.soft, { anchor: 'middle' }));
    band(p, t, 'Challenge a friend');
  },
  {
    title: 'Challenge a Friend: Compare Your Travel Maps Side by Side',
    description:
      'Settle it properly. Mark the countries you have been to on the free world map, send the challenge link from the map page, and your friend marks their own. Both maps then come up with both counts, so you can see who has been where and which countries only one of you has. No account for either of you, and the link carries the map and nothing else. #travelgoals #travelmap #friends',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'Four numbered steps for challenging a friend: mark your map, send the link, they mark theirs, then compare both maps.',
    tags: ['Travel map', 'Travel goals', 'World map'],
  },
);

// ------------------------------------------------------------------ 28 · for the planner

const giftPlanner = pin(
  'gift-for-the-friend-who-plans-every-trip',
  VANILLA,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['For the one who', 'books [everything]'],
      mark: RED,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'The Itinerary', name: 'Sample traveller', dates: '2013–2026', accent: 'teal' },
      map: 'world',
      sampleId: 'world-travel-journal',
      posterW: 630,
      frame: '#2A211B',
      bow: [RED, '#D63C20'],
      tagLines: ['You planned', 'all of these'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['Every trip they ran', 'Their years', 'Print-ready PDF'],
      cta: 'Make their map',
      tagAt: [0.94, 0.72],
    }),
  {
    title: 'Gift for the Friend Who Plans Every Trip: A Map of All of Them',
    description:
      'Every group has one person who books the flights, finds the place and makes the spreadsheet. This is a poster of every country those trips went to, with a title of your own and the years along the bottom. Mark the countries on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up. #giftideas #travelgifts #christmasgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled The Itinerary with a red bow on the corner and a tag reading You planned all of these.',
    tags: ['Travel gifts', 'Gift ideas', 'Christmas gifts'],
  },
);

// ------------------------------------------------------------------ 29 · poster and checklist

const pairGift = pin(
  'a-poster-and-a-checklist-together',
  PINK,
  async (p, t) => {
    topBar(p, t, 'Travel map posters');
    const head = shout(p, ['The poster for', 'the wall. The list', 'for the [bag].'], M, 124, 108, t.ink, { mark: RED, markInk: WARM });
    const poster = await posterPng(
      { template: 'nordic-explorer', format: 'print-wide', title: 'Places I’ve Been', name: 'Sample traveller', dates: '2012–2026', accent: 'forest' },
      'world',
      sample('world-nordic-explorer').visited,
      [],
      500,
    );
    const frameW = 12;
    const mat = 24;
    const ow = poster.w + (frameW + mat) * 2;
    const oh = poster.h + (frameW + mat) * 2;
    const fx = M + 6;
    const fy = head.y + 86;
    const overlays = await framed(poster, fx, fy, '#2B2622', frameW, mat);
    // The printed sheet, tucked in beside the frame.
    const sheetW = 300;
    const sheetH = 390;
    const sx = Math.min(W - M - sheetW, fx + ow - 10);
    const sy = fy + oh - 250;
    p.group({ transform: rotate(6, sx + sheetW / 2, sy + sheetH / 2) }, () => {
      card(p, { x: sx, y: sy, w: sheetW, h: sheetH }, { fill: '#FFFFFF', shadow: 12 });
      p.text('COUNTRIES', sx + 24, sy + 46, anton(30, K));
      p.line(sx + 24, sy + 60, sx + sheetW - 24, sy + 60, { stroke: K, strokeWidth: 2.5 });
      COUNTRIES.filter((u) => u.group === 'south-america')
        .slice(0, 11)
        .forEach((u, i) => {
          const y = sy + 84 + i * 27;
          box(p, sx + 24, y, 15);
          if (i % 3 === 0) check(p, sx + 31.5, y + 7.5, 17, RED, 2.8);
          p.text(u.name, sx + 47, y + 13, p.fit(u.name, bold(16, K), sheetW - 90, 11));
        });
    });
    p.text('One to frame, one to carry. Both free.', W / 2, FLOOR - 56, bold(30, t.ink, { anchor: 'middle' }));
    ticks(p, t, ['Poster PDF', 'Checklist PDF', 'No account'], FLOOR + 4);
    band(p, t, 'Get both free');
    return { overlays };
  },
  {
    title: 'A Travel Map Poster and a Printable Checklist: Get Both Free',
    description:
      'Two free files that work together: the poster of the countries you have been to, for the wall, and the printable checklist of all 195, for the bag or the fridge. Tick the list as you travel, then make the poster again at the end of the year with the new countries on it. Both download from WorldTripMap with no account, the poster as a print-ready PDF and the checklist in Letter and A4. #travelposter #printables #travelchecklist',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'A framed world map poster with a printed countries checklist tucked in beside it, some of its boxes ticked.',
    tags: ['Travel poster', 'Printables', 'Travel checklist'],
  },
);

// ------------------------------------------------------------------ 30 · a first Christmas

const giftNewlyweds = pin(
  'first-christmas-together-travel-map',
  LAVENDER,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['First Christmas.', 'Every trip [so far].'],
      mark: YELLOW,
      settings: { template: 'midnight-atlas', format: 'print-wide', title: 'Us, So Far', name: 'Sample couple', dates: '2021–2026', accent: 'copper' },
      map: 'world',
      sampleId: 'world-midnight-atlas',
      posterW: 630,
      frame: '#14161B',
      bow: [YELLOW, '#E3A91F'],
      tagLines: ['The first of many'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Midnight Atlas',
      points: ['Both your maps', 'One title', 'Print-ready PDF'],
      cta: 'Make your map',
    }),
  {
    title: 'First Christmas Together: A Map of Every Trip You’ve Taken So Far',
    description:
      'A first Christmas gift that will mean more in ten years than it does now: a poster of every country the two of you have been to, together and before you met, with your own title and the years. Colour it in on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up, and worth remaking every few years. #firstchristmas #couplegifts #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed navy and gold world map poster titled Us, So Far with a gold bow on the corner and a tag reading The first of many.',
    tags: ['Christmas gifts', 'Gifts for couples', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ schedule

/** Ten days, three a day: a quiz or a fact, a list or a poster, and a gift. */
const SCHEDULE: Pin[][] = [
  [middleEastQuiz, canadaShare, giftMum],
  [sameNames, posterParts, giftBrother],
  [seAsiaQuiz, sCountries, giftByEmail],
  [quebecVsEurope, unitedCountries, giftFriend],
  [centralAmericaQuiz, noAccount, giftHosts],
  [longestNames, kidsRoom, giftTeen],
  [biggerRound2, letterChallenge, giftNoClutter],
  [thisCentury, familyChecklist, giftPlanner],
  [provinceQuiz2, challengeFriend, giftNewlyweds],
  [continentQuiz2, canadaMilestones, pairGift],
];

await buildWeek(SCHEDULE, OUT, ONLY);
