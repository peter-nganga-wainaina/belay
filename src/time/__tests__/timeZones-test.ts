import { isValidTimeZone, searchTimeZones, timeZoneLabel } from '../timeZones';

const ZONES = ['America/New_York', 'Asia/Tokyo', 'Europe/London', 'Pacific/Auckland', 'UTC'];

describe('searchTimeZones', () => {
  test('finds zones by city, ignoring case', () => {
    expect(searchTimeZones('tokyo', ZONES)).toEqual(['Asia/Tokyo']);
  });

  test('matches a space where the zone has an underscore', () => {
    expect(searchTimeZones('new york', ZONES)).toEqual(['America/New_York']);
  });

  test('finds zones by region', () => {
    expect(searchTimeZones('pacific', ZONES)).toEqual(['Pacific/Auckland']);
  });

  test('offers an exact zone name even when the list does not have it', () => {
    expect(searchTimeZones('Europe/Lisbon', [])).toEqual(['Europe/Lisbon']);
  });

  test('finds nothing for a blank search', () => {
    expect(searchTimeZones('  ', ZONES)).toEqual([]);
  });

  test('stops at the limit', () => {
    expect(searchTimeZones('a', ZONES, 2)).toHaveLength(2);
  });
});

describe('timeZoneLabel', () => {
  test('reads like a place name', () => {
    expect(timeZoneLabel('America/New_York')).toBe('New York (America)');
    expect(timeZoneLabel('UTC')).toBe('UTC');
  });
});

describe('isValidTimeZone', () => {
  test('knows real zones and refuses made-up ones', () => {
    expect(isValidTimeZone('Asia/Tokyo')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus_Mons')).toBe(false);
  });
});
