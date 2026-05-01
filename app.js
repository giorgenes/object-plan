'use strict';

// ── Emoji catalogue ──────────────────────────────────────────────────────────
const EMOJI_CATEGORIES = [
  { category: 'Household', emojis: ['🛋️','🛏️','🪑','🚪','🪟','🖼️','🪞','🧹','🪣','🧺','🪠','🧻','🛁','🚿','🪴'] },
  { category: 'Electronics', emojis: ['📺','💻','📱','🖥️','⌨️','🖨️','🎮','📷','📹','🎙️','🔌','🔋','💡','📡','🕹️'] },
  { category: 'Kitchen', emojis: ['🍳','🥘','🍲','🥄','🍴','🔪','🧃','☕','🫖','🍵','🥂','🍾','🧂','🫙','🧊'] },
  { category: 'Clothing', emojis: ['👕','👗','👔','👖','🧥','🧣','🧤','🧢','👒','👟','👠','👜','🎒','👓','🕶️'] },
  { category: 'Tools', emojis: ['🔧','🔨','🪛','🪚','⚙️','🔩','🪤','🧲','🔑','🗝️','🔒','🪝','📏','📐','🧰'] },
  { category: 'Office & Books', emojis: ['📦','📚','📖','📓','🗂️','📁','🗃️','📌','✂️','🖊️','📎','🖇️','📋','🗒️','📊'] },
  { category: 'Sports & Leisure', emojis: ['⚽','🏀','🎾','🏈','🎱','🏓','🎸','🎺','🎻','🎨','🧩','🎲','♟️','🎯','🎳'] },
  { category: 'Misc', emojis: ['💊','🪬','💎','🪙','💰','🔮','🧸','🪆','🎁','🕯️','🪔','🗺️','🧭','⌛','🔭'] },
];

// ── State ────────────────────────────────────────────────────────────────────
const STORAGE_KEY = 'storageDesigner';

function emptyRoot() {
  return { id: 'root', type: 'container', name: 'My Storage', children: [] };
}

let state = { root: emptyRoot() };

function generateId(prefix) {
  return prefix + '-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
}

function findNodeById(root, id, parent = null, indexInParent = -1) {
  if (root.id === id) return { node: root, parent, indexInParent };
  if (root.type === 'container') {
    for (let i = 0; i < root.children.length; i++) {
      const result = findNodeById(root.children[i], id, root, i);
      if (result) return result;
    }
  }
  return null;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.root) {
        state = parsed;
        return;
      }
    }
  } catch (_) {}
  state = { root: emptyRoot() };
}

// ── Mutations ─────────────────────────────────────────────────────────────────
function renameNode(id, newName) {
  const found = findNodeById(state.root, id);
  if (!found) return;
  found.node.name = newName.trim() || found.node.name;
  saveState();
  render();
}

function addContainer(parentId, name) {
  const found = findNodeById(state.root, parentId);
  if (!found || found.node.type !== 'container') return;
  found.node.children.push({ id: generateId('c'), type: 'container', name: name.trim() || 'Container', children: [] });
  saveState();
  render();
}

function addObject(parentId, emoji, name) {
  const found = findNodeById(state.root, parentId);
  if (!found || found.node.type !== 'container') return;
  found.node.children.push({ id: generateId('o'), type: 'object', emoji, name: name.trim() || 'Object' });
  saveState();
  render();
}

function deleteNode(id) {
  const found = findNodeById(state.root, id);
  if (!found || !found.parent) return;
  found.parent.children.splice(found.indexInParent, 1);
  saveState();
  render();
}

function moveNode(nodeId, targetContainerId) {
  const found = findNodeById(state.root, nodeId);
  if (!found || !found.parent) return;
  const targetFound = findNodeById(state.root, targetContainerId);
  if (!targetFound || targetFound.node.type !== 'container') return;
  if (isDescendantOrSelf(found.node, targetContainerId)) return;
  if (found.parent.id === targetContainerId) return;
  found.parent.children.splice(found.indexInParent, 1);
  targetFound.node.children.push(found.node);
  saveState();
  render();
}

function isDescendantOrSelf(node, targetId) {
  if (node.id === targetId) return true;
  if (node.type === 'container') {
    return node.children.some(child => isDescendantOrSelf(child, targetId));
  }
  return false;
}

// ── Rendering ─────────────────────────────────────────────────────────────────
function renderObject(node) {
  const div = document.createElement('div');
  div.className = 'object-node';
  div.dataset.id = node.id;
  div.dataset.type = 'object';
  div.title = node.name;
  div.textContent = node.emoji;
  div.draggable = true;
  return div;
}

function renderContainer(node, depth) {
  const div = document.createElement('div');
  div.className = 'container-node';
  div.dataset.id = node.id;
  div.dataset.type = 'container';
  div.dataset.depth = String(Math.min(depth, 5));
  if (node.id !== 'root') div.draggable = true;

  const header = document.createElement('div');
  header.className = 'container-header';

  const nameSpan = document.createElement('span');
  nameSpan.className = 'container-name';
  nameSpan.textContent = node.name;
  header.appendChild(nameSpan);

  const body = document.createElement('div');
  body.className = 'container-body';

  for (const child of node.children) {
    if (child.type === 'container') {
      body.appendChild(renderContainer(child, depth + 1));
    } else {
      body.appendChild(renderObject(child));
    }
  }

  div.appendChild(header);
  div.appendChild(body);
  return div;
}

function render() {
  const canvas = document.getElementById('root-canvas');
  canvas.innerHTML = '';
  canvas.appendChild(renderContainer(state.root, 0));
}

// ── Inline Rename ─────────────────────────────────────────────────────────────
function startInlineRename(nodeId) {
  const found = findNodeById(state.root, nodeId);
  if (!found) return;

  // Find the DOM span for this node's header
  const nodeEl = document.querySelector(`.container-node[data-id="${nodeId}"] > .container-header > .container-name`);
  if (!nodeEl) return;

  const currentName = found.node.name;
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'container-name-input';
  input.value = currentName;

  nodeEl.replaceWith(input);
  input.select();
  input.focus();

  let committed = false;

  function commit() {
    if (committed) return;
    committed = true;
    const newName = input.value.trim() || currentName;
    renameNode(nodeId, newName);
  }

  function cancel() {
    if (committed) return;
    committed = true;
    render();
  }

  input.addEventListener('blur', commit);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { e.preventDefault(); cancel(); }
  });
}

// ── Context Menu ──────────────────────────────────────────────────────────────
const contextMenu = document.getElementById('context-menu');
let ctxTargetId = null;

function showContextMenu(x, y, nodeId, nodeType) {
  ctxTargetId = nodeId;

  const addContainerItem = contextMenu.querySelector('[data-action="add-container"]');
  const addObjectItem = contextMenu.querySelector('[data-action="add-object"]');
  const deleteItem = contextMenu.querySelector('[data-action="delete"]');

  if (nodeType === 'container') {
    addContainerItem.classList.remove('hidden');
    addObjectItem.classList.remove('hidden');
    if (nodeId === 'root') {
      deleteItem.classList.add('disabled');
    } else {
      deleteItem.classList.remove('disabled');
    }
  } else {
    addContainerItem.classList.add('hidden');
    addObjectItem.classList.add('hidden');
    deleteItem.classList.remove('disabled');
  }

  // Keep menu inside viewport
  const menuW = 180, menuH = 150;
  const safeX = Math.min(x, window.innerWidth - menuW);
  const safeY = Math.min(y, window.innerHeight - menuH);

  contextMenu.style.left = safeX + 'px';
  contextMenu.style.top = safeY + 'px';
  contextMenu.classList.remove('hidden');
}

function hideContextMenu() {
  contextMenu.classList.add('hidden');
  ctxTargetId = null;
}

document.getElementById('root-canvas').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const target = e.target.closest('[data-id]');
  if (!target) return;
  showContextMenu(e.clientX, e.clientY, target.dataset.id, target.dataset.type);
});

document.addEventListener('mousedown', (e) => {
  if (!contextMenu.classList.contains('hidden') && !contextMenu.contains(e.target)) {
    hideContextMenu();
  }
});

contextMenu.addEventListener('click', (e) => {
  const item = e.target.closest('.ctx-menu-item');
  if (!item || item.classList.contains('disabled')) return;
  const action = item.dataset.action;
  const id = ctxTargetId;
  hideContextMenu();

  if (action === 'rename') {
    const found = findNodeById(state.root, id);
    if (!found) return;
    if (found.node.type === 'object') {
      const newName = prompt('Rename object:', found.node.name);
      if (newName !== null) renameNode(id, newName);
    } else {
      startInlineRename(id);
    }
  } else if (action === 'add-container') {
    const name = prompt('Container name:');
    if (name !== null) addContainer(id, name);
  } else if (action === 'add-object') {
    showEmojiPicker((emoji) => {
      const name = prompt('Object name:');
      if (name !== null) addObject(id, emoji, name);
    });
  } else if (action === 'delete') {
    const found = findNodeById(state.root, id);
    if (!found) return;
    const label = found.node.type === 'container'
      ? `Delete "${found.node.name}" and all its contents?`
      : `Delete "${found.node.name}"?`;
    if (confirm(label)) deleteNode(id);
  }
});

// ── Emoji Picker ──────────────────────────────────────────────────────────────
const emojiModal = document.getElementById('emoji-modal');
const emojiGrid = document.getElementById('emoji-grid');
const emojiSearch = document.getElementById('emoji-search');
let emojiCallback = null;

function buildEmojiGrid(filter) {
  emojiGrid.innerHTML = '';
  const q = filter.toLowerCase();

  for (const cat of EMOJI_CATEGORIES) {
    const filtered = q
      ? cat.emojis.filter(em => {
          // rudimentary: match against the category name or the emoji code point name heuristic
          return cat.category.toLowerCase().includes(q) || containsQuery(em, q);
        })
      : cat.emojis;
    if (filtered.length === 0) continue;

    const label = document.createElement('div');
    label.className = 'emoji-category-label';
    label.textContent = cat.category;
    emojiGrid.appendChild(label);

    const row = document.createElement('div');
    row.className = 'emoji-row';
    for (const em of filtered) {
      const btn = document.createElement('span');
      btn.className = 'emoji-btn';
      btn.textContent = em;
      btn.title = em;
      btn.addEventListener('click', () => {
        const cb = emojiCallback;
        hideEmojiPicker();
        if (cb) cb(em);
      });
      row.appendChild(btn);
    }
    emojiGrid.appendChild(row);
  }
}

function containsQuery(emoji, q) {
  // very simple: check if any category for this emoji mentions the query
  // We don't have names, so just return true for short queries to show everything
  return q.length <= 1;
}

function showEmojiPicker(callback) {
  emojiCallback = callback;
  emojiSearch.value = '';
  buildEmojiGrid('');
  emojiModal.classList.remove('hidden');
  emojiSearch.focus();
}

function hideEmojiPicker() {
  emojiModal.classList.add('hidden');
  emojiCallback = null;
}

emojiSearch.addEventListener('input', () => {
  buildEmojiGrid(emojiSearch.value);
});

document.getElementById('emoji-close-btn').addEventListener('click', hideEmojiPicker);
document.getElementById('emoji-overlay').addEventListener('click', hideEmojiPicker);

// ── Toolbar ───────────────────────────────────────────────────────────────────
document.getElementById('reset-btn').addEventListener('click', () => {
  if (confirm('Reset everything? This cannot be undone.')) {
    state = { root: emptyRoot() };
    saveState();
    render();
  }
});

// ── Drag and Drop ─────────────────────────────────────────────────────────────
let dragId = null;
let dragOverEl = null;

function clearDragOver() {
  if (dragOverEl) {
    dragOverEl.classList.remove('drag-over');
    dragOverEl = null;
  }
}

const canvas = document.getElementById('root-canvas');

canvas.addEventListener('dragstart', (e) => {
  const node = e.target.closest('[data-id]');
  if (!node || node.dataset.id === 'root') { e.preventDefault(); return; }
  dragId = node.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  // Defer so the browser captures the pre-fade snapshot
  setTimeout(() => node.classList.add('dragging'), 0);
});

canvas.addEventListener('dragend', () => {
  clearDragOver();
  document.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
  dragId = null;
});

canvas.addEventListener('dragover', (e) => {
  if (!dragId) return;
  const target = e.target.closest('.container-node');
  if (!target) return;
  const targetId = target.dataset.id;
  const draggedFound = findNodeById(state.root, dragId);
  if (!draggedFound || isDescendantOrSelf(draggedFound.node, targetId)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  if (dragOverEl !== target) {
    clearDragOver();
    dragOverEl = target;
    target.classList.add('drag-over');
  }
});

canvas.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget || !canvas.contains(e.relatedTarget)) {
    clearDragOver();
  }
});

canvas.addEventListener('drop', (e) => {
  e.preventDefault();
  if (!dragId || !dragOverEl) return;
  const targetId = dragOverEl.dataset.id;
  const id = dragId;
  clearDragOver();
  dragId = null;
  moveNode(id, targetId);
});

// ── Boot ──────────────────────────────────────────────────────────────────────
loadState();
render();
