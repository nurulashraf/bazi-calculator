import { describe, it, expect } from 'vitest';
import { searchCities, type CityRow } from './geocode';

// Sorted by population, as the build script outputs them
const rows: CityRow[] = [
  ['São Paulo', 'Sao Paulo', 'BR', -23.55, -46.64, 'America/Sao_Paulo'],
  ['Kuala Lumpur', '', 'MY', 3.14, 101.69, 'Asia/Kuala_Lumpur'],
  ['Kuantan', '', 'MY', 3.81, 103.33, 'Asia/Kuala_Lumpur'],
  ['Lumut', '', 'MY', 4.23, 100.63, 'Asia/Kuala_Lumpur'],
];

describe('searchCities', () => {
  it('returns prefix matches in population order', () => {
    expect(searchCities(rows, 'kua').map((c) => c.name)).toEqual(['Kuala Lumpur', 'Kuantan']);
  });

  it('ignores diacritics and case', () => {
    expect(searchCities(rows, 'SÃO')[0]).toEqual({
      name: 'São Paulo', countryCode: 'BR', lat: -23.55, lng: -46.64, timeZone: 'America/Sao_Paulo',
    });
  });

  it('falls back to substring matches after prefix matches', () => {
    expect(searchCities(rows, 'lum').map((c) => c.name)).toEqual(['Lumut', 'Kuala Lumpur']);
  });

  it('needs at least 2 characters and respects the limit', () => {
    expect(searchCities(rows, 'k')).toEqual([]);
    expect(searchCities(rows, 'ku', 1)).toHaveLength(1);
  });
});
