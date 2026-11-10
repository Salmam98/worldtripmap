/**
 * Pinterest pins, fourth week: 21 pins at 2000 × 3000, three a day for seven days, in the "pop"
 * look (pop-kit.ts) and mostly about the world rather than Canada.
 *
 *   npm run geo:fetch                                    (once: the Natural Earth files)
 *   npx tsx scripts/marketing/build-pins-week4.ts <out-dir> [pin-id,pin-id…]
 *
 * Every figure on a pin comes from the site's data files or from the guide the pin links to:
 *   - countries and continents: src/data/definitions/world.ts (the UN's list of 195 and its regions)
 *   - land areas: src/data/reference/land-area.ts (World Bank, 2022)
 *   - Canada's total area: src/data/definitions/canada.ts (Statistics Canada)
 *   - places in the Atlantic provinces: src/data/definitions/canada-places.ts
 *   - shapes: Natural Earth 5.1.2, each drawn in an equal-area projection centred on itself
 * The copy for each pin is written answer first, with its source, to pins.json.
 */
import { readFile } from 'node:fs/promises';
import { CANADA_TOTAL_AREA_KM2 } from '../../src/data/definitions/canada';
import { CANADA_CITIES_MAP } from '../../src/data/definitions/canada-cities';
import { CANADA_PLACES } from '../../src/data/definitions/canada-places';
import { WORLD_UNITS } from '../../src/data/definitions/world';
import { LAND_KM2, LARGEST_TEN } from '../../src/data/reference/land-area';
import { SAMPLES } from '../../src/data/samples';
import { normalizeSelection } from '../../src/lib/maps/store';
import { composePoster, fontsFor } from '../../src/lib/poster/compose';
import { loadFonts } from '../../src/lib/poster/fonts';
import { getFormat } from '../../src/lib/poster/formats';
import type { Painter } from '../../src/lib/poster/painter';
import { rotate } from '../../src/lib/poster/scene';
import { defaultSettings, type PosterSettings } from '../../src/lib/poster/settings';
import {
  BOARD, bold, buildWeek, CITY_POINTS, fillAreas, fmt, framed, H, hand, M, MAPS, mapCtx, placeMap, posterPng, PX, region, roundRect, sans, SITE, toPng, W,
  type Layers, type Overlay, type Pin, type Rect,
} from './pin-kit';
import {
  anton, band, BAND, BERRY, box, card, check, COBALT, CORAL, countryCentre, countryShape, drawShape, EMERALD, fitScale, geoMap, halftone, K, label,
  LAVENDER, LILAC, LIME, mapColour, countrySize, MINT, NE, NIGHT, OCEAN, PEACH, perforated, PINK, provinceShape, rays, RED, regionMap, SALMON, SEAFOAM, shout,
  SKY, SKYBLUE, sticker, SUN, TANGERINE, TEAL, topBar, VANILLA, WARM, YELLOW, type Pop, type Shape,
} from './pop-kit';

const OUT = process.argv[2] ?? 'pins-week4';
const ONLY = process.argv[3]?.split(',');

/** The two boards added this week, for pins about the world rather than Canada. */
const BOARDS = {
  ...BOARD,
  geography: 'World Geography Quizzes & Map Facts',
  gifts: 'Travel Gifts & Gift Ideas for Travelers',
};

const COUNTRIES = WORLD_UNITS.filter((u) => u.status !== 'territory');
const unit = (id: string) => WORLD_UNITS.find((u) => u.id === id)!;
const sample = (id: string) => SAMPLES.find((s) => s.id === id)!;

function pin(id: string, t: Pop, draw: (p: Painter, t: Pop) => Promise<Layers | void> | Layers | void, copy: Pin['copy']): Pin {
  return { id, theme: t, copy, draw: async (p) => (await draw(p, t)) ?? undefined };
}

// ------------------------------------------------------------------ shared pieces

const MAP_FILLS = [YELLOW, SALMON, MINT, LILAC, SKYBLUE, PEACH, WARM];
/** Each unit in the colour Natural Earth's seven-colour scheme gives it, so neighbours differ. */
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
  markInk?: string;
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
  const head = shout(p, q.lines, M, 124, 132, t.ink, { mark: q.mark, markInk: q.markInk ?? K });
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

// ------------------------------------------------------------------ gifts: frames, ribbons, tags

/** A ribbon tied round a framed poster, with a bow where the two bands cross. */
function ribbon(q: Painter, r: Rect, fill: string, shade: string, vx: number, hy: number, bw = 36): void {
  const x = r.x + r.w * vx - bw / 2;
  const y = r.y + r.h * hy - bw / 2;
  q.rect(x, r.y - 3, bw, r.h + 6, { fill, stroke: K, strokeWidth: 3.5 });
  q.rect(r.x - 3, y, r.w + 6, bw, { fill, stroke: K, strokeWidth: 3.5 });
  q.rect(x + 1.75, y + 1.75, bw - 3.5, bw - 3.5, { fill });
  const cx = x + bw / 2;
  const cy = y + bw / 2;
  const style = { fill, stroke: K, strokeWidth: 3.5, lineJoin: 'round' as const };
  for (const d of [-1, 1]) {
    q.path(`M${cx + d * 4} ${cy + 8}L${cx + d * 70} ${cy + 124}L${cx + d * 40} ${cy + 108}L${cx + d * 24} ${cy + 140}L${cx - d * 10} ${cy + 22}Z`, style);
  }
  for (const d of [-1, 1]) {
    q.path(`M${cx} ${cy}C${cx + d * 38} ${cy - 92} ${cx + d * 156} ${cy - 76} ${cx + d * 132} ${cy - 4}C${cx + d * 116} ${cy + 44} ${cx + d * 40} ${cy + 28} ${cx} ${cy}Z`, style);
    q.path(`M${cx + d * 30} ${cy - 10}C${cx + d * 52} ${cy - 50} ${cx + d * 104} ${cy - 44} ${cx + d * 98} ${cy - 8}C${cx + d * 88} ${cy + 12} ${cx + d * 48} ${cy + 8} ${cx + d * 30} ${cy - 10}Z`, { fill: shade });
  }
  q.path(roundRect(cx - 23, cy - 26, 46, 52, 13), style);
}

/**
 * A gift tag on a string, with a line or two in handwriting. The tag is as wide as its words and
 * lies to the left of its hole (`dir` -1) or to the right (1); the string runs from `from`.
 */
function giftTag(q: Painter, hole: [number, number], dir: 1 | -1, tilt: number, lines: string[], from: [number, number], size = 38): void {
  const spec = hand(size, K);
  const w = Math.max(...lines.map((line) => q.measure(line, spec))) + 96;
  const h = 40 + lines.length * size * 1.1;
  const [hx, hy] = hole;
  q.path(`M${from[0]} ${from[1]}Q${(from[0] + hx) / 2 + 10} ${(from[1] + hy) / 2 + 34} ${hx} ${hy}`, { stroke: K, strokeWidth: 2.6, lineCap: 'round' });
  q.group({ transform: rotate(tilt, hx, hy) }, () => {
    // Drawn pointing right from the hole, then mirrored if it lies to the left.
    const px = (x: number) => hx + dir * x;
    const shape = (dx: number, dy: number) =>
      `M${px(4) + dx} ${hy - h / 2 + dy}H${px(w - 26) + dx}V${hy + h / 2 + dy}H${px(4) + dx}L${px(-26) + dx} ${hy + h / 2 - 26 + dy}V${hy - h / 2 + 26 + dy}Z`;
    q.path(shape(6, 7), { fill: K });
    q.path(shape(0, 0), { fill: WARM, stroke: K, strokeWidth: 3.5, lineJoin: 'round' });
    q.circle(hx, hy, 8, { fill: K });
    const left = dir === 1 ? hx + 30 : hx - (w - 26) + 26;
    lines.forEach((line, i) => q.text(line, left, hy - h / 2 + 20 + size * 0.82 + i * size * 1.1, spec));
  });
}

interface Gift {
  tag: string;
  lines: string[];
  mark: string;
  markInk?: string;
  settings: Partial<PosterSettings>;
  /** Width of the poster on the pin. */
  posterW: number;
  frame: string;
  ribbon: [fill: string, shade: string];
  tagLines?: string[];
  badge: string[];
  badgeFill: string;
  design: string;
  points: string[];
  cta: string;
}

/** A framed poster wrapped as a present, under a headline. */
async function giftPin(p: Painter, t: Pop, g: Gift): Promise<Layers> {
  rays(p, W / 2, 820, t.tint, 22);
  topBar(p, t, g.tag);
  const head = shout(p, g.lines, M, 124, 124, t.ink, { mark: g.mark, markInk: g.markInk ?? K });
  const poster = await posterPng(g.settings, 'world', sample('world-midnight-atlas').visited, [], g.posterW);
  const frameW = 14;
  const mat = 34;
  const ow = poster.w + (frameW + mat) * 2;
  const oh = poster.h + (frameW + mat) * 2;
  const top = head.y + 62;
  const room = FLOOR - 118 - top;
  const fy = top + Math.max(0, (room - oh) / 2);
  const fx = (W - ow) / 2;
  const overlays = await framed(poster, fx, fy, g.frame, frameW, mat);
  const noteY = fy + oh + 44;
  p.text(`${g.design} design, shown with sample data`, W / 2, noteY, sans(19, t.soft, { anchor: 'middle' }));
  // What you get, as three ticks.
  const spec = bold(22, t.ink);
  const widths = g.points.map((pt) => p.measure(pt, spec) + 38);
  const total = widths.reduce((a, b) => a + b, 0) + (g.points.length - 1) * 30;
  let x = (W - total) / 2;
  g.points.forEach((pt, i) => {
    p.circle(x + 13, noteY + 50, 13, { fill: t.accent });
    check(p, x + 13.5, noteY + 51, 15, K, 3.4);
    p.text(pt, x + 36, noteY + 58, spec);
    x += widths[i] + 30;
  });
  band(p, t, g.cta);
  return {
    overlays,
    over: (q) => {
      // The bands run beside and below the map; the bow sits where they cross, low and to the right.
      const bx = fx + ow * 0.895;
      const by = fy + oh * 0.8;
      ribbon(q, { x: fx, y: fy, w: ow, h: oh }, g.ribbon[0], g.ribbon[1], 0.895, 0.8);
      sticker(q, g.badge, fx + 12, fy + 22, 82, { fill: g.badgeFill, ink: K, tilt: -9 });
      if (g.tagLines) giftTag(q, [bx - 172, by + 40], -1, -3, g.tagLines, [bx - 8, by + 14]);
    },
  };
}

// ------------------------------------------------------------------ 1 · Europe, by shape

const europeQuiz = pin(
  'guess-the-country-europe-shapes',
  COBALT,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · Europe',
      lines: ['Guess the country', 'by its [shape]'],
      mark: YELLOW,
      edition: 'Europe',
      shapes: [countryShape('ITA'), countryShape('GBR'), countryShape('FRA'), countryShape('GRC'), countryShape('NOR', 8), countryShape('HRV')],
      answers: ['Italy', 'United Kingdom', 'France', 'Greece', 'Norway', 'Croatia'],
      cta: 'Map your countries',
      badge: ['6 out', 'of 6?'],
      badgeFill: SALMON,
    }),
  {
    title: 'Guess the Country by Its Shape: Europe Quiz (6 Outlines)',
    description:
      'Can you name these six European countries from their outlines alone? The answers are printed upside down at the bottom: Italy, the United Kingdom, France, Greece, Norway and Croatia. Every shape is drawn from Natural Earth map data in an equal-area projection, so none is stretched. Then colour in the countries you have visited on a free world map. #geographyquiz #europe #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz with six postage stamps, each showing the outline of a European country to name: Italy, the United Kingdom, France, Greece, Norway and Croatia.',
    tags: ['Geography quiz', 'Europe map', 'Trivia'],
  },
);

// ------------------------------------------------------------------ continent checklists

interface Continent {
  id: string;
  group: string;
  /** The continent's name, as headline lines. */
  lines: string[];
  theme: Pop;
  /** Map beside the headline, map beside the list, or map above the list. */
  layout: 'side' | 'split' | 'stack';
  centre: [number, number];
  view: [number, number, number, number];
  /** The map card's size, for the "side" layout. */
  map?: { w: number; h: number };
  cols: number;
  /** Mark countries smaller than `min` layout units across with a dot of radius `r`. */
  dots?: { min: number; r: number };
  /** Headline size, where the default is too large. */
  headline?: number;
  /** Countries shown ticked, to look like a list in use. */
  ticked: string[];
  cta: string;
  copy: Pin['copy'];
}

function continentChecklist(c: Continent): Pin {
  const list = COUNTRIES.filter((u) => u.group === c.group);
  const fills = fillsFor(list.map((u) => u.id));

  /** The continent's map on a card of its own, tipped a little. */
  const mapCard = (p: Painter, r: Rect, tilt: number) => {
    p.group({ transform: rotate(tilt, r.x + r.w / 2, r.y + r.h / 2) }, () => {
      card(p, r, { fill: SEA, radius: 6, shadow: 11 });
      const inner: Rect = { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 };
      const placed = regionMap(p, inner, { centre: c.centre, view: c.view, fills, base: SHORE });
      // Countries too small to see at this size get a dot of their own.
      for (const u of list) {
        if (c.dots) {
          if (countrySize(u.id) * placed.scale >= c.dots.min) continue;
        } else {
          const s = countryShape(u.id, 40);
          if (Math.max(s.w, s.h) * placed.scale >= 8) continue;
        }
        const r = c.dots?.r ?? 4.4;
        const [x, y] = placed.at(...countryCentre(u.id));
        if (x > inner.x + r + 4 && x < inner.x + inner.w - r - 4 && y > inner.y + r + 4 && y < inner.y + inner.h - r - 4) p.circle(x, y, r, { fill: fills[u.id], stroke: K, strokeWidth: r > 5 ? 1.8 : 1.3 });
      }
      p.path(roundRect(r.x, r.y, r.w, r.h, 6), { stroke: K, strokeWidth: 4, lineJoin: 'round' });
    });
  };

  /** The countries, in columns, each with a box to tick. */
  const listCard = (p: Painter, r: Rect, cols: number, size: number) => {
    card(p, r, { shadow: 11 });
    const rows = Math.ceil(list.length / cols);
    const rowH = (r.h - 56) / rows;
    const colW = (r.w - 56) / cols;
    list.forEach((u, i) => {
      const x = r.x + 30 + Math.floor(i / rows) * colW;
      const y = r.y + 28 + (i % rows) * rowH + rowH / 2;
      const b = Math.round(size * 0.95);
      box(p, x, y - b / 2, b);
      if (c.ticked.includes(u.id)) check(p, x + b / 2 + 1, y - 1, b + 3, RED, 5);
      p.text(u.name, x + b + 13, y + size * 0.36, p.fit(u.name, bold(size, K), colW - b - 24, 15));
    });
  };

  const countLine = (p: Painter, t: Pop, y: number, maxW: number) =>
    shout(p, [`All [${list.length}] countries`], M, y, 70, t.ink, { maxW, mark: t.accent, markInk: t.accent === YELLOW ? K : WARM });

  return pin(c.id, c.theme, (p, t) => {
    halftone(p, { x: 0, y: 0, w: W, h: 640 }, t.tint, 30, 'tr', 11);
    topBar(p, t, 'Travel checklist');
    const rows = Math.ceil(list.length / c.cols);
    if (c.layout === 'side') {
      const { w: mw, h: mh } = c.map!;
      const mx = W - M - mw + 4;
      const zone = mx - 36 - M;
      mapCard(p, { x: mx, y: 128 + (420 - mh) / 2, w: mw, h: mh }, 2.4);
      const head = shout(p, c.lines, M, 136, 230, t.ink, { maxW: zone, lead: 1.0 });
      const count = countLine(p, t, head.y + 14, zone);
      const note = 'how many have you been to?';
      p.text(note, M + 2, count.y + 72, p.fit(note, hand(47, t.ink), zone - 20, 30), rotate(-3, M, count.y + 72));
      const top = 572;
      const rowH = Math.min(c.cols === 3 ? 46 : 58, (FLOOR - top - 56) / rows);
      listCard(p, { x: M, y: top, w: W - M * 2, h: rows * rowH + 56 }, c.cols, c.cols === 3 ? 22 : 27);
    } else {
      const head = shout(p, c.lines, M, 130, c.headline ?? 230, t.ink, { lead: 1.0 });
      const count = countLine(p, t, head.y + 14, 520);
      p.text('how many have you', M + 560, count.y - 36, hand(42, t.ink), rotate(-3, M + 560, count.y - 36));
      p.text('been to?', M + 560, count.y + 6, hand(42, t.ink), rotate(-3, M + 560, count.y + 6));
      const top = count.y + 56;
      if (c.layout === 'split') {
        const mw = 452;
        mapCard(p, { x: M, y: top, w: mw, h: FLOOR - top }, -1.6);
        listCard(p, { x: M + mw + 34, y: top, w: W - M * 2 - mw - 34, h: FLOOR - top }, 1, 30);
      } else {
        const lh = rows * 48 + 56;
        mapCard(p, { x: M, y: top, w: W - M * 2, h: FLOOR - top - lh - 34 }, -0.8);
        listCard(p, { x: M, y: FLOOR - lh, w: W - M * 2, h: lh }, c.cols, 27);
      }
    }
    band(p, t, c.cta);
  }, c.copy);
}

const europeList = continentChecklist({
  id: 'europe-countries-checklist',
  group: 'europe',
  lines: ['Europe'],
  theme: VANILLA,
  layout: 'side',
  centre: [14, 54],
  view: [-23, 35, 43, 71],
  map: { w: 410, h: 400 },
  cols: 3,
  ticked: ['FRA', 'ITA', 'ESP', 'GBR', 'NLD'],
  cta: 'Get the free PDF',
  copy: {
    title: 'Europe Bucket List: All 44 Countries in Europe (Travel Checklist)',
    description:
      'There are 44 countries in Europe on the United Nations’ list of regions: 43 UN member states, from Albania to the United Kingdom, plus Vatican City. Russia is counted in Europe; Türkiye and Cyprus are counted in Asia. Tick off the ones you have been to, then download the free printable checklist of all 195 countries. #europetravel #travelchecklist #bucketlist',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A checklist of all 44 countries in Europe in three columns with tick boxes, beside a colourful map of Europe.',
    tags: ['Europe travel', 'Travel checklist', 'Bucket list'],
  },
});

const asiaList = continentChecklist({
  id: 'asia-countries-checklist',
  group: 'asia',
  lines: ['Asia'],
  theme: SEAFOAM,
  layout: 'side',
  centre: [88, 30],
  view: [27, -9, 146, 53],
  map: { w: 468, h: 352 },
  cols: 3,
  ticked: ['JPN', 'THA', 'IND', 'ARE', 'SGP'],
  cta: 'Tick them off',
  copy: {
    title: 'Asia Bucket List: All 48 Countries in Asia (Travel Checklist)',
    description:
      'There are 48 countries in Asia on the United Nations’ list of regions: 47 UN member states, from Afghanistan to Yemen, plus Palestine. The list includes Türkiye, Cyprus and the Caucasus (Armenia, Azerbaijan and Georgia); Russia is counted in Europe. Tick off the ones you have visited on a free world map that keeps count for you. #asiatravel #travelchecklist #bucketlist',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A checklist of all 48 countries in Asia in three columns with tick boxes, beside a colourful map of Asia.',
    tags: ['Asia travel', 'Travel checklist', 'Bucket list'],
  },
});

const africaList = continentChecklist({
  id: 'africa-countries-checklist',
  group: 'africa',
  lines: ['Africa'],
  theme: TANGERINE,
  layout: 'side',
  centre: [18, 2],
  view: [-19, -36, 52, 38],
  map: { w: 388, h: 424 },
  cols: 3,
  ticked: ['MAR', 'EGY', 'ZAF', 'KEN'],
  cta: 'Get the free PDF',
  copy: {
    title: 'Africa Bucket List: All 54 Countries in Africa (Travel Checklist)',
    description:
      'There are 54 countries in Africa, all of them member states of the United Nations, from Algeria to Zimbabwe: more than on any other continent. That includes six island countries: Cabo Verde, Comoros, Madagascar, Mauritius, São Tomé and Príncipe, and Seychelles. Tick off the ones you have been to, then get the free printable checklist of all 195 countries. #africatravel #travelchecklist #bucketlist',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A checklist of all 54 countries in Africa in three columns with tick boxes, beside a colourful map of Africa.',
    tags: ['Africa travel', 'Travel checklist', 'Bucket list'],
  },
});

const northAmericaList = continentChecklist({
  id: 'north-america-countries-checklist',
  group: 'north-america',
  lines: ['North', 'America'],
  theme: SKY,
  layout: 'side',
  centre: [-96, 42],
  view: [-135, 7, -58, 73],
  map: { w: 410, h: 410 },
  cols: 2,
  ticked: ['CAN', 'USA', 'MEX', 'CUB'],
  cta: 'Tick them off',
  copy: {
    title: 'North America Bucket List: All 23 Countries (Travel Checklist)',
    description:
      'There are 23 countries in North America: Canada, the United States and Mexico, the seven countries of Central America from Belize to Panama, and 13 island countries in the Caribbean, from Antigua and Barbuda to Trinidad and Tobago. Greenland and Puerto Rico are territories, so they are counted separately. Tick yours off on a free world map. #northamerica #travelchecklist #caribbeantravel',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A checklist of all 23 countries in North America in two columns with tick boxes, beside a colourful map from Canada to Panama.',
    tags: ['North America travel', 'Travel checklist', 'Caribbean travel'],
  },
});

const southAmericaList = continentChecklist({
  id: 'south-america-countries-checklist',
  group: 'south-america',
  lines: ['South America'],
  theme: LIME,
  layout: 'split',
  centre: [-60, -21],
  view: [-82, -56, -34, 13],
  cols: 1,
  ticked: ['BRA', 'PER', 'ARG'],
  cta: 'Get the free PDF',
  copy: {
    title: 'South America Bucket List: All 12 Countries (Travel Checklist)',
    description:
      'There are 12 countries in South America: Argentina, Bolivia, Brazil, Chile, Colombia, Ecuador, Guyana, Paraguay, Peru, Suriname, Uruguay and Venezuela. French Guiana is part of France, so it is not on the list. Tick off the ones you have been to, then get the free printable checklist of all 195 countries. #southamerica #travelchecklist #bucketlist',
    link: `${SITE}/guides/countries-visited-checklist/`,
    board: BOARDS.checklists,
    alt: 'A checklist of the 12 countries in South America with tick boxes, beside a tall colourful map of the continent.',
    tags: ['South America travel', 'Travel checklist', 'Bucket list'],
  },
});

const oceaniaList = continentChecklist({
  id: 'oceania-countries-checklist',
  group: 'oceania',
  lines: ['Oceania'],
  theme: SUN,
  layout: 'stack',
  centre: [152, -17],
  view: [112, -47, 191, 12],
  cols: 2,
  dots: { min: 30, r: 6.5 },
  headline: 190,
  ticked: ['AUS', 'NZL', 'FJI'],
  cta: 'Tick them off',
  copy: {
    title: 'Oceania Bucket List: All 14 Countries (Travel Checklist)',
    description:
      'There are 14 countries in Oceania: Australia, New Zealand, Papua New Guinea and 11 Pacific island countries: Fiji, Kiribati, the Marshall Islands, Micronesia, Nauru, Palau, Samoa, the Solomon Islands, Tonga, Tuvalu and Vanuatu. Places such as French Polynesia and Guam are territories, counted separately. Tick yours off on a free world map. #oceania #travelchecklist #pacificislands',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A checklist of the 14 countries in Oceania with tick boxes, under a colourful map of Australia, New Zealand and the Pacific islands.',
    tags: ['Oceania travel', 'Travel checklist', 'Pacific islands'],
  },
});

// ------------------------------------------------------------------ 3 · Gift: been everywhere

const giftEverywhere = pin(
  'gift-for-someone-who-has-been-everywhere',
  BERRY,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Gift idea',
      lines: ['The gift for', 'someone who’s', 'been [everywhere]'],
      mark: YELLOW,
      settings: { template: 'midnight-atlas', format: 'print-wide', title: 'Everywhere, So Far', name: 'Sample traveller', dates: '1998–2026' },
      posterW: 644,
      frame: '#1B1B1E',
      ribbon: [YELLOW, '#E3AC1C'],
      badge: ['Free', 'to make'],
      badgeFill: WARM,
      design: 'Midnight Atlas',
      points: ['Their countries', 'Your title', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Gift for Someone Who Has Been Everywhere: A Map of Their Travels',
    description:
      'What do you give the person who has travelled everywhere? A poster of every country they have been to. Colour in their countries on WorldTripMap, add a title and their travel years, choose one of four designs and download a print-ready PDF. It is free to make and needs no sign-up. A Christmas or birthday gift for travellers. #travelgifts #giftideas #christmasgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed navy and gold world map poster titled Everywhere, So Far, tied with a yellow ribbon and bow, on a red wall.',
    tags: ['Travel gifts', 'Gift ideas', 'Christmas gifts'],
  },
);

// ------------------------------------------------------------------ 4 · Which is bigger?

const DUELS: [string, string][] = [
  ['BRA', 'AUS'],
  ['KAZ', 'ARG'],
  ['MEX', 'DZA'],
  ['ITA', 'DEU'],
];
const bigger = ([a, b]: [string, string]) => (LAND_KM2[a] > LAND_KM2[b] ? a : b);
const margin = ([a, b]: [string, string]) => Math.round(Math.abs(LAND_KM2[a] - LAND_KM2[b]));

const whichIsBigger = pin(
  'which-country-is-bigger-quiz',
  SUN,
  (p, t) => {
    rays(p, W / 2, 250, t.tint, 22);
    topBar(p, t, 'Geography quiz');
    const head = shout(p, ['Which is [bigger]?'], M, 118, 150, t.ink, { mark: t.accent, markInk: WARM });
    p.text('Four pairs. Each pair is drawn to the same scale.', M, head.y + 52, bold(27, t.ink));
    const top = head.y + 92;
    const gap = 26;
    const cw = (W - M * 2 - gap) / 2;
    const ch = (1216 - top - gap) / 2;
    DUELS.forEach((pair, i) => {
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
        const name = unit(pair[k]).name;
        p.text(name, cx + (k ? 10 : -10), y + ch - 46, p.fit(name, anton(31, K, { anchor: 'middle' }), cw / 2 - 62, 20));
      });
      p.circle(x + cw / 2, y + ch - 56, 25, { fill: K });
      p.text('or', x + cw / 2, y + ch - 45.5, anton(24, YELLOW, { anchor: 'middle' }));
      p.circle(x + 36, y + 36, 21, { fill: K });
      p.text(String(i + 1), x + 36, y + 46.5, anton(25, WARM, { anchor: 'middle', tracking: 0 }));
    });
    const lines = DUELS.map((pair, i) => `${i + 1} ${unit(bigger(pair)).name}, by ${fmt(margin(pair))} km²`);
    answers(p, t, [lines.slice(0, 2).join('   ·   '), lines.slice(2).join('   ·   ')], 1292);
    p.text('Land area: World Bank, 2022', W - M, 1352, bold(15, t.soft, { anchor: 'end' }));
    band(p, t, 'Map your world');
  },
  {
    title: 'Which Country Is Bigger? 4 Pairs That Fool Almost Everyone (Quiz)',
    description: `Brazil or Australia? Kazakhstan or Argentina? Mexico or Algeria? Italy or Germany? By land area the answers are Brazil (${fmt(LAND_KM2.BRA)} km² to Australia’s ${fmt(LAND_KM2.AUS)}), Argentina (by only ${fmt(margin(['KAZ', 'ARG']))} km²), Algeria and Germany. Each pair is drawn to the same scale. Source: World Bank, 2022. #geographyquiz #geography #maps`,
    link: `${SITE}/guides/what-percentage-of-the-world-have-you-visited/`,
    board: BOARDS.geography,
    alt: 'A quiz with four pairs of country outlines drawn to the same scale: Brazil or Australia, Kazakhstan or Argentina, Mexico or Algeria, Italy or Germany.',
    tags: ['Geography quiz', 'Geography', 'Maps'],
  },
);

// ------------------------------------------------------------------ 6 · Canada's provinces, by shape

const provinceQuiz = pin(
  'guess-the-canadian-province-shapes',
  CORAL,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Canada quiz',
      lines: ['Guess the province', 'by its [shape]'],
      mark: WARM,
      edition: 'Canada',
      shapes: ['CA-ON', 'CA-BC', 'CA-NS', 'CA-MB', 'CA-NL', 'CA-SK'].map((id) => provinceShape(id)),
      answers: ['Ontario', 'British Columbia', 'Nova Scotia', 'Manitoba', 'Newfoundland and Labrador', 'Saskatchewan'],
      cta: 'Map your Canada',
      badge: ['6 out', 'of 6?'],
      badgeFill: YELLOW,
    }),
  {
    title: 'Guess the Canadian Province by Its Shape (Quiz, 6 Outlines)',
    description:
      'Can you name these six Canadian provinces from their outlines? The answers are upside down at the bottom: Ontario, British Columbia, Nova Scotia, Manitoba, Newfoundland and Labrador, and Saskatchewan, the easy one. Canada has 10 provinces and 3 territories; see them all with capitals, areas and the order they joined. #canada #geographyquiz #canadafacts',
    link: `${SITE}/guides/canada-provinces-and-territories/`,
    board: BOARDS.canadaBucket,
    alt: 'A quiz with six postage stamps, each showing the outline of a Canadian province to name: Ontario, British Columbia, Nova Scotia, Manitoba, Newfoundland and Labrador, and Saskatchewan.',
    tags: ['Canada', 'Geography quiz', 'Canada facts'],
  },
);

// ------------------------------------------------------------------ 7 · A to Z

const firstLetter = (name: string) => name.normalize('NFD').replace(/[̀-ͯ]/g, '')[0].toUpperCase();
const LETTERS = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) => [l, COUNTRIES.filter((u) => firstLetter(u.name) === l)]));
const MOST = Object.entries(LETTERS).reduce((a, b) => (b[1].length > a[1].length ? b : a));
const NONE = Object.keys(LETTERS).filter((l) => LETTERS[l].length === 0);
const ONLY_ONE = Object.keys(LETTERS).filter((l) => LETTERS[l].length === 1);

const aToZ = pin(
  'no-country-starts-with-w-or-x',
  NIGHT,
  (p, t) => {
    topBar(p, t, 'Geography facts', WARM, K);
    const head = shout(p, ['No country', 'starts with', `[${NONE[0]}] or [${NONE[1]}]`], M, 124, 150, t.ink, { mark: RED, markInk: WARM });
    sticker(p, ['195', 'countries', 'A to Z'], W - M - 124, head.y - 64, 108, { fill: YELLOW, tilt: 10, sizes: [60, 29, 29] });
    const top = head.y + 50;
    const gap = 14;
    const cols = 6;
    const tw = (W - M * 2 - gap * (cols - 1)) / cols;
    const th = (1296 - top - gap * 4) / 5;
    Object.entries(LETTERS).forEach(([letter, list], i) => {
      const x = M + (i % cols) * (tw + gap);
      const y = top + Math.floor(i / cols) * (th + gap);
      const n = list.length;
      const fill = n === 0 ? RED : letter === MOST[0] ? YELLOW : n === 1 ? MINT : WARM;
      const ink = n === 0 ? WARM : K;
      p.path(roundRect(x, y, tw, th, 12), { fill });
      p.text(letter, x + 16, y + th - 24, anton(th * 0.62, ink, { tracking: 0 }));
      p.text(String(n), x + tw - 14, y + 38, bold(27, ink, { anchor: 'end' }));
    });
    // The four squares left over hold the key.
    const kx = M + 2 * (tw + gap);
    const ky = top + 4 * (th + gap);
    const kw = tw * 4 + gap * 3;
    p.path(roundRect(kx, ky, kw, th, 12), { stroke: t.soft, strokeWidth: 2 });
    const key: [string, string][] = [
      [YELLOW, `${MOST[0]} starts the most: ${MOST[1].length} countries`],
      [MINT, `Only one each: ${ONLY_ONE.map((l) => LETTERS[l][0].name).join(', ')}`],
    ];
    key.forEach(([fill, text], i) => {
      const y = ky + th / 2 + (i - 0.5) * 42;
      p.path(roundRect(kx + 22, y - 12, 24, 24, 6), { fill });
      p.text(text, kx + 60, y + 8, p.fit(text, bold(22, t.ink), kw - 84, 16));
    });
    p.text('The 195 countries, by their usual English names.', M, 1344, sans(18, t.soft));
    band(p, t, 'See all 195');
  },
  {
    title: 'No Country Starts With W or X: The 195 Countries, A to Z',
    description: `Of the 195 countries, none starts with ${NONE.join(' or ')} in English. ${MOST[0]} starts the most, ${MOST[1].length} of them, from Saint Kitts and Nevis to Syria. Only one country starts with each of ${ONLY_ONE.join(', ')}: ${ONLY_ONE.map((l) => LETTERS[l][0].name).join(', ')}. The count uses the 193 UN member states plus the Holy See (Vatican City) and Palestine. #geographyfacts #countries #trivia`,
    link: `${SITE}/guides/how-many-countries-are-there/`,
    board: BOARDS.geography,
    alt: 'A grid of the letters A to Z, each with the number of countries that start with it: 26 for S, one each for O, Q and Y, and none for W or X.',
    tags: ['Geography facts', 'Countries', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 9 · Gift: for two

const giftForTwo = pin(
  'anniversary-gift-map-of-everywhere-together',
  PINK,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Anniversary gift idea',
      lines: ['Everywhere', 'you’ve been', '[together]'],
      mark: t.accent,
      markInk: WARM,
      settings: { template: 'nordic-explorer', format: 'print-wide', title: 'Together, So Far', name: 'Sample travellers', dates: '2016–2026', accent: 'brick' },
      posterW: 644,
      frame: '#B88A5B',
      ribbon: [RED, '#D63C20'],
      tagLines: ['To: us', '10 years, 32 countries'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Nordic Explorer',
      points: ['Your countries', 'Your dates', 'Print-ready PDF'],
      cta: 'Make yours',
    }),
  {
    title: 'Anniversary Gift Idea: A Map of Everywhere You’ve Been Together',
    description:
      'An anniversary gift for a couple who travels: a world map poster of every country you have visited together, with your own title and the years on it. Colour in your countries on WorldTripMap, pick one of four designs and download a print-ready PDF to frame. Free to make, no sign-up. Also a wedding or Valentine’s gift. #anniversarygift #couplegifts #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Together, So Far, tied with a red ribbon and a gift tag that reads To: us, on a pink wall.',
    tags: ['Anniversary gifts', 'Gifts for couples', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 10 · Asia, by shape

const asiaQuiz = pin(
  'name-the-country-asia-shapes',
  EMERALD,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · Asia',
      lines: ['Asia quiz:', 'name [all six]'],
      mark: YELLOW,
      edition: 'Asia',
      shapes: [countryShape('JPN'), countryShape('IND'), countryShape('THA'), countryShape('VNM'), countryShape('PHL'), countryShape('LKA')],
      answers: ['Japan', 'India', 'Thailand', 'Vietnam', 'Philippines', 'Sri Lanka'],
      cta: 'Map your countries',
      badge: ['No', 'peeking'],
      badgeFill: SALMON,
    }),
  {
    title: 'Name the Country From Its Outline: Asia Map Quiz (6 Shapes)',
    description:
      'Six countries in Asia, drawn as outlines with no names: can you get all six? The answers are upside down at the bottom: Japan, India, Thailand, Vietnam, the Philippines and Sri Lanka. Asia has 48 countries on the United Nations’ list of regions, more than any continent except Africa. Colour in the ones you have visited on a free world map. #geographyquiz #asia #mapquiz',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz with six postage stamps, each showing the outline of an Asian country to name: Japan, India, Thailand, Vietnam, the Philippines and Sri Lanka.',
    tags: ['Geography quiz', 'Asia map', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 12 · A gallery wall

const CITIES_META = JSON.parse(await readFile('src/data/maps/canada-cities.meta.json', 'utf8'));
/** The sample cities poster. It draws on the cities map: the provinces as a base, the 45 cities as points. */
async function citiesPoster(settings: Partial<PosterSettings>, w: number) {
  const s = sample('cities-modern-cartographer');
  const full = { ...defaultSettings(CANADA_CITIES_MAP), ...s.settings, ...settings };
  const format = getFormat(full.format);
  const g = MAPS.canada.geometry;
  const geometry = { id: 'canada-cities', lod: 'display', width: g.width, height: g.height, shapes: {}, points: CITY_POINTS, baseShapes: g.shapes, lakes: g.lakes, graticule: g.graticule };
  const scene = composePoster(
    { def: CANADA_CITIES_MAP, meta: CITIES_META as never, geometry: geometry as never, selection: normalizeSelection(CANADA_CITIES_MAP, s.visited, s.wishlist), settings: full, format },
    await loadFonts(fontsFor(full)),
  );
  return { png: await toPng(scene, Math.round(w * PX)), w, h: (w * format.height) / format.width };
}

const galleryWall = pin(
  'travel-map-gallery-wall-ideas',
  VANILLA,
  async (p, t) => {
    halftone(p, { x: 0, y: 0, w: W, h: 620 }, t.tint, 30, 'tr', 11);
    topBar(p, t, 'Wall art idea');
    const head = shout(p, ['A gallery wall', 'of everywhere', 'you’ve [been]'], M, 124, 126, t.ink, { mark: t.accent, markInk: WARM });
    const frameW = 11;
    const mat = 28;
    const edge = (frameW + mat) * 2;
    const gap = 30;
    const top = head.y + 62;
    const zoneH = FLOOR - 40 - top;
    // Left: Canada, upright. Right: the world above Canada's cities, both wide.
    const rightH = (zoneH - gap) / 2;
    const wideW = ((rightH - edge) * 4) / 3;
    const tallW = W - M * 2 - gap - (wideW + edge) - edge;
    const canada = sample('canada-nordic-explorer');
    const left = await posterPng({ ...canada.settings, accent: 'slate' }, 'canada', canada.visited, canada.wishlist, tallW);
    const world = sample('world-midnight-atlas');
    const upper = await posterPng({ ...world.settings, accent: 'copper' }, 'world', world.visited, [], wideW);
    const lower = await citiesPoster({ template: 'travel-journal', accent: 'teal' }, wideW);
    const lx = M;
    const ly = top + (zoneH - (left.h + edge)) / 2;
    const rx = M + left.w + edge + gap;
    const overlays: Overlay[] = [
      ...(await framed(left, lx, ly, '#1B1B1E', frameW, mat)),
      ...(await framed(upper, rx, top, '#B88A5B', frameW, mat)),
      ...(await framed(lower, rx, top + rightH + gap, '#1B1B1E', frameW, mat)),
    ];
    p.text('Three sample posters: Nordic Explorer, Midnight Atlas and Travel Journal designs', W / 2, FLOOR - 2, sans(18, t.soft, { anchor: 'middle' }));
    band(p, t, 'Design yours free');
    return { overlays, over: (q) => sticker(q, ['3 maps', '4 designs'], W - M - 112, head.y - 12, 98, { fill: YELLOW, tilt: 10 }) };
  },
  {
    title: 'Travel Map Gallery Wall Ideas: Canada, the World and Your Cities',
    description:
      'A gallery wall idea for travellers: three map posters of where you have been. One for the provinces, one for the world and one for the cities you have visited, each in a different design. Make them free on WorldTripMap with your own title and dates, and download print-ready PDFs sized for standard frames such as 12×16 and 18×24 in. #gallerywall #travelwallart #homedecor',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.posters,
    alt: 'A gallery wall of three framed travel map posters: a tall map of Canada beside a wide map of the world and a wide map of Canadian cities.',
    tags: ['Gallery wall', 'Travel wall art', 'Home decor'],
  },
);

// ------------------------------------------------------------------ 13 · The biggest country on every continent

const BIGGEST: [continent: string, id: string, fill: string][] = [
  ['Europe', 'RUS', MINT],
  ['Asia', 'CHN', SALMON],
  ['North America', 'USA', LILAC],
  ['South America', 'BRA', PEACH],
  ['Oceania', 'AUS', SKYBLUE],
  ['Africa', 'DZA', YELLOW],
];
// Each is the largest country of its continent among the ten largest in the world.
for (const [continent, id] of BIGGEST) {
  const first = LARGEST_TEN.find((x) => unit(x).group === unit(id).group);
  if (first !== id) throw new Error(`${id} is not the largest country in ${continent}.`);
}

const biggestByContinent = pin(
  'biggest-country-on-every-continent',
  OCEAN,
  (p, t) => {
    topBar(p, t, 'Geography facts', WARM, K);
    const head = shout(p, ['The biggest country', 'on every [continent]'], M, 124, 106, t.ink, { mark: YELLOW });
    const c = mapCtx(p, 'world', t, { look: { land: '#2C4FA6', coast: '#2C4FA6', border: t.paper, sphereLine: t.paper, graticule: undefined } });
    const mapH = 478;
    const placed = placeMap(c, { x: 22, y: head.y + 34, w: W - 44, h: mapH });
    fillAreas(c, placed, Object.fromEntries(BIGGEST.map(([, id, fill]) => [id, fill])));
    const top = head.y + 34 + mapH + 30;
    const rowH = (FLOOR - 54 - top) / BIGGEST.length;
    BIGGEST.forEach(([continent, id, fill], i) => {
      const y = top + i * rowH + rowH / 2;
      const [mx, my] = placed.at(...MAPS.world.meta.features[id].label);
      p.circle(mx, my, 15, { fill: K });
      p.text(String(i + 1), mx, my + 8, anton(19, WARM, { anchor: 'middle', tracking: 0 }));
      p.circle(M + 21, y, 21, { fill });
      p.text(String(i + 1), M + 21, y + 10.5, anton(25, K, { anchor: 'middle', tracking: 0 }));
      p.text(continent, M + 62, y - 9, bold(16, t.soft, { tracking: 150, upper: true }));
      p.text(unit(id).name, M + 62, y + 24, anton(34, t.ink));
      p.text(`${fmt(LAND_KM2[id])} km²`, W - M, y + 12, bold(26, t.ink, { anchor: 'end' }));
      if (i) p.line(M, y - rowH / 2, W - M, y - rowH / 2, { stroke: t.tint, strokeWidth: 2 });
    });
    p.text('Land area: World Bank, 2022. Continents as the UN lists them, so Russia counts in Europe.', M, FLOOR - 4, sans(17, t.soft));
    band(p, t, 'Map your world');
  },
  {
    title: 'The Biggest Country on Every Continent (By Land Area, With Map)',
    description: `The largest country on each continent by land area: Russia in Europe (${fmt(LAND_KM2.RUS)} km²), China in Asia (${fmt(LAND_KM2.CHN)}), the United States in North America (${fmt(LAND_KM2.USA)}), Brazil in South America (${fmt(LAND_KM2.BRA)}), Australia in Oceania (${fmt(LAND_KM2.AUS)}) and Algeria in Africa (${fmt(LAND_KM2.DZA)}). Source: World Bank, 2022; continents as the UN lists them. #geographyfacts #worldmap #geography`,
    link: `${SITE}/guides/what-percentage-of-the-world-have-you-visited/`,
    board: BOARDS.geography,
    alt: 'A world map with the largest country on each continent coloured in: Russia, China, the United States, Brazil, Australia and Algeria, listed with their land areas.',
    tags: ['Geography facts', 'World map', 'Geography'],
  },
);

// ------------------------------------------------------------------ 15 · Atlantic Canada

const ATLANTIC: [id: string, fill: string][] = [
  ['CA-NL', YELLOW],
  ['CA-NS', SALMON],
  ['CA-NB', MINT],
  ['CA-PE', LILAC],
];
const SHORT: Record<string, string> = {
  'Akami-Uapishkᵁ-KakKasuak-Mealy Mountains': 'Mealy Mountains',
  'Pier 21 and the Halifax waterfront': 'Pier 21 and the waterfront',
  'Red Bay Basque Whaling Station': 'Red Bay Whaling Station',
  'Prince Edward Island National Park': 'PEI National Park',
};
/** WorldTripMap's well-known places in a province, then its national parks, then its World Heritage Sites. */
function placesIn(id: string): string[] {
  const inside = CANADA_PLACES.places.filter((pl) => pl.within === id);
  return (['sight', 'park', 'heritage'] as const).flatMap((kind) => inside.filter((pl) => pl.kind === kind).map((pl) => SHORT[pl.name] ?? pl.name));
}
const ATLANTIC_TOTAL = ATLANTIC.reduce((sum, [id]) => sum + placesIn(id).length, 0);

const atlanticCanada = pin(
  'atlantic-canada-bucket-list',
  TEAL,
  (p, t) => {
    topBar(p, t, 'Canada bucket list', WARM, K);
    const head = shout(p, ['Atlantic Canada', '[bucket list]'], M, 124, 128, t.ink, { mark: YELLOW });
    sticker(p, [String(ATLANTIC_TOTAL), 'places'], W - M - 96, head.y - 62, 92, { fill: SALMON, tilt: 10, sizes: [64, 30] });
    const top = head.y + 56;
    const gap = 28;
    /** One province's places under its name, in `cols` columns. */
    const block = (id: string, fill: string, r: Rect, cols: number, size: number, step?: number) => {
      const list = placesIn(id);
      p.path(roundRect(r.x, r.y + 2, 30, 30, 7), { fill, stroke: K, strokeWidth: 2.6 });
      p.text(region(id).name, r.x + 44, r.y + 30, p.fit(region(id).name, anton(32, K), r.w - 50, 20));
      const rows = Math.ceil(list.length / cols);
      const rowH = step ?? Math.min(42, (r.h - 58) / rows);
      list.forEach((name, i) => {
        const x = r.x + Math.floor(i / rows) * (r.w / cols);
        const y = r.y + 58 + (i % rows) * rowH + rowH / 2;
        box(p, x, y - 9, 18);
        p.text(name, x + 28, y + size * 0.36, p.fit(name, bold(size, K), r.w / cols - 38, 13));
      });
    };
    // Top row: the four provinces on a map, and the largest list beside it.
    const mw = 300;
    const rowTop = 392;
    const mapR: Rect = { x: M, y: top, w: mw, h: rowTop };
    p.group({ transform: rotate(-1.8, mapR.x + mapR.w / 2, mapR.y + mapR.h / 2) }, () => {
      card(p, mapR, { fill: SEA, radius: 6, shadow: 11 });
      const fills = Object.fromEntries(ATLANTIC);
      geoMap(p, { x: mapR.x + 3, y: mapR.y + 3, w: mapR.w - 6, h: mapR.h - 6 }, {
        centre: [-60, 51.5],
        view: [-67.6, 43.4, -52.4, 60.4],
        layers: [
          { features: NE.countries, fill: () => SHORE },
          { features: NE.provinces, fill: (f) => (fills[f.properties.iso_3166_2] ? null : SHORE), stroke: '#CFC3A8', strokeWidth: 1.2 },
          { features: NE.provinces, fill: (f) => fills[f.properties.iso_3166_2] ?? null, stroke: K, strokeWidth: 1.4 },
        ],
      });
      p.path(roundRect(mapR.x, mapR.y, mapR.w, mapR.h, 6), { stroke: K, strokeWidth: 4, lineJoin: 'round' });
    });
    const nl: Rect = { x: M + mw + gap, y: top, w: W - M * 2 - mw - gap, h: rowTop };
    card(p, nl, { shadow: 11 });
    block('CA-NL', YELLOW, { x: nl.x + 26, y: nl.y + 24, w: nl.w - 44, h: nl.h - 40 }, 2, 19);
    // Bottom row: the other three, side by side.
    const low: Rect = { x: M, y: top + rowTop + gap, w: W - M * 2, h: FLOOR - (top + rowTop + gap) };
    card(p, low, { shadow: 11 });
    const colW = (low.w - 52) / 3;
    const most = Math.max(...ATLANTIC.slice(1).map(([id]) => placesIn(id).length));
    const step = Math.min(42, (low.h - 40 - 58) / most);
    ATLANTIC.slice(1).forEach(([id, fill], i) => block(id, fill, { x: low.x + 26 + i * colW, y: low.y + 24, w: colW - 8, h: low.h - 40 }, 1, 18, step));
    // The two shorter lists leave room for a note.
    const nx = low.x + 26 + colW + 6;
    const ny = low.y + low.h - 74;
    ['every national park and', 'UNESCO site out east is here'].forEach((line, i) => p.text(line, nx + i * 18, ny + i * 40, hand(38, RED), rotate(-2.5, nx, ny)));
    band(p, t, 'Tick them off');
  },
  {
    title: `Atlantic Canada Bucket List: ${ATLANTIC_TOTAL} Places in 4 Provinces (Checklist)`,
    description: `${ATLANTIC_TOTAL} places to see in Atlantic Canada: Newfoundland and Labrador (Signal Hill, Gros Morne, L’Anse aux Meadows), Nova Scotia (Peggy’s Cove, the Cabot Trail, Lunenburg), New Brunswick (Hopewell Rocks, Fundy National Park) and Prince Edward Island (Green Gables, Confederation Bridge). Every national park and UNESCO site in the four provinces is on the list. Tick them off on a free map of Canada. #atlanticcanada #novascotia #canadatravel`,
    link: `${SITE}/maps/canada/`,
    board: BOARDS.canadaBucket,
    alt: `A checklist of ${ATLANTIC_TOTAL} places in Atlantic Canada under each province’s name, with a map of Newfoundland and Labrador, Nova Scotia, New Brunswick and Prince Edward Island.`,
    tags: ['Atlantic Canada', 'Nova Scotia', 'Canada travel'],
  },
);

// ------------------------------------------------------------------ 16 · The world, by shape

const worldQuiz = pin(
  'which-country-is-this-world-shapes',
  LAVENDER,
  (p, t) =>
    stampQuiz(p, t, {
      tag: 'Geography quiz · World',
      lines: ['Which country', 'is [this]?'],
      mark: t.accent,
      markInk: WARM,
      edition: 'World',
      shapes: [countryShape('AUS'), countryShape('BRA'), countryShape('MEX'), countryShape('ZAF'), countryShape('NZL', 8), countryShape('CHL')],
      answers: ['Australia', 'Brazil', 'Mexico', 'South Africa', 'New Zealand', 'Chile'],
      cta: 'Map your countries',
      badge: ['Six', 'shapes'],
      badgeFill: YELLOW,
    }),
  {
    title: 'Which Country Is This? Map Outline Quiz With 6 Shapes',
    description:
      'Six countries from four continents, shown as blank outlines: Australia, Brazil, Mexico, South Africa, New Zealand and Chile. Did you get them all? (The hole in South Africa is Lesotho, a separate country.) The answers are upside down at the bottom of the pin. Then mark the countries you have visited on a free world map. #geographyquiz #mapquiz #trivia',
    link: `${SITE}/maps/world/`,
    board: BOARDS.geography,
    alt: 'A quiz with six postage stamps, each showing the outline of a country to name: Australia, Brazil, Mexico, South Africa, New Zealand and Chile.',
    tags: ['Geography quiz', 'Map quiz', 'Trivia'],
  },
);

// ------------------------------------------------------------------ 18 · Gift: tonight

const giftTonight = pin(
  'last-minute-gift-print-at-home-map-poster',
  CORAL,
  async (p, t) => {
    rays(p, W - 250, 900, t.tint, 22);
    topBar(p, t, 'Last-minute gift');
    const head = shout(p, ['Last-minute gift?', 'Make it [tonight]'], M, 124, 132, t.ink, { mark: WARM });
    const top = head.y + 62;
    // Three steps down the left.
    const steps: [string, string][] = [
      ['Mark', 'Tap the countries they’ve been to.'],
      ['Design', 'Pick one of four designs. Add a title and the years.'],
      ['Print', 'Download the PDF. Print it at home or at a print shop.'],
    ];
    const cw = 424;
    const gap = 24;
    const ch = (FLOOR - 4 - top - gap * 2) / 3;
    const body = bold(27, K);
    const wrapped = steps.map(([, text]) => p.wrap(text, body, cw - 60, 3));
    // Every card starts its words at the same height: the one that leaves the tallest card centred.
    const tall = 76 + 30 + Math.max(...wrapped.map((lines) => lines.length)) * 37;
    const pad = (ch - tall) / 2;
    steps.forEach(([name], i) => {
      const y = top + i * (ch + gap);
      card(p, { x: M, y, w: cw, h: ch }, { shadow: 10 });
      p.circle(M + 66, y + pad + 38, 38, { fill: K });
      p.text(String(i + 1), M + 66, y + pad + 58, anton(48, YELLOW, { anchor: 'middle', tracking: 0 }));
      p.text(name, M + 124, y + pad + 62, anton(64, K));
      wrapped[i].forEach((line, k) => p.text(line, M + 30, y + pad + 76 + 30 + 27 + k * 37, body));
    });
    // The result, framed, on the right.
    const s = sample('world-midnight-atlas');
    const poster = await posterPng({ template: 'travel-journal', format: 'print', title: 'Places We’ve Been', name: 'Sample travellers', dates: '2009–2026', accent: 'teal' }, 'world', s.visited, [], 332);
    const frameW = 12;
    const mat = 26;
    const ow = poster.w + (frameW + mat) * 2;
    const oh = poster.h + (frameW + mat) * 2;
    const fx = W - M - ow + 4;
    const fy = top + (FLOOR - 40 - top - oh) / 2;
    const overlays = await framed(poster, fx, fy, '#1B1B1E', frameW, mat);
    p.text('Travel Journal design,', fx + ow / 2, fy + oh + 40, sans(18, t.soft, { anchor: 'middle' }));
    p.text('shown with sample data', fx + ow / 2, fy + oh + 64, sans(18, t.soft, { anchor: 'middle' }));
    band(p, t, 'Start their map');
    return {
      overlays,
      over: (q) => sticker(q, ['Free', 'no sign-up'], fx + ow - 40, fy + 10, 84, { fill: YELLOW, tilt: 12, sizes: [48, 25] }),
    };
  },
  {
    title: 'Last-Minute Gift Idea: A Travel Map Poster You Can Print Tonight',
    description:
      'Need a gift by tomorrow? Make a travel map poster tonight in three steps. One: tap the countries they have been to. Two: pick one of four designs and add a title and the years. Three: download the print-ready PDF and print it at home at 8×10 in or A4, or at a print shop at up to 18×24 in. Free, with no sign-up and nothing to ship. #lastminutegifts #diygifts #travelgifts',
    link: `${SITE}/guides/print-a-travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'Three steps to a last-minute gift, Mark, Design and Print, beside a framed travel map poster of the world.',
    tags: ['Last minute gifts', 'DIY gifts', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ 19 · How big is Canada?

const TOP5 = LARGEST_TEN.slice(0, 5);
const CANADA_RANK = LARGEST_TEN.indexOf('CAN') + 1;
if (CANADA_RANK !== 4) throw new Error('Canada is no longer fourth by land area: rewrite this pin.');

const canadaSize = pin(
  'canada-second-largest-or-fourth',
  BERRY,
  (p, t) => {
    rays(p, W / 2, 260, t.tint, 22);
    topBar(p, t, 'Canada facts', WARM, K);
    const head = shout(p, ['Is Canada the', '[2nd] biggest country', 'or the [4th]?'], M, 124, 118, t.ink, { mark: YELLOW });
    const top = head.y + 60;
    const gap = 26;
    const cw = (W - M * 2 - gap) / 2;
    const ch = 330;
    const cards: [string, string, string, string][] = [
      ['Land and fresh water', '2nd', `${fmt(CANADA_TOTAL_AREA_KM2)} km²`, 'Only Russia is bigger.'],
      ['Land alone', '4th', `${fmt(LAND_KM2.CAN)} km²`, 'China and the United States move ahead.'],
    ];
    cards.forEach(([name, rank, area, text], i) => {
      const x = M + i * (cw + gap);
      card(p, { x, y: top, w: cw, h: ch }, { shadow: 10, fill: i ? WARM : YELLOW });
      p.text(name, x + 28, top + 48, bold(19, K, { tracking: 130, upper: true }));
      p.text(rank, x + 26, top + 196, anton(150, K, { tracking: 0 }));
      p.text(area, x + 28, top + 246, bold(28, K));
      const lines = p.wrap(text, bold(21, K), cw - 56, 2);
      lines.forEach((line, k) => p.text(line, x + 28, top + 282 + k * 28, bold(21, K)));
    });
    sticker(p, ['Both', 'are true'], W - M - 52, top + 2, 78, { fill: SALMON, tilt: 9 });
    // The five largest by land, as bars.
    const by = top + ch + 62;
    p.text('The five largest countries by land area', M, by, bold(19, t.ink, { tracking: 130, upper: true }));
    const rowH = (FLOOR - 40 - (by + 22)) / TOP5.length;
    const max = LAND_KM2[TOP5[0]];
    TOP5.forEach((id, i) => {
      const y = by + 22 + i * rowH + rowH / 2;
      const mine = id === 'CAN';
      p.text(unit(id).name, M, y + 9, bold(24, t.ink));
      const bx = M + 204;
      const bw = ((W - M - bx - 150) * LAND_KM2[id]) / max;
      p.rect(bx, y - rowH * 0.31, bw, rowH * 0.62, { fill: mine ? YELLOW : WARM, stroke: K, strokeWidth: 3 });
      p.text(fmt(LAND_KM2[id]), bx + bw + 14, y + 8, bold(21, t.ink));
    });
    p.text('Total area: Statistics Canada. Land area: World Bank, 2022.', M, FLOOR - 4, sans(17, t.soft));
    band(p, t, 'Canada’s 13, by size');
  },
  {
    title: 'Is Canada the 2nd Largest Country or the 4th? Both, and Here Is Why',
    description: `Canada is the world’s second-largest country by total area: ${fmt(CANADA_TOTAL_AREA_KM2)} km² of land and fresh water (Statistics Canada), behind only Russia. Count land alone and it is fourth, at ${fmt(LAND_KM2.CAN)} km² (World Bank, 2022), behind Russia, China and the United States. The difference is its lakes and rivers. See Canada’s 13 provinces and territories by size. #canadafacts #canada #geography`,
    link: `${SITE}/guides/canada-provinces-and-territories/`,
    board: BOARDS.geography,
    alt: `Two cards comparing Canada’s rank by size: 2nd by land and fresh water at ${fmt(CANADA_TOTAL_AREA_KM2)} km², 4th by land alone at ${fmt(LAND_KM2.CAN)} km², with a bar chart of the five largest countries by land area.`,
    tags: ['Canada facts', 'Canada', 'Geography'],
  },
);

// ------------------------------------------------------------------ 20 · Bingo

const BINGO = [
  'starts with S', 'is an island', 'is in Africa', 'you reached by train', 'has no coast',
  'is in Asia', 'has a four-letter name', 'you crossed into on foot', 'is in the Caribbean', 'is one of the ten largest',
  'you’ve visited twice', 'is in South America', '', 'is in Europe', 'you stayed in for a month',
  'is south of the equator', 'you reached by boat', 'is in Oceania', 'is on the equator', 'is in North America',
  'you’d go back to tomorrow', 'is in Central America', 'you saw in a day', 'reaches the Arctic Circle', 'is a kingdom',
];
const DAUBED = [0, 5, 13, 16, 19];

const bingo = pin(
  'countries-visited-travel-bingo',
  COBALT,
  (p, t) => {
    rays(p, W / 2, 780, t.tint, 22);
    topBar(p, t, 'Travel game');
    const head = shout(p, ['Countries [bingo]'], M, 118, 170, t.ink, { mark: YELLOW });
    p.text('Dab a square for a country that…', M, head.y + 56, bold(30, t.ink));
    p.text('Five in a row wins.', W - M, head.y + 56, hand(44, t.accent, { anchor: 'end' }));
    const top = head.y + 96;
    const size = Math.min(W - M * 2, FLOOR - 6 - top);
    const gx = (W - size) / 2;
    card(p, { x: gx, y: top, w: size, h: size }, { shadow: 12, radius: 14, fill: K });
    const pad = 10;
    const gap = 8;
    const cell = (size - pad * 2 - gap * 4) / 5;
    const tints = [WARM, '#FFE9A6', '#CFEEDF', '#FFD8CB', '#E2DAFF'];
    BINGO.forEach((text, i) => {
      const x = gx + pad + (i % 5) * (cell + gap);
      const y = top + pad + Math.floor(i / 5) * (cell + gap);
      if (!text) {
        p.path(roundRect(x, y, cell, cell, 8), { fill: YELLOW });
        p.text('Free', x + cell / 2, y + cell / 2 + 4, anton(52, K, { anchor: 'middle' }));
        p.text('your home country', x + cell / 2, y + cell / 2 + 36, bold(14.5, K, { anchor: 'middle' }));
        return;
      }
      p.path(roundRect(x, y, cell, cell, 8), { fill: tints[(i * 3 + Math.floor(i / 5)) % tints.length] });
      const spec = bold(21, K);
      const lines = p.wrap(text, spec, cell - 28, 4);
      lines.forEach((line, k) => p.text(line, x + cell / 2, y + cell / 2 + 7 + (k - (lines.length - 1) / 2) * 26, { ...spec, anchor: 'middle' }));
    });
    // A few squares already dabbed, as in a game under way.
    DAUBED.forEach((i, k) => {
      const x = gx + pad + (i % 5) * (cell + gap) + cell / 2 + [4, -5, 3, -2, 5][k];
      const y = top + pad + Math.floor(i / 5) * (cell + gap) + cell / 2 + [-3, 4, 2, -4, 3][k];
      p.circle(x, y, cell * 0.4, { fill: RED, fillOpacity: 0.5 });
      p.circle(x, y, cell * 0.4, { stroke: RED, strokeWidth: 3, strokeOpacity: 0.75 });
    });
    const under = top + size + 12;
    p.text('Save it for your next trip. Loser buys the coffee.', W / 2, under + (FLOOR + 14 - under) / 2 + 14, hand(44, t.ink, { anchor: 'middle' }));
    band(p, t, 'Count your countries');
  },
  {
    title: 'Countries Visited Bingo: A Free Travel Game for Your Bucket List',
    description:
      'Travel bingo for the countries you have visited: dab a square for a country that starts with S, is an island, has no coast, sits on the equator, or that you reached by train, by boat or on foot. Five in a row wins. Save it, play it with friends, then count your countries on a free world map of all 195. #travelbingo #travelgames #bucketlist',
    link: `${SITE}/maps/world/`,
    board: BOARDS.checklists,
    alt: 'A five-by-five travel bingo card with squares such as a country that starts with S, is an island, is in Africa or that you reached by train, and a free square in the middle.',
    tags: ['Travel bingo', 'Travel games', 'Bucket list'],
  },
);

// ------------------------------------------------------------------ 21 · Gift: for Mom and Dad

const giftParents = pin(
  'christmas-gift-for-parents-who-travel',
  EMERALD,
  (p, t) =>
    giftPin(p, t, {
      tag: 'Christmas gift idea',
      lines: ['For Mom & Dad:', 'a lifetime of travel', 'on [one poster]'],
      mark: YELLOW,
      settings: { template: 'travel-journal', format: 'print-wide', title: 'Forty Years of Travel', name: 'Sample travellers', dates: '1986–2026', accent: 'brick' },
      posterW: 644,
      frame: '#1B1B1E',
      ribbon: [RED, '#D63C20'],
      tagLines: ['To: Mom & Dad', 'Love, the kids'],
      badge: ['Free', 'to make'],
      badgeFill: YELLOW,
      design: 'Travel Journal',
      points: ['Their countries', 'Their years', 'Print-ready PDF'],
      cta: 'Make their map',
    }),
  {
    title: 'Christmas Gift for Parents Who Travel: Their Whole Life on One Map',
    description:
      'A Christmas gift idea for parents or grandparents who have travelled all their lives: one poster of every country they have been to, with a title and their travel years. Colour in their countries on WorldTripMap, choose one of four designs and download a print-ready PDF to frame. Free to make, no sign-up. Also for retirements and milestone birthdays. #christmasgifts #giftsforparents #travelgifts',
    link: `${SITE}/travel-map-poster/`,
    board: BOARDS.gifts,
    alt: 'A framed world map poster titled Forty Years of Travel, tied with a red ribbon and a gift tag that reads To: Mom & Dad, on a green wall.',
    tags: ['Christmas gifts', 'Gifts for parents', 'Travel gifts'],
  },
);

// ------------------------------------------------------------------ schedule

/** Seven days, three a day: a quiz or fact, a checklist or game, and a gift, poster or Canada pin. */
const SCHEDULE: Pin[][] = [
  [europeQuiz, europeList, giftEverywhere],
  [whichIsBigger, asiaList, provinceQuiz],
  [aToZ, africaList, giftForTwo],
  [asiaQuiz, northAmericaList, galleryWall],
  [biggestByContinent, southAmericaList, atlanticCanada],
  [worldQuiz, oceaniaList, giftTonight],
  [canadaSize, bingo, giftParents],
];

await buildWeek(SCHEDULE, OUT, ONLY);
