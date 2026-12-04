/**
 * Works out which countries a line of latitude or longitude runs across, and prints
 * scripts/marketing/lines.ts.
 *
 *   npm run geo:fetch                                 (once: the Natural Earth files)
 *   npx tsx scripts/marketing/lines-find.ts > scripts/marketing/lines.ts
 *
 * The method is the plain one: walk the line in steps of 0.02 degrees and ask which country holds
 * each point, using the same pinned Natural Earth 5.1.2 outlines the maps and pins are drawn from.
 * A country is listed once, at the longitude (or latitude) where the line first meets it, so the
 * list reads in the order you would cross them: west to east along a parallel, south to north up
 * the meridian.
 *
 * It follows that a crossing smaller than Natural Earth draws is missed: the equator's eleventh
 * country, São Tomé and Príncipe, meets the line on an island too small to appear at this scale.
 * Those are noted by hand in lines.ts rather than guessed at here.
 */
import { geoContains } from 'd3-geo';
import { WORLD_UNITS } from '../../src/data/definitions/world';
import { NE, unitOf } from './pop-kit';

const STEP = 0.02;

interface Box {
  feature: GeoJSON.Feature;
  id: string;
  west: number;
  south: number;
  east: number;
  north: number;
}

const boxes: Box[] = [];
for (const feature of NE.countries) {
  const id = unitOf(feature);
  if (!id) continue;
  let west = 181;
  let south = 91;
  let east = -181;
  let north = -91;
  const walk = (node: unknown): void => {
    const a = node as number[] | unknown[];
    if (typeof a[0] === 'number') {
      const [lon, lat] = a as number[];
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, lat);
      north = Math.max(north, lat);
    } else for (const part of a) walk(part);
  };
  walk((feature.geometry as GeoJSON.Polygon | GeoJSON.MultiPolygon).coordinates);
  boxes.push({ feature: feature as unknown as GeoJSON.Feature, id, west, south, east, north });
}

/** Every unit the line meets, with the point at which it first meets it. */
function cross(kind: 'parallel' | 'meridian', value: number): { id: string; at: number }[] {
  const found = new Map<string, number>();
  for (const b of boxes) {
    const [from, to] = kind === 'parallel' ? [b.west, b.east] : [b.south, b.north];
    if (kind === 'parallel' ? value < b.south || value > b.north : value < b.west || value > b.east) continue;
    for (let at = from; at <= to; at += STEP) {
      const point: [number, number] = kind === 'parallel' ? [at, value] : [value, at];
      if (!geoContains(b.feature, point)) continue;
      const seen = found.get(b.id);
      if (seen === undefined || at < seen) found.set(b.id, at);
      break;
    }
  }
  return [...found].map(([id, at]) => ({ id, at })).sort((a, b) => a.at - b.at);
}

const status = (id: string) => WORLD_UNITS.find((u) => u.id === id)!.status;
const list = (ids: { id: string }[], want: 'territory' | 'country') =>
  ids.filter((c) => (want === 'territory' ? status(c.id) === 'territory' : status(c.id) !== 'territory')).map((c) => `'${c.id}'`);

const LINES: { key: string; name: string; kind: 'parallel' | 'meridian'; value: number; note: string }[] = [
  // The Tropic of Cancer is left out: Natural Earth's Morocco covers Western Sahara, which our map
  // keeps separate, so that line would count the same ground twice.
  { key: 'equator', name: 'The equator', kind: 'parallel', value: 0, note: 'Latitude 0.' },
  { key: 'capricorn', name: 'The Tropic of Capricorn', kind: 'parallel', value: -23.43628, note: 'Latitude 23.43628 south.' },
  { key: 'arctic', name: 'The Arctic Circle', kind: 'parallel', value: 66.56333, note: 'Latitude 66.56333 north.' },
  { key: 'meridian', name: 'The prime meridian', kind: 'meridian', value: 0, note: 'Longitude 0, from pole to pole.' },
];

const out: string[] = [];
out.push('/**');
out.push(' * Which countries each line of latitude or longitude runs across, in the order the line meets them:');
out.push(' * west to east for a parallel, south to north for the meridian.');
out.push(' *');
out.push(' * Printed by scripts/marketing/lines-find.ts, which walks each line in steps of 0.02 degrees over');
out.push(' * the pinned Natural Earth 5.1.2 outlines and asks which country holds each point. Re-run it after');
out.push(' * a map data update. A crossing smaller than Natural Earth draws is missed by that method, so');
out.push(' * `missing` carries the ones checked by hand against a source, with the source named.');
out.push(' */');
out.push('');
out.push('export interface MapLine {');
out.push('  name: string;');
out.push('  /** Degrees: latitude for a parallel, longitude for the meridian. */');
out.push('  value: number;');
out.push('  kind: \'parallel\' | \'meridian\';');
out.push('  /** World map ids of the countries the line crosses, in order. */');
out.push('  countries: string[];');
out.push('  /** Territories it crosses, kept apart from the 195. */');
out.push('  territories: string[];');
out.push('  /** Countries the outlines are too coarse to catch, and where that was checked. */');
out.push('  missing?: { id: string; what: string }[];');
out.push('}');
out.push('');
out.push('export const LINES: Record<string, MapLine> = {');
for (const line of LINES) {
  const ids = cross(line.kind, line.value);
  out.push(`  ${line.key}: {`);
  out.push(`    name: ${JSON.stringify(line.name)},`);
  out.push(`    value: ${line.value},`);
  out.push(`    kind: '${line.kind}',`);
  out.push(`    countries: [${list(ids, 'country').join(', ')}],`);
  out.push(`    territories: [${list(ids, 'territory').join(', ')}],`);
  out.push('  },');
}
out.push('};');
console.log(out.join('\n'));
