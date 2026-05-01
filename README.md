# Storage Designer

A plain JavaScript single-page app for designing hierarchical storage layouts — rooms, furniture, shelves, boxes, and the objects inside them.

## Features

- **Hierarchical containers** — nest containers inside containers to any depth
- **Grid-based layout** — 40px grid with snap-to-grid move and resize
- **Drag to move** — drag a container by its header, or drag objects within their parent
- **Drag to resize** — drag the bottom-right handle to resize containers
- **Emoji objects** — pick an emoji from a categorised picker to represent stored items
- **Right-click context menu** — add sub-containers, add objects, rename, or delete
- **Persistent state** — layout is saved to `localStorage` and restored on reload

## Usage

Open `index.html` directly in a browser — no build step, no server required.

| Action | How |
|---|---|
| Add sub-container | Right-click a container → Add Sub-container |
| Add object | Right-click a container → Add Object |
| Rename | Right-click any node → Rename |
| Delete | Right-click any node → Delete |
| Move container | Drag its header |
| Resize container | Drag the ▟ handle (bottom-right) |
| Move object | Drag the emoji |
| Reset everything | Toolbar → Reset |

## Live demo

Deployed via GitHub Pages: https://giorgenes.github.io/object-plan
