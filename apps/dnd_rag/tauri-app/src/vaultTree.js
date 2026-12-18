const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const byName = (a, b) => a.name.localeCompare(b.name);

/** Files nested under their folders; `count` is every file at or below a folder. */
export function buildVaultTree(files) {
  const root = { name: '', path: '', files: [], children: [], count: 0 };
  for (const file of files) {
    const dirs = file.rel_path.split('/').slice(0, -1);
    let node = root;
    node.count++;
    for (const dir of dirs) {
      let next = node.children.find(c => c.name === dir);
      if (!next) {
        next = { name: dir, path: node.path ? `${node.path}/${dir}` : dir, files: [], children: [], count: 0 };
        node.children.push(next);
      }
      node = next;
      node.count++;
    }
    node.files.push(file);
  }
  const sort = n => { n.children.sort(byName); n.files.sort(byName); n.children.forEach(sort); };
  sort(root);
  return root;
}

function fileHtml(f) {
  const badge = f.blank
    ? '<span class="vault-badge vault-badge-blank">blank</span>'
    : f.stub ? '<span class="vault-badge vault-badge-stub">stub</span>' : '';
  return `<div class="vault-file-item" data-path="${escapeHtml(f.path)}"><div class="vault-file-name">${escapeHtml(f.name)}${badge}</div></div>`;
}

function nodeHtml(n, open) {
  return n.children.map(c =>
    `<details class="vault-folder"${open ? ' open' : ''}><summary><span class="vault-folder-name">${escapeHtml(c.name)}</span><span class="vault-folder-count">${c.count}</span></summary><div class="vault-folder-body">${nodeHtml(c, open)}</div></details>`
  ).join('') + n.files.map(fileHtml).join('');
}

/** The vault as collapsible folders. `open` expands them all (used while searching or filtering). */
export function renderVaultTree(files, { open = false } = {}) {
  return nodeHtml(buildVaultTree(files), open);
}
