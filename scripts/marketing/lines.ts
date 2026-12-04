/**
 * Which countries each line of latitude or longitude runs across, in the order the line meets them:
 * west to east for a parallel, south to north for the meridian.
 *
 * Printed by scripts/marketing/lines-find.ts, which walks each line in steps of 0.02 degrees over
 * the pinned Natural Earth 5.1.2 outlines and asks which country holds each point. Re-run it after
 * a map data update. A crossing smaller than Natural Earth draws is missed by that method, so
 * `missing` carries the ones checked by hand against a source, with the source named.
 *
 * The Tropic of Cancer is not here: Natural Earth's Morocco covers Western Sahara, which this map
 * keeps separate, so that line would count the same ground twice.
 */

export interface MapLine {
  name: string;
  /** Degrees: latitude for a parallel, longitude for the meridian. */
  value: number;
  kind: 'parallel' | 'meridian';
  /** World map ids of the countries the line crosses, in order. */
  countries: string[];
  /** Territories it crosses, kept apart from the 195. */
  territories: string[];
  /** Countries the outlines are too coarse to catch, and where that was checked. */
  missing?: { id: string; what: string }[];
}

/** What to credit on a pin that uses these lists. */
export const LINE_SOURCE = 'Outlines: Natural Earth 5.1.2.';

export const LINES: Record<string, MapLine> = {
  equator: {
    name: "The equator",
    value: 0,
    kind: 'parallel',
    countries: ['ECU', 'COL', 'BRA', 'GAB', 'COG', 'COD', 'UGA', 'KEN', 'SOM', 'IDN'],
    territories: [],
    missing: [
      {
        id: 'STP',
        what: 'The equator crosses São Tomé and Príncipe on a small island off the south of São Tomé, too small to appear in these outlines. WorldAtlas, "Countries on the Equator", read 4 December 2026, counts eleven countries on land and two more island states whose waters it crosses without landfall.',
      },
    ],
  },
  capricorn: {
    name: "The Tropic of Capricorn",
    value: -23.43628,
    kind: 'parallel',
    countries: ['CHL', 'ARG', 'PRY', 'BRA', 'NAM', 'BWA', 'ZAF', 'MOZ', 'MDG', 'AUS'],
    territories: [],
  },
  arctic: {
    name: "The Arctic Circle",
    value: 66.56333,
    kind: 'parallel',
    countries: ['RUS', 'USA', 'CAN', 'NOR', 'SWE', 'FIN'],
    territories: ['GRL'],
  },
  meridian: {
    name: "The prime meridian",
    value: 0,
    kind: 'meridian',
    countries: ['GHA', 'TGO', 'BFA', 'MLI', 'DZA', 'ESP', 'FRA', 'GBR'],
    territories: ['ATA'],
  },
};
