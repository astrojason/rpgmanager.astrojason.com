import { describe, expect, it } from 'vitest';
import { mergeNpcs } from '@/app/admin/data/npcs/mergeNpcs';
import type { NPC } from '@/types/interfaces';

const npc = (extra: Partial<NPC>) => ({ id: '1', name: 'A', race: '', factions: [], ...extra }) as NPC;

describe('mergeNpcs', () => {
  const keep = npc({ id: '1', name: 'Keep', factions: ['f1'] });
  const other = npc({ id: '2', name: 'Other', race: 'Elf', factions: ['f1', 'f2'], notes: [{ id: 'n' }] as NPC['notes'] });

  it('keeps the kept id and values, filling its blanks from the other', () => {
    const merged = mergeNpcs(keep, other, { choices: {}, includeFactions: true, includeNotes: true });
    expect(merged).toMatchObject({ id: '1', name: 'Keep', race: 'Elf', factions: ['f1', 'f2'] });
    expect(merged.notes).toHaveLength(1);
  });

  it('honours explicit choices and can leave factions and notes behind', () => {
    const merged = mergeNpcs(keep, other, { choices: { name: 'right', race: 'left' }, includeFactions: false, includeNotes: false });
    expect(merged).toMatchObject({ name: 'Other', race: '', factions: ['f1'] });
    expect(merged.notes).toBeUndefined();
  });
});
