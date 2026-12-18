// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { buildVaultTree, renderVaultTree } from '../src/vaultTree.js';

const f = (rel, extra = {}) => ({ name: rel.split('/').pop().replace(/\.md$/, ''), path: `/v/${rel}`, rel_path: rel, ...extra });
const files = [
  f('03 Story/Sessions/Recap - Player/2026/b.md'),
  f('03 Story/Sessions/Recap - Player/2026/a.md'),
  f('04 Characters/NPCs/Vance.md', { blank: true }),
  f('Home.md'),
];

describe('buildVaultTree', () => {
  it('nests files under their folders and counts everything below', () => {
    const t = buildVaultTree(files);
    expect(t.children.map(c => c.name)).toEqual(['03 Story', '04 Characters']);
    expect(t.files.map(x => x.name)).toEqual(['Home']);
    expect(t.children[0].count).toBe(2);
    expect(t.children[0].children[0].children[0].children[0].files.map(x => x.name)).toEqual(['a', 'b']);
  });
});

describe('renderVaultTree', () => {
  const render = (opts) => { const d = document.createElement('div'); d.innerHTML = renderVaultTree(files, opts); return d; };

  it('renders collapsed folders with counts and every file as a clickable item', () => {
    const d = render({ open: false });
    const top = [...d.querySelectorAll(':scope > details > summary')].map(s => s.textContent.trim());
    expect(top).toEqual(['03 Story2', '04 Characters1']);
    expect(d.querySelectorAll('details[open]')).toHaveLength(0);
    expect(d.querySelectorAll('.vault-file-item')).toHaveLength(4);
    expect(d.querySelector('[data-path="/v/04 Characters/NPCs/Vance.md"] .vault-badge-blank')).not.toBeNull();
  });

  it('puts each folder name in its own span so it can be left-aligned next to the arrow', () => {
    const d = render({ open: false });
    expect([...d.querySelectorAll(':scope > details > summary > .vault-folder-name')].map(e => e.textContent)).toEqual(['03 Story', '04 Characters']);
  });

  it('opens every folder when asked (search / filter active)', () => {
    const d = render({ open: true });
    expect(d.querySelectorAll('details:not([open])')).toHaveLength(0);
  });

  it('escapes names', () => {
    const d = document.createElement('div');
    d.innerHTML = renderVaultTree([f('<b>x</b>/<i>y</i>.md')], { open: true });
    expect(d.querySelector('b, i')).toBeNull();
  });
});
