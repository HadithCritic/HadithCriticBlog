/** Where a compiler worked, which is not always where they were born. */
export type CompilerRegion =
  | 'medina' | 'mecca' | 'basra' | 'kufa' | 'wasit' | 'baghdad' | 'jibal' | 'merv'
  | 'nishapur' | 'bukhara' | 'damascus' | 'jazira' | 'palestine' | 'egypt' | 'yemen'
  | 'maghrib' | 'andalus';

/**
 * Where each compiler region sits on the front page map: one city that stands
 * for the region, in degrees. Each text in
 * library.json names its compiler's region. `label` is the side of the point its name is
 * printed on; regions in the crowded Iraqi cluster print no name and show it
 * only in their callout.
 *
 * `color` is the region's color on the map's dark ground. Kufa red, Medina
 * green, Mecca black, Basra blue and Syria gold are the colors those centers
 * have in the Qira'at Atlas (src/styles/qiraat-collation.css), a little lighter
 * here so they show on the dark land; each other region has one of its own.
 */
export type LabelSide = 'left' | 'right' | 'top' | 'bottom';

export interface RegionPlace {
  name: string;
  /** The city the point is drawn at, named in the callout. */
  city: string;
  lon: number;
  lat: number;
  label?: LabelSide;
  color: string;
}

export const REGION_PLACES: Record<CompilerRegion, RegionPlace> = {
  medina: { name: 'Medina', city: 'Medina', lon: 39.61, lat: 24.47, label: 'left', color: '#2c9a55' },
  mecca: { name: 'Mecca', city: 'Mecca', lon: 39.83, lat: 21.42, label: 'left', color: '#0b0a09' },
  basra: { name: 'Basra', city: 'Basra', lon: 47.78, lat: 30.51, label: 'right', color: '#3b7bd6' },
  kufa: { name: 'Kufa', city: 'Kufa', lon: 44.4, lat: 32.03, label: 'left', color: '#cf3a29' },
  wasit: { name: 'Wāsiṭ', city: 'Wāsiṭ', lon: 46.3, lat: 32.19, color: '#7f9bb8' },
  baghdad: { name: 'Baghdad', city: 'Baghdad', lon: 44.36, lat: 33.31, label: 'top', color: '#8f74dc' },
  jibal: { name: 'al-Jibāl', city: 'Rayy', lon: 51.43, lat: 35.59, label: 'top', color: '#d97ba8' },
  merv: { name: 'Merv', city: 'Merv', lon: 61.83, lat: 37.66, label: 'bottom', color: '#a9b94c' },
  nishapur: { name: 'Khurasan', city: 'Nishapur', lon: 58.8, lat: 36.21, label: 'bottom', color: '#35b3b0' },
  bukhara: { name: 'Transoxiana', city: 'Bukhara', lon: 64.42, lat: 39.77, label: 'top', color: '#ece3cf' },
  damascus: { name: 'Syria', city: 'Damascus', lon: 36.29, lat: 33.51, label: 'top', color: '#dba823' },
  jazira: { name: 'al-Jazīra', city: 'Mosul', lon: 43.13, lat: 36.34, label: 'top', color: '#b9a0e8' },
  palestine: { name: 'Palestine', city: 'Jerusalem', lon: 35.23, lat: 31.78, label: 'left', color: '#c9b27a' },
  egypt: { name: 'Egypt', city: 'Fusṭāṭ', lon: 31.23, lat: 30.01, label: 'left', color: '#e27d3c' },
  yemen: { name: 'Yemen', city: 'Sanaa', lon: 44.21, lat: 15.35, label: 'right', color: '#a3734e' },
  maghrib: { name: 'Ifrīqiya', city: 'Qayrawān', lon: 10.1, lat: 35.68, label: 'bottom', color: '#5e9e8a' },
  andalus: { name: 'al-Andalus', city: 'Córdoba', lon: -4.78, lat: 37.88, label: 'bottom', color: '#c85f86' },
};
