import { marked } from 'marked';

const escapeHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Obsidian-only syntax that marked doesn't know, turned into plain markdown/HTML before parsing.
function convertProse(text) {
  return text
    .replace(/%%[\s\S]*?%%/g, '')
    .replace(/!\[\[[^\]]*\]\]/g, '')
    .replace(/\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g, (_, target, alias) => {
      const label = alias ?? target.replace('#', ' › ');
      return `<span class="wikilink">${escapeHtml(label)}</span>`;
    })
    .replace(/(^|[\s(])#([A-Za-z][\w/-]*)/g, (_, pre, tag) => `${pre}<span class="md-tag">#${tag}</span>`);
}

/** Markdown from the Obsidian vault as HTML: no frontmatter, comments, embeds or raw [[links]] / #tags. */
export function renderVaultMarkdown(raw) {
  const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/, '').replace(/\r\n/g, '\n');
  // Leave fenced and inline code exactly as written.
  const parts = body.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
  const prepared = parts.map((p, i) => (i % 2 ? p : convertProse(p))).join('');
  return marked.parse(prepared);
}
