import { describe, expect, it } from 'vitest';
import { searchEntities, type SearchSources } from '@/utils/globalSearch';

const sources: SearchSources = {
  npcs: [
    { id: '1', name: 'Captain Mira', race: 'Human', description: 'Harbor master of Stormharbor' },
    { id: '2', name: undefined, display_name: 'The Veiled Stranger', aka: 'Shade', description: 'Hooded figure' },
  ],
  pcs: [{ id: '3', name: 'Brannoch', class: 'Fighter', race: 'Dwarf' }],
  locations: [{ id: '4', name: 'Stormharbor', teaser: 'A port city' }],
  quests: [{ id: '5', name: 'Find the Lost Anchor', status: 'active' }],
  items: [{ id: '6', name: 'Anchor of Storms', category: 'Artifact' }],
  factions: [{ id: '7', name: 'Harbor Guild' }],
  deities: [{ id: '8', name: 'Maris' }],
  lore: [{ id: '9', title: 'The Sundering', content: 'Long ago the storm broke the harbor' }],
  recaps: [{ id: '10', title: 'Arrival at the Port', session_number: 4, date: '2026-01-01' }],
} as unknown as SearchSources;

describe('searchEntities', () => {
  it('returns nothing for a blank or one-letter query', () => {
    expect(searchEntities(sources, '')).toEqual([]);
    expect(searchEntities(sources, ' a ')).toEqual([]);
  });

  it('matches across entity kinds and links to the detail page', () => {
    const hits = searchEntities(sources, 'storm');
    const hrefs = hits.map(h => h.href);
    expect(hrefs).toContain('/campaign/locations/4');
    expect(hrefs).toContain('/campaign/items/6');
  });

  it('ranks title-prefix matches above description-only matches', () => {
    const hits = searchEntities(sources, 'harbor');
    expect(hits[0].title).toBe('Harbor Guild');
    expect(hits.map(h => h.title)).toContain('Captain Mira'); // description match, ranked lower
    expect(hits.findIndex(h => h.title === 'Captain Mira')).toBeGreaterThan(0);
  });

  it('is case-insensitive and finds hidden-name NPCs by their public display name or alias', () => {
    expect(searchEntities(sources, 'VEILED')[0].title).toBe('The Veiled Stranger');
    expect(searchEntities(sources, 'shade')[0].href).toBe('/campaign/npcs/2');
  });

  it('labels lore and recaps and routes them to their list pages / detail pages', () => {
    expect(searchEntities(sources, 'sundering')[0]).toMatchObject({ kind: 'Lore', href: '/campaign/lore' });
    expect(searchEntities(sources, 'arrival')[0]).toMatchObject({ kind: 'Recap', href: '/campaign/recaps/10' });
  });

  it('caps the number of results', () => {
    const many = { ...sources, npcs: Array.from({ length: 100 }, (_, i) => ({ id: String(i), name: `Guard ${i}` })) } as unknown as SearchSources;
    expect(searchEntities(many, 'guard', 10)).toHaveLength(10);
  });
});
