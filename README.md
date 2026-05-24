# Tree View Editor

Tree View Editor is a small local HTML tool for creating Command Prompt `tree`-style text without hand-writing tree symbols.

It runs entirely in the browser from local files. No build step, CDN, external library, or server is required.

## Usage

Open `index.html` in a browser.

Use the left pane to edit the tree structure, then copy the generated text from the right pane.

## Features

- Edit a tree structure with text inputs
- Add sibling, child, and root-level items
- Move items up and down
- Change hierarchy with indent and outdent controls
- Generate output in three formats:
  - Tree symbols
  - Spaces
  - Tabs
- Import text back into the UI with 2-space indentation
- Apply starter templates
- Keyboard shortcuts for common editing operations
- Works as a standalone local HTML file

## Keyboard Shortcuts

- `Enter`: Add item at the same level
- `Ctrl/Cmd + Enter`: Add child item
- `Tab`: Lower hierarchy
- `Shift + Tab`: Raise hierarchy
- `Ctrl/Cmd + ArrowUp`: Move item up
- `Ctrl/Cmd + ArrowDown`: Move item down
- `Ctrl/Cmd + Backspace`: Delete selected item

## Files

- `index.html`: App markup
- `styles.css`: App styling
- `app.js`: App behavior

## License

MIT License. See `LICENSE`.
