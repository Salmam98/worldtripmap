/**
 * The "pop" look for Pinterest pins: flat saturated colour, one heavy condensed face for headlines
 * (Anton), ink outlines with hard offset shadows, and stickers, stamps and tags in place of the
 * quiet editorial cards of the first three weeks.
 *
 * Shapes of countries and provinces are drawn straight from the pinned Natural Earth files, each
 * with an equal-area projection centred on itself, so a shape is true and two shapes drawn at the
 * same scale compare fairly. Run `npm run geo:fetch` once to download those files.
 */
import { readFile } from 'node:fs/promises';
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoPath } from 'd3-geo';
import type { Font } from 'opentype.js';
import { WORLD_UNITS } from '../../src/data/definitions/world';
import type { FontKey } from '../../src/lib/poster/fonts';
import type { Painter, TextSpec } from '../../src/lib/poster/painter';
import { rotate } from '../../src/lib/poster/scene';
import { CACHE_DIR } from '../geo/sources';
import { bold, brand, fonts, H, M, rectD, roundRect, W, type Rect, type Theme } from './pin-kit';

// ------------------------------------------------------------------ colour

/** The ink of every outline and hard shadow in the set. */
export const K = '#17161C';
/** Warm white, for cards, stamps and light type. */
export const WARM = '#FFF7E8';

export const YELLOW = '#FFCE3A';
export const RED = '#FF5436';
export const SALMON = '#FF7C5E';
export const BLUE = '#2747D9';
export const MINT = '#7FD6BC';
export const LILAC = '#BBA9FF';
export const SKYBLUE = '#7DB9FF';
export const PEACH = '#FFB98F';

export interface Pop extends Theme {
  /** A second accent. */
  pop2: string;
  /** A shade of the background, for quiet patterns and neighbouring land. */
  tint: string;
  /** True when the background is dark and type on it is light. */
  dark: boolean;
}

const pop = (bg: string, fg: string, mute: string, accent: string, pop2: string, tint: string): Pop => ({
  paper: bg, ink: fg, soft: mute, accent, onAccent: K, land: WARM, coast: K, line: tint, card: WARM, pop2, tint, dark: fg !== K,
});

export const COBALT = pop('#2747D9', '#FFFFFF', '#CDD6FF', YELLOW, SALMON, '#3558EA');
export const SUN = pop('#FFC83A', K, '#6A5210', RED, BLUE, '#FFD768');
export const CORAL = pop('#FF6A4B', K, '#5E1B0E', YELLOW, WARM, '#FF8166');
export const PINK = pop('#FFB8CC', K, '#6B3246', BLUE, RED, '#FFCBDA');
export const NIGHT = pop('#15161C', WARM, '#A8A9B4', YELLOW, SALMON, '#23252F');
export const EMERALD = pop('#0F7B63', WARM, '#BFE5DA', YELLOW, PEACH, '#17896F');
export const VANILLA = pop('#FFF1D8', K, '#6B5F4C', RED, BLUE, '#FFE6BC');
export const LAVENDER = pop('#C9BBFF', K, '#4A3F78', RED, YELLOW, '#D8CDFF');
export const SEAFOAM = pop('#A3E3CD', K, '#2E5B4C', RED, BLUE, '#B9ECDB');
export const SKY = pop('#BDE3FF', K, '#33566F', RED, YELLOW, '#D2ECFF');
export const BERRY = pop('#C2253A', WARM, '#F8CFD4', YELLOW, WARM, '#CE3449');
export const OCEAN = pop('#12307A', WARM, '#B9C6EC', YELLOW, SALMON, '#1A3C90');
export const LIME = pop('#D4EE5E', K, '#4E5A14', RED, BLUE, '#E1F584');
export const TANGERINE = pop('#FF9B3D', K, '#6B3A08', BLUE, WARM, '#FFB05F');
export const TEAL = pop('#0C6470', WARM, '#B6DDE2', YELLOW, SALMON, '#13737F');

// ------------------------------------------------------------------ type

const ANTON = 'anton' as FontKey;
{
  const opentype: any = await import('opentype.js');
  const parse = opentype.parse ?? opentype.default.parse;
  const file = await readFile('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff');
  (fonts as Map<string, Font>).set(ANTON, parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength)));
}

/** Anton, in capitals. Throws on a character the face cannot draw, so nothing falls back unseen. */
export function anton(size: number, fill: string, extra: Partial<TextSpec> = {}): TextSpec {
  return { font: ANTON, size, fill, tracking: 6, upper: true, ...extra };
}
function assertAnton(text: string): void {
  const font = (fonts as Map<string, Font>).get(ANTON)!;
  for (const ch of text.toUpperCase()) {
    if (ch !== ' ' && font.charToGlyphIndex(ch) === 0) throw new Error(`Anton has no glyph for "${ch}" in "${text}".`);
  }
}
/** Height of Anton's capitals, as a share of the type size. */
const CAP = 0.86;

export interface ShoutOptions {
  maxW?: number;
  /** Line height as a multiple of the type size. */
  lead?: number;
  anchor?: 'start' | 'middle';
  /** Colours of [marked] words: the block behind them and the type on it. */
  mark?: string;
  markInk?: string;
  min?: number;
}

/**
 * A headline in Anton, shrunk until its widest line fits. Words in [square brackets] sit on a
 * block of colour. Returns the baseline of the last line and the size used.
 */
export function shout(p: Painter, lines: string[], x: number, top: number, size: number, fill: string, o: ShoutOptions = {}): { y: number; size: number } {
  const maxW = o.maxW ?? W - M * 2;
  const lead = o.lead ?? 1.02;
  const plain = (line: string) => line.replace(/[[\]]/g, '');
  lines.forEach((line) => assertAnton(plain(line)));
  let s = size;
  while (Math.max(...lines.map((line) => p.measure(plain(line), anton(s, fill)))) > maxW && s > (o.min ?? 40)) s -= 2;
  let y = top;
  for (const line of lines) {
    y += s * lead;
    const spec = anton(s, fill);
    const total = p.measure(plain(line), spec);
    let cx = o.anchor === 'middle' ? x - total / 2 : x;
    for (const part of line.split(/(\[[^\]]*\])/).filter(Boolean)) {
      const marked = part.startsWith('[');
      const text = marked ? part.slice(1, -1) : part;
      const w = p.measure(text, spec);
      if (marked) {
        p.rect(cx - s * 0.08, y - s * (CAP + 0.07), w + s * 0.16, s * (CAP + 0.16), { fill: o.mark ?? YELLOW });
        p.text(text, cx, y, anton(s, o.markInk ?? K));
      } else {
        p.text(text, cx, y, spec);
      }
      cx += w + ((spec.tracking ?? 0) / 1000) * s;
    }
  }
  return { y, size: s };
}

// ------------------------------------------------------------------ pieces

export interface CardOptions {
  fill?: string;
  radius?: number;
  /** How far the hard shadow is thrown, right and down. */
  shadow?: number;
  stroke?: number;
  shadowFill?: string;
}

/** A card with an ink outline and a hard shadow. */
export function card(p: Painter, r: Rect, o: CardOptions = {}): void {
  const radius = o.radius ?? 18;
  const shadow = o.shadow ?? 10;
  if (shadow) p.path(roundRect(r.x + shadow, r.y + shadow, r.w, r.h, radius), { fill: o.shadowFill ?? K });
  p.path(roundRect(r.x, r.y, r.w, r.h, radius), { fill: o.fill ?? WARM, stroke: K, strokeWidth: o.stroke ?? 4, lineJoin: 'round' });
}

/** A many-pointed star, for stickers. */
export function burstPath(cx: number, cy: number, r: number, points = 18, inner = 0.88): string {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const a = (Math.PI * i) / points - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    d += `${i ? 'L' : 'M'}${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
}

export interface StickerOptions {
  fill?: string;
  ink?: string;
  tilt?: number;
  /** Type size of each line; by default the lines share the sticker evenly. */
  sizes?: number[];
  points?: number;
  round?: boolean;
}

/** A sticker: a starburst (or a disc) with a few short words, tilted. */
export function sticker(p: Painter, lines: string[], cx: number, cy: number, r: number, o: StickerOptions = {}): void {
  const ink = o.ink ?? K;
  lines.forEach(assertAnton);
  p.group({ transform: rotate(o.tilt ?? -10, cx, cy) }, () => {
    const shape = (x: number, y: number) => (o.round ? `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z` : burstPath(x, y, r, o.points ?? 18));
    p.path(shape(cx + 6, cy + 7), { fill: K });
    p.path(shape(cx, cy), { fill: o.fill ?? YELLOW, stroke: K, strokeWidth: 3.5, lineJoin: 'round' });
    const sizes = o.sizes ?? lines.map(() => (r * 1.25) / Math.max(lines.length, 1.6));
    const fitted = lines.map((line, i) => {
      let s = sizes[i];
      while (p.measure(line, anton(s, ink)) > r * 1.5 && s > 10) s -= 1;
      return s;
    });
    const total = fitted.reduce((a, s) => a + s * 1.02, 0);
    let y = cy - total / 2 + (fitted[0] * (1.02 - CAP)) / 2;
    lines.forEach((line, i) => {
      y += fitted[i] * 1.02;
      p.text(line, cx, y - fitted[i] * (1.02 - CAP), anton(fitted[i], ink, { anchor: 'middle' }));
    });
  });
}

export interface LabelOptions {
  fill?: string;
  ink?: string;
  size?: number;
  tilt?: number;
  anchor?: 'start' | 'middle' | 'end';
}

/** A small tag: capitals on a block of colour. Returns its width. */
export function label(p: Painter, text: string, x: number, y: number, o: LabelOptions = {}): number {
  const size = o.size ?? 20;
  const spec = bold(size, o.ink ?? WARM, { tracking: 150, upper: true });
  const w = p.measure(text, spec) + size * 1.5;
  const h = size * 2;
  const left = o.anchor === 'middle' ? x - w / 2 : o.anchor === 'end' ? x - w : x;
  const draw = () => {
    p.rect(left, y, w, h, { fill: o.fill ?? K });
    p.text(text, left + size * 0.75, y + h / 2 + size * 0.36, spec);
  };
  if (o.tilt) p.group({ transform: rotate(o.tilt, left + w / 2, y + h / 2) }, draw);
  else draw();
  return w;
}

/** The brand, top left, and an optional tag, top right. */
export function topBar(p: Painter, t: Pop, tag?: string, tagFill = K, tagInk = WARM): void {
  brand(p, t, M + 14, 84, 0.92);
  if (tag) label(p, tag, W - M, 62, { anchor: 'end', fill: tagFill, ink: tagInk, size: 19, tilt: 2 });
}

/** An arrow pointing right, drawn (Anton has none). */
export function arrowRight(p: Painter, x: number, y: number, size: number, stroke: string, width = 4): void {
  p.path(`M${x} ${y}H${x + size}M${x + size * 0.58} ${y - size * 0.36}L${x + size} ${y}L${x + size * 0.58} ${y + size * 0.36}`, {
    stroke, strokeWidth: width, lineCap: 'round', lineJoin: 'round',
  });
}

export const BAND = 118;

/** True for a colour too close to the ink for the two to be told apart. */
function nearInk(hex: string): boolean {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [rgb(hex), rgb(K)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 30;
}

/** The footer: a band of ink with the address on the left and the call to action as a button. */
export function band(p: Painter, t: Pop, cta: string, fill = t.dark ? t.accent : YELLOW): void {
  assertAnton(cta);
  const y = H - BAND;
  p.rect(0, y, W, BAND, { fill: K });
  // On a page that is itself almost ink the band would vanish: rule it off.
  if (nearInk(t.paper)) p.rect(0, y, W, 4, { fill: t.accent });
  p.text('worldtripmap.com', M, y + BAND / 2 + 9, bold(25, WARM, { tracking: 110, upper: true }));
  const spec = anton(34, K, { tracking: 14 });
  const tw = p.measure(cta, spec);
  const bw = tw + 106;
  const bx = W - M - bw;
  const by = y + (BAND - 66) / 2;
  p.path(roundRect(bx, by, bw, 66, 33), { fill });
  p.text(cta, bx + 32, by + 46, spec);
  arrowRight(p, bx + 32 + tw + 16, by + 33, 28, K, 4);
}

/** Rays fanning out from a point, in a shade of the background. */
export function rays(p: Painter, cx: number, cy: number, fill: string, count = 18, reach = 2200, opacity = 1): void {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a0 = (Math.PI * 2 * i) / count;
    const a1 = a0 + Math.PI / count;
    d += `M${cx} ${cy}L${(cx + reach * Math.cos(a0)).toFixed(1)} ${(cy + reach * Math.sin(a0)).toFixed(1)}L${(cx + reach * Math.cos(a1)).toFixed(1)} ${(cy + reach * Math.sin(a1)).toFixed(1)}Z`;
  }
  p.group({ clip: rectD({ x: 0, y: 0, w: W, h: H }) }, () => p.path(d, { fill, fillOpacity: opacity }));
}

/** A field of dots that shrink away from one corner, like a halftone screen. */
export function halftone(p: Painter, r: Rect, fill: string, pitch = 26, from: 'tl' | 'tr' | 'bl' | 'br' = 'br', max = 9): void {
  let d = '';
  const fx = from.endsWith('l') ? r.x : r.x + r.w;
  const fy = from.startsWith('t') ? r.y : r.y + r.h;
  const reach = Math.hypot(r.w, r.h);
  for (let y = r.y + pitch / 2, row = 0; y < r.y + r.h; y += pitch * 0.866, row++) {
    for (let x = r.x + (row % 2 ? pitch : pitch / 2); x < r.x + r.w; x += pitch) {
      const k = 1 - Math.hypot(x - fx, y - fy) / reach;
      const rad = max * Math.max(0, k * 1.5 - 0.5);
      if (rad > 0.7) d += `M${(x - rad).toFixed(1)} ${y.toFixed(1)}a${rad.toFixed(1)} ${rad.toFixed(1)} 0 1 0 ${(rad * 2).toFixed(1)} 0a${rad.toFixed(1)} ${rad.toFixed(1)} 0 1 0 ${(-rad * 2).toFixed(1)} 0Z`;
    }
  }
  p.path(d, { fill });
}

/** The outline of a postage stamp: a rectangle with a bite out of its edge every `pitch` units. */
export function perforated(x: number, y: number, w: number, h: number, r = 7, pitch = 24): string {
  const nx = Math.round(w / pitch);
  const ny = Math.round(h / pitch);
  const px = w / nx;
  const py = h / ny;
  let d = `M${x} ${y}`;
  for (let i = 0; i < nx; i++) d += `H${(x + px * (i + 0.5) - r).toFixed(2)}a${r} ${r} 0 0 0 ${r * 2} 0`;
  d += `H${x + w}`;
  for (let i = 0; i < ny; i++) d += `V${(y + py * (i + 0.5) - r).toFixed(2)}a${r} ${r} 0 0 0 0 ${r * 2}`;
  d += `V${y + h}`;
  for (let i = 0; i < nx; i++) d += `H${(x + w - px * (i + 0.5) + r).toFixed(2)}a${r} ${r} 0 0 0 ${-r * 2} 0`;
  d += `H${x}`;
  for (let i = 0; i < ny; i++) d += `V${(y + h - py * (i + 0.5) + r).toFixed(2)}a${r} ${r} 0 0 0 0 ${-r * 2}`;
  return `${d}Z`;
}

/** A tick box, as on a checklist. */
export function box(p: Painter, x: number, y: number, size: number, fill = '#FFFFFF'): void {
  p.rect(x, y, size, size, { fill, stroke: K, strokeWidth: 2.4, lineJoin: 'round' });
}

/** A bold tick, as made with a marker. */
export function check(p: Painter, x: number, y: number, size: number, stroke = K, width = 4.5): void {
  p.path(`M${x - size * 0.42} ${y + size * 0.02}L${x - size * 0.1} ${y + size * 0.36}L${x + size * 0.5} ${y - size * 0.42}`, {
    stroke, strokeWidth: width, lineCap: 'round', lineJoin: 'round',
  });
}

// ------------------------------------------------------------------ shapes from Natural Earth

type Position = [number, number];
type Ring = Position[];
export interface NeFeature {
  type: 'Feature';
  properties: Record<string, any>;
  geometry: { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] };
}

const EARTH_KM = 6371.0088;
const readFeatures = async (name: string): Promise<NeFeature[]> => {
  try {
    return JSON.parse(await readFile(`${CACHE_DIR}/${name}`, 'utf8')).features;
  } catch {
    throw new Error(`Missing ${CACHE_DIR}/${name}. Run "npm run geo:fetch" first.`);
  }
};
const COUNTRIES = await readFeatures('ne_50m_admin_0_countries_lakes.geojson');
const PROVINCES = (await readFeatures('ne_10m_admin_1_states_provinces_lakes.geojson')).filter((f) => f.properties.iso_a2 === 'CA');

/** d3 reads a ring wound the wrong way as "everything but this": turn such polygons round. */
const wound = (poly: Ring[]): Ring[] => (geoArea({ type: 'Polygon', coordinates: poly }) > 2 * Math.PI ? poly.map((ring) => [...ring].reverse()) : poly);
for (const f of [...COUNTRIES, ...PROVINCES]) {
  if (f.geometry.type === 'Polygon') f.geometry.coordinates = wound(f.geometry.coordinates);
  else f.geometry.coordinates = f.geometry.coordinates.map(wound);
}
const polygons = (f: NeFeature): Ring[][] => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates);
const multi = (polys: Ring[][]) => ({ type: 'MultiPolygon' as const, coordinates: polys });

/** The Natural Earth features that make up one unit of the world map. */
function unitFeatures(id: string): NeFeature[] {
  const unit = WORLD_UNITS.find((u) => u.id === id);
  if (!unit) throw new Error(`No world unit "${id}".`);
  const found = unit.ne.map((code) => COUNTRIES.find((f) => f.properties.ADM0_A3 === code)).filter(Boolean) as NeFeature[];
  if (!found.length) throw new Error(`No Natural Earth feature for "${id}".`);
  return found;
}

export interface Shape {
  /** Path data in kilometres, in an equal-area projection centred on the shape. */
  d: string;
  /** Bounding box, in kilometres. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Keeps the parts of a place that lie within `keep` degrees of its largest part, so far-off
 * islands (Svalbard, the Canaries, Easter Island) do not shrink the shape people know.
 */
function nearParts(polys: Ring[][], keep: number): Ring[][] {
  const sized = polys.map((poly) => ({ poly, area: geoArea({ type: 'Polygon', coordinates: poly }) }));
  const main = sized.reduce((a, b) => (b.area > a.area ? b : a));
  const centre = geoCentroid({ type: 'Polygon', coordinates: main.poly });
  return sized
    .filter((s) => s === main || (geoDistance(centre, geoCentroid({ type: 'Polygon', coordinates: s.poly })) * 180) / Math.PI <= keep)
    .map((s) => s.poly);
}

function project(polys: Ring[][]): Shape {
  const object = multi(polys);
  const [lon, lat] = geoCentroid(object);
  const projection = geoAzimuthalEqualArea().rotate([-lon, -lat]).scale(EARTH_KM).translate([0, 0]);
  const path = geoPath(projection).digits(1);
  const [[x0, y0], [x1, y1]] = path.bounds(object);
  return { d: path(object) ?? '', x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** The shape of a country (a unit of the world map). */
export function countryShape(id: string, keep = 12): Shape {
  return project(nearParts(unitFeatures(id).flatMap(polygons), keep));
}

/** The shape of a Canadian province or territory, by its ISO code (CA-ON). */
export function provinceShape(id: string, keep = 30): Shape {
  const f = PROVINCES.find((x) => x.properties.iso_3166_2 === id);
  if (!f) throw new Error(`No province "${id}".`);
  return project(nearParts(polygons(f), keep));
}

export interface ShapeStyle {
  fill?: string;
  stroke?: string;
  /** Outline width in layout units. */
  strokeWidth?: number;
  /** Throws a hard shadow this far right and down. */
  shadow?: number;
  shadowFill?: string;
}

/** Draws a shape at `scale` layout units per kilometre, centred on (cx, cy). */
export function drawShape(p: Painter, shape: Shape, cx: number, cy: number, scale: number, o: ShapeStyle = {}): void {
  const tx = cx - (shape.x + shape.w / 2) * scale;
  const ty = cy - (shape.y + shape.h / 2) * scale;
  if (o.shadow) p.path(shape.d, { fill: o.shadowFill ?? K, transform: [scale, 0, 0, scale, tx + o.shadow, ty + o.shadow] });
  p.path(shape.d, {
    fill: o.fill ?? WARM, stroke: o.stroke ?? K, strokeWidth: (o.strokeWidth ?? 2.5) / scale, lineJoin: 'round',
    transform: [scale, 0, 0, scale, tx, ty],
  });
}

/** The largest scale at which a shape fits a box. */
export const fitScale = (shape: Shape, w: number, h: number) => Math.min(w / shape.w, h / shape.h);

export interface GeoLayer {
  features: NeFeature[];
  /** The fill of a feature, or null to leave it out. */
  fill: (f: NeFeature) => string | null;
  stroke?: string;
  /** Outline width in layout units. */
  strokeWidth?: number;
}

export interface GeoMapOptions {
  /** Where the map is centred, [longitude, latitude]. */
  centre: Position;
  /** The corners of the area to show, [west, south, east, north], in degrees. */
  view: [number, number, number, number];
  layers: GeoLayer[];
}

export interface PlacedGeo {
  /** Where a longitude and latitude fall on the pin. */
  at: (lon: number, lat: number) => Position;
  /** Layout units per kilometre. */
  scale: number;
}

/** The world's countries and Canada's provinces and territories, as Natural Earth draws them. */
export const NE = { countries: COUNTRIES, provinces: PROVINCES };

const UNIT_OF = new Map<string, string>();
for (const u of WORLD_UNITS) for (const code of u.ne) UNIT_OF.set(code, u.id);
/** The world-map unit a Natural Earth country belongs to. */
export const unitOf = (f: NeFeature): string | undefined => UNIT_OF.get(f.properties.ADM0_A3);

/**
 * A small map, equal-area and centred where asked, cropped to `rect`. Layers are drawn in order;
 * features far from the centre are skipped.
 */
export function geoMap(p: Painter, rect: Rect, o: GeoMapOptions): PlacedGeo {
  const projection = geoAzimuthalEqualArea().rotate([-o.centre[0], -o.centre[1]]).scale(EARTH_KM).translate([0, 0]).clipAngle(110);
  const path = geoPath(projection).digits(1);
  const [w, s, e, n] = o.view;
  const edge: Position[] = [];
  for (let i = 0; i <= 20; i++) {
    const k = i / 20;
    edge.push([w + (e - w) * k, s], [w + (e - w) * k, n], [w, s + (n - s) * k], [e, s + (n - s) * k]);
  }
  const pts = edge.map((pt) => projection(pt)!).filter(Boolean);
  const x0 = Math.min(...pts.map((q) => q[0]));
  const x1 = Math.max(...pts.map((q) => q[0]));
  const y0 = Math.min(...pts.map((q) => q[1]));
  const y1 = Math.max(...pts.map((q) => q[1]));
  const scale = Math.min(rect.w / (x1 - x0), rect.h / (y1 - y0));
  const tx = rect.x + rect.w / 2 - ((x0 + x1) / 2) * scale;
  const ty = rect.y + rect.h / 2 - ((y0 + y1) / 2) * scale;
  const transform: [number, number, number, number, number, number] = [scale, 0, 0, scale, tx, ty];
  p.group({ clip: rectD(rect) }, () => {
    for (const layer of o.layers) {
      for (const f of layer.features) {
        const fill = layer.fill(f);
        if (!fill || (geoDistance(o.centre, geoCentroid(f as any)) * 180) / Math.PI > 95) continue;
        p.path(path(f as any) ?? '', {
          fill, stroke: layer.stroke, strokeWidth: layer.stroke ? (layer.strokeWidth ?? 1.3) / scale : undefined, lineJoin: 'round', transform,
        });
      }
    }
  });
  return {
    scale,
    at: (lon, lat) => {
      const [x, y] = projection([lon, lat])!;
      return [x * scale + tx, y * scale + ty];
    },
  };
}

/**
 * A political map of some countries: each unit in `fills` in its colour with ink borders, over
 * all other land in a quiet base colour.
 */
export function regionMap(p: Painter, rect: Rect, o: { centre: Position; view: [number, number, number, number]; fills: Record<string, string>; base: string; borderWidth?: number }): PlacedGeo {
  return geoMap(p, rect, {
    centre: o.centre,
    view: o.view,
    layers: [
      { features: COUNTRIES, fill: (f) => (o.fills[unitOf(f) ?? ''] ? null : o.base) },
      { features: COUNTRIES, fill: (f) => o.fills[unitOf(f) ?? ''] ?? null, stroke: K, strokeWidth: o.borderWidth },
    ],
  });
}

/** How big a country is on the ground: the side, in kilometres, of a square of the same area. */
export function countrySize(id: string): number {
  return Math.sqrt(geoArea(multi(unitFeatures(id).flatMap(polygons))) * EARTH_KM ** 2);
}

/** Natural Earth's own seven-colour scheme: neighbours never share a number. */
export function mapColour(id: string): number {
  return unitFeatures(id)[0].properties.MAPCOLOR7 as number;
}

/** Where a country's label would sit: the centre of its largest part, [longitude, latitude]. */
export function countryCentre(id: string): Position {
  const polys = unitFeatures(id).flatMap(polygons);
  const main = polys.reduce((a, b) => (geoArea({ type: 'Polygon', coordinates: b }) > geoArea({ type: 'Polygon', coordinates: a }) ? b : a));
  return geoCentroid({ type: 'Polygon', coordinates: main });
}
