// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { renderVaultMarkdown } from '../src/obsidian.js';

const render = md => { const d = document.createElement('div'); d.innerHTML = renderVaultMarkdown(md); return d; };

describe('renderVaultMarkdown', () => {
  it('drops the frontmatter instead of showing it as a rule and heading', () => {
    const d = render('---\ntags: [recap]\ndate: 2026-01-02\n---\n\n# Session 12\n\nText');
    expect(d.textContent).not.toContain('tags:');
    expect(d.querySelector('hr')).toBeNull();
    expect(d.querySelector('h1').textContent).toBe('Session 12');
  });

  it('handles Windows line endings in the frontmatter', () => {
    expect(render('---\r\ntags: x\r\n---\r\n\r\nBody').textContent).not.toContain('tags');
  });

  it('shows a wikilink as its name, or its alias', () => {
    const d = render('Met [[Lord Vance]] and [[Harbor District|the docks]], see [[Gate#History]].');
    expect(d.textContent.trim()).toBe('Met Lord Vance and the docks, see Gate › History.');
    expect(d.textContent).not.toContain('[[');
    expect(d.querySelectorAll('.wikilink')).toHaveLength(3);
  });

  it('removes embeds and %% comments %%', () => {
    const d = render('A ![[map.png]]B %%secret%% C\n\n%%\nmulti\nline\n%%\nEnd');
    expect(d.textContent).not.toMatch(/map\.png|secret|multi|%%/);
    expect(d.textContent).toContain('End');
  });

  it('turns #tags into chips but leaves headings, URLs and code alone', () => {
    const d = render('# Title\n\nGot #npc and #date/2026-01-02. See http://x.io/a#frag and `#code`.\n\n```\n[[in code]] #nope\n```');
    expect([...d.querySelectorAll('.md-tag')].map(e => e.textContent)).toEqual(['#npc', '#date/2026-01-02']);
    expect(d.querySelector('h1').textContent).toBe('Title');
    expect(d.textContent).toContain('http://x.io/a#frag');
    expect(d.textContent).toContain('[[in code]] #nope');
  });
});
