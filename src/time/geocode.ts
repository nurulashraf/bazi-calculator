/** [name, asciiName ('' if same as name), countryCode, lat, lng, IANA timeZone] — sorted by population desc. */
export type CityRow = [string, string, string, number, number, string];

export interface City {
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
  timeZone: string;
}

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const toCity = (r: CityRow): City => ({ name: r[0], countryCode: r[2], lat: r[3], lng: r[4], timeZone: r[5] });

export function searchCities(rows: CityRow[], query: string, limit = 8): City[] {
  const q = normalize(query);
  if (q.length < 2) return [];
  const prefix: City[] = [];
  const contains: City[] = [];
  for (const r of rows) {
    const n = normalize(r[1] || r[0]);
    if (n.startsWith(q)) {
      prefix.push(toCity(r));
      if (prefix.length >= limit) break;
    } else if (contains.length < limit && n.includes(q)) {
      contains.push(toCity(r));
    }
  }
  return [...prefix, ...contains].slice(0, limit);
}

let cache: Promise<CityRow[]> | null = null;

/** Lazy-loads the bundled city list once; a failed load can be retried. */
export function loadCities(): Promise<CityRow[]> {
  cache ??= fetch(`${import.meta.env.BASE_URL}cities.json`)
    .then((r) => {
      if (!r.ok) throw new Error(`Could not load city list (${r.status})`);
      return r.json() as Promise<CityRow[]>;
    })
    .catch((e) => {
      cache = null;
      throw e;
    });
  return cache;
}
