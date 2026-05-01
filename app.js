'use strict';

const UNIT = 40; // px per grid unit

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

// ── Migration (adds x/y/w/h to nodes saved without them) ─────────────────────
function migrateChildren(children) {
  children.forEach((node, i) => {
    if (node.type === 'container') {
      if (node.x === undefined) node.x = (i % 3) * 8;
      if (node.y === undefined) node.y = Math.floor(i / 3) * 6;
      if (node.w === undefined) node.w = 7;
      if (node.h === undefined) node.h = 5;
      migrateChildren(node.children);
    } else if (node.type === 'object') {
      if (node.x === undefined) node.x = i % 6;
      if (node.y === undefined) node.y = Math.floor(i / 6);
    }
  });
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.root) {
        state = parsed;
        migrateChildren(state.root.children);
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

function findFreeSpot(parent) {
  const siblings = parent.children.filter(c => c.type === 'container');
  if (siblings.length === 0) return { x: 1, y: 1 };
  let maxRight = 0;
  for (const s of siblings) maxRight = Math.max(maxRight, (s.x || 0) + (s.w || 7));
  return { x: maxRight + 1, y: 1 };
}

function addContainer(parentId, name) {
  const found = findNodeById(state.root, parentId);
  if (!found || found.node.type !== 'container') return;
  const { x, y } = findFreeSpot(found.node);
  found.node.children.push({
    id: generateId('c'), type: 'container',
    name: name.trim() || 'Container', children: [],
    x, y, w: 7, h: 5,
  });
  saveState();
  render();
}

function addObject(parentId, emoji, name) {
  const found = findNodeById(state.root, parentId);
  if (!found || found.node.type !== 'container') return;
  const objects = found.node.children.filter(c => c.type === 'object');
  const x = objects.length % 6;
  const y = Math.floor(objects.length / 6);
  found.node.children.push({
    id: generateId('o'), type: 'object',
    emoji, name: name.trim() || 'Object', x, y,
  });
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

// ── Content-based minimum size ────────────────────────────────────────────────
const HEADER_H = 32; // px — must match .container-header height in CSS

function computeMinBodyPx(node) {
  // Returns {w, h} in px — the minimum body dimensions to fully show all children.
  if (!node.children || node.children.length === 0) return { w: 0, h: 0 };

  let maxRight = 0, maxBottom = 0;
  for (const child of node.children) {
    if (child.type === 'container') {
      const childBodyMin = computeMinBodyPx(child);
      const childW = Math.max((child.w || 7) * UNIT, childBodyMin.w);
      const childH = Math.max((child.h || 5) * UNIT, childBodyMin.h + HEADER_H);
      maxRight = Math.max(maxRight, (child.x || 0) * UNIT + childW);
      maxBottom = Math.max(maxBottom, (child.y || 0) * UNIT + childH);
    } else {
      maxRight = Math.max(maxRight, ((child.x || 0) + 1) * UNIT);
      maxBottom = Math.max(maxBottom, ((child.y || 0) + 1) * UNIT);
    }
  }
  return { w: maxRight + UNIT, h: maxBottom + UNIT }; // +1 unit padding
}

// ── Rendering ─────────────────────────────────────────────────────────────────
function renderObject(node) {
  const div = document.createElement('div');
  div.className = 'object-node';
  div.dataset.id = node.id;
  div.dataset.type = 'object';
  div.title = node.name;
  div.textContent = node.emoji;
  div.style.left = (node.x * UNIT) + 'px';
  div.style.top = (node.y * UNIT) + 'px';
  return div;
}

function renderContainer(node, depth) {
  const div = document.createElement('div');
  div.className = 'container-node';
  div.dataset.id = node.id;
  div.dataset.type = 'container';
  div.dataset.depth = String(Math.min(depth, 5));

  if (node.id !== 'root') {
    const minBody = computeMinBodyPx(node);
    div.style.left = (node.x * UNIT) + 'px';
    div.style.top = (node.y * UNIT) + 'px';
    div.style.width = (node.w * UNIT) + 'px';
    div.style.height = (node.h * UNIT) + 'px';
    div.style.minWidth = Math.max(minBody.w, 3 * UNIT) + 'px';
    div.style.minHeight = Math.max(minBody.h + HEADER_H, 2 * UNIT + HEADER_H) + 'px';
  }

  const header = document.createElement('div');
  header.className = 'container-header';

  const nameSpan = document.createElement('span');
  nameSpan.className = 'container-name';
  nameSpan.textContent = node.name;
  header.appendChild(nameSpan);

  const body = document.createElement('div');
  body.className = 'container-body';

  for (const child of node.children) {
    if (child.type === 'container') body.appendChild(renderContainer(child, depth + 1));
    else body.appendChild(renderObject(child));
  }

  div.appendChild(header);
  div.appendChild(body);

  if (node.id !== 'root') {
    const handle = document.createElement('div');
    handle.className = 'resize-handle';
    div.appendChild(handle);
  }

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
    renameNode(nodeId, input.value.trim() || currentName);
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
    deleteItem.classList.toggle('disabled', nodeId === 'root');
  } else {
    addContainerItem.classList.add('hidden');
    addObjectItem.classList.add('hidden');
    deleteItem.classList.remove('disabled');
  }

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
      ? cat.emojis.filter(() => cat.category.toLowerCase().includes(q) || q.length <= 1)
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

emojiSearch.addEventListener('input', () => buildEmojiGrid(emojiSearch.value));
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

// ── Move & Resize ─────────────────────────────────────────────────────────────
let dragOp = null;

function createDragOverlay(cursor) {
  const el = document.createElement('div');
  el.id = 'drag-overlay';
  el.style.cssText = `position:fixed;inset:0;z-index:9999;cursor:${cursor}`;
  document.body.appendChild(el);
}

function removeDragOverlay() {
  const el = document.getElementById('drag-overlay');
  if (el) el.remove();
}

document.addEventListener('mousedown', (e) => {
  // Dismiss context menu on any click outside it
  if (!contextMenu.classList.contains('hidden') && !contextMenu.contains(e.target)) {
    hideContextMenu();
  }

  if (e.button !== 0) return;

  // Resize handle — takes priority over header move
  const handle = e.target.closest('.resize-handle');
  if (handle) {
    e.preventDefault();
    const containerEl = handle.closest('.container-node');
    if (!containerEl || containerEl.dataset.id === 'root') return;
    const found = findNodeById(state.root, containerEl.dataset.id);
    if (!found) return;
    const cs = window.getComputedStyle(containerEl);
    const startWpx = parseFloat(cs.width);
    const startHpx = parseFloat(cs.height);
    dragOp = {
      type: 'resize',
      nodeId: containerEl.dataset.id,
      startMX: e.clientX, startMY: e.clientY,
      startWpx, startHpx,
      currentW: Math.round(startWpx / UNIT),
      currentH: Math.round(startHpx / UNIT),
      el: containerEl,
    };
    containerEl.style.zIndex = '100';
    createDragOverlay('se-resize');
    return;
  }

  // Move container by dragging its header
  const header = e.target.closest('.container-header');
  if (header && !e.target.closest('input')) {
    const containerEl = header.closest('.container-node');
    if (!containerEl || containerEl.dataset.id === 'root') return;
    e.preventDefault();
    const found = findNodeById(state.root, containerEl.dataset.id);
    if (!found) return;
    dragOp = {
      type: 'move',
      nodeId: containerEl.dataset.id,
      startMX: e.clientX, startMY: e.clientY,
      startX: found.node.x, startY: found.node.y,
      currentX: found.node.x, currentY: found.node.y,
      el: containerEl,
    };
    containerEl.style.zIndex = '100';
    createDragOverlay('grabbing');
    return;
  }

  // Move object
  const objectEl = e.target.closest('.object-node');
  if (objectEl) {
    e.preventDefault();
    const found = findNodeById(state.root, objectEl.dataset.id);
    if (!found) return;
    dragOp = {
      type: 'move-object',
      nodeId: objectEl.dataset.id,
      startMX: e.clientX, startMY: e.clientY,
      startX: found.node.x, startY: found.node.y,
      currentX: found.node.x, currentY: found.node.y,
      el: objectEl,
    };
    objectEl.style.zIndex = '100';
    createDragOverlay('grabbing');
  }
});

document.addEventListener('mousemove', (e) => {
  if (!dragOp) return;
  const dx = e.clientX - dragOp.startMX;
  const dy = e.clientY - dragOp.startMY;

  if (dragOp.type === 'resize') {
    const newW = Math.max(3, Math.round((dragOp.startWpx + dx) / UNIT));
    const newH = Math.max(2, Math.round((dragOp.startHpx + dy) / UNIT));
    dragOp.currentW = newW;
    dragOp.currentH = newH;
    dragOp.el.style.width = (newW * UNIT) + 'px';
    dragOp.el.style.height = (newH * UNIT) + 'px';
  } else {
    const newX = Math.max(0, Math.round((dragOp.startX * UNIT + dx) / UNIT));
    const newY = Math.max(0, Math.round((dragOp.startY * UNIT + dy) / UNIT));
    dragOp.currentX = newX;
    dragOp.currentY = newY;
    dragOp.el.style.left = (newX * UNIT) + 'px';
    dragOp.el.style.top = (newY * UNIT) + 'px';
  }
});

document.addEventListener('mouseup', () => {
  if (!dragOp) return;
  removeDragOverlay();
  const found = findNodeById(state.root, dragOp.nodeId);
  if (found) {
    if (dragOp.type === 'resize') {
      found.node.w = dragOp.currentW;
      found.node.h = dragOp.currentH;
    } else {
      found.node.x = dragOp.currentX;
      found.node.y = dragOp.currentY;
    }
    saveState();
    render();
  }
  dragOp = null;
});

// ── Boot ──────────────────────────────────────────────────────────────────────
loadState();
render();
