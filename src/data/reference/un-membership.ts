/**
 * United Nations membership over time: when the newest member states joined, and the member states
 * that stopped existing. Two guides rest on this: "the newest countries in the world" and
 * "countries that no longer exist".
 *
 * Sources, all read on 20 November 2026:
 *   - un.org/en/member-states/ for every date of admission.
 *   - research.un.org/en/unmembers/currentmembers for the notes on seats that ended, merged or
 *     were continued by another state. The wording of `what` below follows those notes.
 *   - un.org/about-us for the two headline figures.
 *
 * Dates are the United Nations' own dates of admission, not dates of independence: the two differ,
 * sometimes by decades, which is the point the newest-countries guide makes.
 */

/** "the original 51 Member States in 1945", un.org/about-us. */
export const UN_FOUNDING_MEMBERS = 51;

/** "Currently made up of 193 Member States", un.org/about-us. A test holds this to the world map. */
export const UN_MEMBERS_TODAY = 193;

export interface Admission {
  /** World map id. */
  id: string;
  /** Date of admission, yyyy-mm-dd, as the United Nations lists it. */
  date: string;
  /** The United Nations' name for the state, where the map uses a shorter one. */
  unName?: string;
}

/**
 * Every state admitted from 1990 on, oldest first. The list stops there because this is the span
 * the guides cover: the break-up of the Soviet Union and of Yugoslavia, and the handful since.
 */
export const ADMISSIONS: Admission[] = [
  { id: 'NAM', date: '1990-04-23' },
  { id: 'LIE', date: '1990-09-18' },
  { id: 'EST', date: '1991-09-17' },
  { id: 'LVA', date: '1991-09-17' },
  { id: 'LTU', date: '1991-09-17' },
  { id: 'MHL', date: '1991-09-17' },
  { id: 'FSM', date: '1991-09-17', unName: 'Micronesia (Federated States of)' },
  { id: 'PRK', date: '1991-09-17', unName: "Democratic People's Republic of Korea" },
  { id: 'KOR', date: '1991-09-17', unName: 'Republic of Korea' },
  { id: 'ARM', date: '1992-03-02' },
  { id: 'AZE', date: '1992-03-02' },
  { id: 'KAZ', date: '1992-03-02' },
  { id: 'KGZ', date: '1992-03-02' },
  { id: 'MDA', date: '1992-03-02', unName: 'Republic of Moldova' },
  { id: 'SMR', date: '1992-03-02' },
  { id: 'TJK', date: '1992-03-02' },
  { id: 'TKM', date: '1992-03-02' },
  { id: 'UZB', date: '1992-03-02' },
  { id: 'BIH', date: '1992-05-22' },
  { id: 'HRV', date: '1992-05-22' },
  { id: 'SVN', date: '1992-05-22' },
  { id: 'GEO', date: '1992-07-31' },
  { id: 'CZE', date: '1993-01-19' },
  { id: 'SVK', date: '1993-01-19' },
  { id: 'MKD', date: '1993-04-08' },
  { id: 'ERI', date: '1993-05-28' },
  { id: 'MCO', date: '1993-05-28' },
  { id: 'AND', date: '1993-07-28' },
  { id: 'PLW', date: '1994-12-15' },
  { id: 'KIR', date: '1999-09-14' },
  { id: 'NRU', date: '1999-09-14' },
  { id: 'TON', date: '1999-09-14' },
  { id: 'TUV', date: '2000-09-05' },
  { id: 'SRB', date: '2000-11-01' },
  { id: 'CHE', date: '2002-09-10' },
  { id: 'TLS', date: '2002-09-27' },
  { id: 'MNE', date: '2006-06-28' },
  { id: 'SSD', date: '2011-07-14' },
];

/** How a seat ended: the state came apart, two states merged into one, or one joined another. */
export type FormerKind = 'came-apart' | 'merged' | 'joined';

export interface FormerState {
  id: string;
  /** What it was called while it held a seat. */
  name: string;
  kind: FormerKind;
  /** The year its seat ended, for the table. */
  year: number;
  /** What happened to it, following the United Nations' own note. */
  what: string;
  /** The countries on the world map that cover the same ground today. */
  today: string[];
}

/**
 * Member states that ended: they broke up, merged, or joined another member. Renames are not here,
 * because a rename changes nothing about the list of 195 and the map knows the old names anyway.
 */
export const FORMER_STATES: FormerState[] = [
  {
    id: 'ussr',
    kind: 'came-apart',
    name: 'Union of Soviet Socialist Republics',
    year: 1991,
    what: 'A founding member. Russia continued the seat from 24 December 1991. Ukraine and Belarus were members in their own right from the start, and the other twelve republics were admitted separately in 1991 and 1992.',
    today: ['RUS', 'UKR', 'BLR', 'EST', 'LVA', 'LTU', 'MDA', 'ARM', 'AZE', 'GEO', 'KAZ', 'KGZ', 'TJK', 'TKM', 'UZB'],
  },
  {
    id: 'yugoslavia',
    kind: 'came-apart',
    name: 'Socialist Federal Republic of Yugoslavia',
    year: 1992,
    what: 'A founding member until it broke up. Bosnia and Herzegovina, Croatia and Slovenia were admitted in May 1992, North Macedonia in 1993, Serbia in 2000 and Montenegro in 2006.',
    today: ['BIH', 'HRV', 'MKD', 'MNE', 'SRB', 'SVN'],
  },
  {
    id: 'czechoslovakia',
    kind: 'came-apart',
    name: 'Czechoslovakia',
    year: 1992,
    what: 'A founding member until its dissolution on 31 December 1992. Czechia and Slovakia were admitted as new members on 19 January 1993.',
    today: ['CZE', 'SVK'],
  },
  {
    id: 'east-germany',
    kind: 'joined',
    name: 'German Democratic Republic',
    year: 1990,
    what: 'East Germany acceded to the Federal Republic of Germany with effect from 3 October 1990, and the two seats became one.',
    today: ['DEU'],
  },
  {
    id: 'uar',
    kind: 'came-apart',
    name: 'United Arab Republic',
    year: 1961,
    what: 'Egypt merged with Syria on 22 February 1958 and the two sat as a single member. Syria left the union on 27 September 1961 and took its seat back.',
    today: ['EGY', 'SYR'],
  },
  {
    id: 'tanganyika-zanzibar',
    kind: 'merged',
    name: 'Tanganyika and Zanzibar',
    year: 1964,
    what: 'Both held seats. After the Articles of Union were ratified on 26 April 1964 they were represented as one member, which took the name United Republic of Tanzania on 1 November 1964.',
    today: ['TZA'],
  },
  {
    id: 'two-yemens',
    kind: 'merged',
    name: 'Yemen Arab Republic and People’s Democratic Republic of Yemen',
    year: 1990,
    what: 'The two Yemens merged on 22 May 1990 and have been represented as one member, Yemen, ever since.',
    today: ['YEM'],
  },
];
