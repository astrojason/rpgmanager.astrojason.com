// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';

const VAULT = "/Users/jasonsylvester/Documents/Obsidian/Azorian's Bounty";
const invoke = vi.fn();
vi.mock('@tauri-apps/api/core', () => ({ invoke: (...a) => invoke(...a) }));

const turso = vi.fn();
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const routes = {
  '/status': () => json({ loaded: true, doc_count: 3, last_ingest: null }),
  '/tokens': () => json({ detail: 'tracker down' }, 502),
  '/changelog': () => json({ version: '9.9.9', entries: [] }),
  '/suggest': () => json({ questions: ['Who is Bob?'] }),
};
const threadRequests = [];

const toastText = () => [...document.querySelectorAll('.toast')].map(t => t.textContent).join('\n');
const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));

beforeAll(async () => {
  vi.stubEnv('VITE_TURSO_TOKEN', 'test-token');
  vi.stubGlobal('fetch', async (url, options) => {
    if (url.endsWith('/threads/parse')) {
      threadRequests.push(JSON.parse(options.body));
      return json({ threads: [], markdown: null });
    }
    if (url.includes('turso')) return turso(JSON.parse(options.body).requests[0].stmt);
    return routes[new URL(url).pathname]();
  });
  const dir = (path, ...names) => names.map(n => ({ name: n, path: `${path}/${n}`, is_dir: !n.endsWith('.md') }));
  invoke.mockImplementation(async (command, { path }) => {
    if (command === 'read_dir' && path === `${VAULT}/03 Story`) return dir(path, 'Plot Threads.md');
    if (command === 'read_dir' && path === VAULT) return dir(VAULT, 'Locked.md', 'Fine.md');
    if (command === 'read_text_file' && path.endsWith('Locked.md')) throw 'Resource deadlock avoided (os error 11)';
    if (command === 'read_text_file') return 'text';
    throw 'No such file or directory (os error 2)';
  });
  document.body.innerHTML = '<div id="app"></div>';
  await import('../src/main.js');
});

describe('desktop app', () => {
  it('shows the server version, and says why token usage is unknown', async () => {
    await vi.waitFor(() => expect(document.getElementById('version-badge').textContent).toBe('v9.9.9'));
    await vi.waitFor(() => expect(toastText()).toContain('tracker down'));
  });

  it('names the notes a vault scan could not read, and still lists the rest', async () => {
    click(document.querySelector('[data-tab="vault"]'));
    await vi.waitFor(() => expect(toastText()).toContain('Locked.md: Resource deadlock avoided'));
    expect(document.getElementById('vault-file-list').textContent).toContain('Fine');
  });

  it("keeps threads in its own note, never the vault's Plot Threads.md quest index", async () => {
    click(document.querySelector('[data-tab="threads"]'));
    await vi.waitFor(() => expect(threadRequests).toHaveLength(1));
    expect(threadRequests[0].content).toBe('');
    expect(invoke).not.toHaveBeenCalledWith('read_text_file', { path: `${VAULT}/03 Story/Plot Threads.md` });
  });

  it('asks before deleting a record, and shows why a delete failed', async () => {
    turso.mockImplementation(stmt => stmt.sql.startsWith('SELECT')
      ? json({ results: [{ type: 'ok', response: { result: {
          cols: [{ name: 'id' }, { name: 'name' }],
          rows: [[{ type: 'integer', value: '1' }, { type: 'text', value: 'Bob' }]],
        } } }] })
      : json({ results: [{ type: 'error', error: { message: 'database is read-only' } }] }));
    click(document.querySelector('[data-tab="links"]'));
    await vi.waitFor(() => expect(document.querySelector('.links-edit-db-btn')).not.toBeNull());
    click(document.querySelector('.links-edit-db-btn'));
    click(document.getElementById('links-entity-delete'));

    expect(document.querySelector('.confirm-overlay').textContent).toContain('Delete "Bob"');
    expect(turso).toHaveBeenCalledTimes(1);
    click([...document.querySelectorAll('.confirm-overlay button')].at(-1));
    await vi.waitFor(() => expect(toastText()).toContain('database is read-only'));
    expect(document.querySelector('.confirm-overlay')).not.toBeNull();
  });
});
