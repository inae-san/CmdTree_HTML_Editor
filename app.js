const editor = document.querySelector("#treeEditor");
const output = document.querySelector("#treeOutput");
const spaceGuide = document.querySelector("#spaceGuide");
const outputTitle = document.querySelector("#outputTitle");
const outputOptions = document.querySelector("#outputOptions");
const copyButton = document.querySelector("#copyTree");
const copyStatus = document.querySelector("#copyStatus");
const addRootButton = document.querySelector("#addRoot");
const addChildButton = document.querySelector("#addChild");
const addSiblingButton = document.querySelector("#addSibling");
const moveUpButton = document.querySelector("#moveUp");
const moveDownButton = document.querySelector("#moveDown");
const outdentButton = document.querySelector("#outdent");
const indentButton = document.querySelector("#indent");
const removeNodeButton = document.querySelector("#removeNode");
const showRootCheckbox = document.querySelector("#showRoot");
const outputFormatSelect = document.querySelector("#outputFormat");
const outputModeButton = document.querySelector("#outputMode");
const parseModeButton = document.querySelector("#parseMode");
const parseActions = document.querySelector("#parseActions");
const applyParseButton = document.querySelector("#applyParse");
const loadFromUiButton = document.querySelector("#loadFromUi");
const textIndentButton = document.querySelector("#textIndent");
const textOutdentButton = document.querySelector("#textOutdent");
const formatParseTextButton = document.querySelector("#formatParseText");
const templateSelect = document.querySelector("#templateSelect");
const applyTemplateButton = document.querySelector("#applyTemplate");

const TEXT_INDENT = "  ";
const TEMPLATES = {
  empty: ["project-name"],
  "web-basic": ["sample-project", "  index.html", "  styles.css", "  app.js", "  README.md"],
  "web-assets": ["sample-project", "  src", "    index.html", "    styles.css", "    app.js", "  assets", "    images", "  README.md"],
  "python-small": ["sample-project", "  src", "    main.py", "  tests", "    test_main.py", "  requirements.txt", "  README.md"],
  docs: ["docs", "  README.md", "  guide", "    getting-started.md", "    usage.md", "  assets"]
};

let nextId = 1;
let selectedId = 1;
let mode = "output";
let pendingFocusId = null;
let tree = [
  {
    id: nextId++,
    name: "sample-project",
    children: [
      {
        id: nextId++,
        name: "src",
        children: [
          { id: nextId++, name: "index.html", children: [] },
          { id: nextId++, name: "app.js", children: [] }
        ]
      },
      { id: nextId++, name: "README.md", children: [] }
    ]
  }
];

function createNode(name = "新しい項目") {
  return { id: nextId++, name, children: [] };
}

function findNode(nodes, id, parent = null) {
  for (const node of nodes) {
    if (node.id === id) {
      return { node, parent, siblings: nodes };
    }
    const found = findNode(node.children, id, node);
    if (found) {
      return found;
    }
  }
  return null;
}

function renderEditor() {
  if (!findNode(tree, selectedId) && tree.length > 0) {
    selectedId = tree[0].id;
  }
  editor.innerHTML = "";
  editor.appendChild(renderList(tree));
  renderOutput();
  updateToolbarState();
  focusPendingNode();
}

function setMode(nextMode) {
  if (mode === nextMode) {
    return;
  }

  mode = nextMode;
  outputModeButton.classList.toggle("active", mode === "output");
  parseModeButton.classList.toggle("active", mode === "parse");
  parseActions.hidden = mode !== "parse";
  copyButton.hidden = mode !== "output";
  outputTitle.textContent = mode === "parse" ? "テキストから取り込み" : "コピー用";
  outputOptions.hidden = mode === "parse";
  output.readOnly = mode === "output";
  output.value = mode === "parse" ? buildParseEditText() : buildOutput();
  copyStatus.textContent = mode === "parse" ? "取り込み用テキストは2スペースで階層を編集します。" : "";
  updateSpaceGuide();
}

function focusPendingNode() {
  if (!pendingFocusId) return;
  const target = editor.querySelector(`.node-row[data-id="${pendingFocusId}"] .node-name`);
  pendingFocusId = null;
  if (!target) return;
  target.focus();
  target.select();
}

function renderList(nodes) {
  const list = document.createElement("ul");
  list.className = "tree-list";

  for (const node of nodes) {
    const item = document.createElement("li");
    const row = document.createElement("div");
    row.className = node.id === selectedId ? "node-row selected" : "node-row";
    row.dataset.id = String(node.id);
    row.addEventListener("click", () => selectNode(node.id));

    const input = document.createElement("input");
    input.className = "node-name";
    input.type = "text";
    input.value = node.name;
    input.setAttribute("aria-label", "項目名");
    input.addEventListener("focus", () => selectNode(node.id));
    input.addEventListener("input", () => {
      node.name = input.value;
      renderOutput();
    });
    input.addEventListener("keydown", (event) => handleNodeKeydown(event, node.id));

    row.append(input);

    item.appendChild(row);
    if (node.children.length > 0) {
      item.appendChild(renderList(node.children));
    }
    list.appendChild(item);
  }

  return list;
}

function handleNodeKeydown(event, id) {
  if (event.isComposing) return;

  const commandKey = event.ctrlKey || event.metaKey;
  if (event.key === "Enter" && commandKey) {
    event.preventDefault();
    addChild(id);
  } else if (event.key === "Enter") {
    event.preventDefault();
    addSibling(id);
  } else if (event.key === "Tab") {
    event.preventDefault();
    event.shiftKey ? outdentNode(id) : indentNode(id);
  } else if (commandKey && event.key === "ArrowUp") {
    event.preventDefault();
    moveNode(id, -1);
  } else if (commandKey && event.key === "ArrowDown") {
    event.preventDefault();
    moveNode(id, 1);
  } else if (commandKey && event.key === "Backspace") {
    event.preventDefault();
    removeNode(id);
  }
}

function selectNode(id) {
  if (selectedId === id) {
    return;
  }
  selectedId = id;
  editor.querySelectorAll(".node-row").forEach((row) => {
    row.classList.toggle("selected", Number(row.dataset.id) === selectedId);
  });
  updateToolbarState();
}

function addChild(id) {
  const found = findNode(tree, id);
  if (!found) return;
  const node = createNode();
  found.node.children.push(node);
  selectedId = node.id;
  pendingFocusId = node.id;
  renderEditor();
}

function addSibling(id) {
  const found = findNode(tree, id);
  if (!found) return;
  const index = found.siblings.findIndex((node) => node.id === id);
  const node = createNode();
  found.siblings.splice(index + 1, 0, node);
  selectedId = node.id;
  pendingFocusId = node.id;
  renderEditor();
}

function removeNode(id) {
  const found = findNode(tree, id);
  if (!found || tree.length === 1 && found.siblings === tree) return;
  const index = found.siblings.findIndex((node) => node.id === id);
  found.siblings.splice(index, 1);
  selectedId = found.siblings[index]?.id || found.siblings[index - 1]?.id || found.parent?.id || tree[0]?.id;
  pendingFocusId = selectedId;
  renderEditor();
}

function moveNode(id, direction) {
  const found = findNode(tree, id);
  if (!found) return;
  const index = found.siblings.findIndex((node) => node.id === id);
  const nextIndex = index + direction;
  if (nextIndex < 0 || nextIndex >= found.siblings.length) return;
  const [node] = found.siblings.splice(index, 1);
  found.siblings.splice(nextIndex, 0, node);
  selectedId = id;
  pendingFocusId = id;
  renderEditor();
}

function outdentNode(id) {
  const found = findNode(tree, id);
  if (!found || !found.parent) return;
  const parentFound = findNode(tree, found.parent.id);
  if (!parentFound) return;

  const index = found.siblings.findIndex((node) => node.id === id);
  const [node] = found.siblings.splice(index, 1);
  const parentIndex = parentFound.siblings.findIndex((sibling) => sibling.id === found.parent.id);
  parentFound.siblings.splice(parentIndex + 1, 0, node);
  selectedId = id;
  pendingFocusId = id;
  renderEditor();
}

function indentNode(id) {
  const found = findNode(tree, id);
  if (!found) return;

  const index = found.siblings.findIndex((node) => node.id === id);
  if (index <= 0) return;

  const previousSibling = found.siblings[index - 1];
  const [node] = found.siblings.splice(index, 1);
  previousSibling.children.push(node);
  selectedId = id;
  pendingFocusId = id;
  renderEditor();
}

function updateToolbarState() {
  const found = findNode(tree, selectedId);
  const hasSelection = Boolean(found);
  const index = found ? found.siblings.findIndex((node) => node.id === selectedId) : -1;
  const isOnlyRoot = found && found.siblings === tree && tree.length === 1;

  addChildButton.disabled = !hasSelection;
  addSiblingButton.disabled = !hasSelection;
  moveUpButton.disabled = !hasSelection || index <= 0;
  moveDownButton.disabled = !hasSelection || index < 0 || index >= found.siblings.length - 1;
  outdentButton.disabled = !hasSelection || !found.parent;
  indentButton.disabled = !hasSelection || index <= 0;
  removeNodeButton.disabled = !hasSelection || isOnlyRoot;
}

function renderOutput() {
  if (mode === "output") {
    output.value = buildOutput();
  }
  updateSpaceGuide();
}

function buildOutput() {
  const format = outputFormatSelect.value;
  if (format === "symbol") {
    return buildSymbolOutput();
  }
  return buildIndentedOutput(format === "tab" ? "\t" : "  ");
}

function buildSymbolOutput() {
  const lines = [];
  const roots = showRootCheckbox.checked ? tree : tree.flatMap((node) => node.children);

  roots.forEach((node, index) => {
    if (showRootCheckbox.checked) {
      lines.push(cleanName(node.name));
      appendTreeLines(node.children, "", lines);
      if (index < roots.length - 1) {
        lines.push("");
      }
    } else {
      appendTreeLine(node, "", index === roots.length - 1, lines);
    }
  });

  return lines.join("\n");
}

function buildIndentedOutput(indentText) {
  const lines = [];
  const roots = showRootCheckbox.checked ? tree : tree.flatMap((node) => node.children);

  roots.forEach((node) => {
    appendIndentedLine(node, 0, indentText, lines);
  });

  return lines.join("\n");
}

function buildParseEditText() {
  return buildIndentedOutput(TEXT_INDENT);
}

function appendTreeLines(nodes, prefix, lines) {
  nodes.forEach((node, index) => {
    appendTreeLine(node, prefix, index === nodes.length - 1, lines);
  });
}

function appendTreeLine(node, prefix, isLast, lines) {
  const branch = isLast ? "└── " : "├── ";
  const nextPrefix = prefix + (isLast ? "    " : "│   ");
  lines.push(prefix + branch + cleanName(node.name));
  appendTreeLines(node.children, nextPrefix, lines);
}

function appendIndentedLine(node, depth, indentText, lines) {
  lines.push(indentText.repeat(depth) + cleanName(node.name));
  node.children.forEach((child) => appendIndentedLine(child, depth + 1, indentText, lines));
}

function parseTextToTree(text) {
  const rawLines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const parsedLines = rawLines
    .filter((line) => line.trim().length > 0)
    .map((line) => parseLine(line));

  if (parsedLines.length === 0) {
    return [];
  }

  const spaceUnit = getSpaceUnit(parsedLines);
  const hasPlainRoot = parsedLines[0].type === "plain";
  const roots = [];
  const stack = [];

  parsedLines.forEach((entry) => {
    const depth = normalizeDepth(entry, spaceUnit, stack.length, hasPlainRoot);
    const node = createNode(entry.name);

    if (depth === 0 || !stack[depth - 1]) {
      roots.push(node);
    } else {
      stack[depth - 1].children.push(node);
    }

    stack[depth] = node;
    stack.length = depth + 1;
  });

  return roots;
}

function parseLine(line) {
  const symbolMatch = line.match(/^([│\s]*)(?:├── |└── |├─ |└─ )(.*)$/);
  if (symbolMatch) {
    return {
      type: "symbol",
      depth: Math.floor(symbolMatch[1].length / 4),
      name: cleanParsedName(symbolMatch[2])
    };
  }

  const tabMatch = line.match(/^(\t+)(.*)$/);
  if (tabMatch) {
    return {
      type: "tab",
      depth: tabMatch[1].length,
      name: cleanParsedName(tabMatch[2])
    };
  }

  const spaceMatch = line.match(/^( +)(.*)$/);
  if (spaceMatch) {
    return {
      type: "space",
      spaces: spaceMatch[1].length,
      name: cleanParsedName(spaceMatch[2])
    };
  }

  return {
    type: "plain",
    depth: 0,
    name: cleanParsedName(line)
  };
}

function normalizeDepth(entry, spaceUnit, stackLength, hasPlainRoot) {
  let depth = entry.depth || 0;
  if (entry.type === "space") {
    depth = Math.floor(entry.spaces / spaceUnit);
  } else if (entry.type === "symbol" && hasPlainRoot) {
    depth += 1;
  }
  return Math.min(depth, stackLength);
}

function getSpaceUnit(entries) {
  const counts = entries
    .filter((entry) => entry.type === "space" && entry.spaces > 0)
    .map((entry) => entry.spaces);

  if (counts.length === 0) {
    return 2;
  }

  return counts.reduce((unit, count) => gcd(unit, count));
}

function gcd(a, b) {
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a || 2;
}

function cleanParsedName(name) {
  return name.trim() || "(名前なし)";
}

function cleanName(name) {
  return name.trim() || "(名前なし)";
}

function changeTextIndent(direction) {
  if (mode !== "parse") {
    return;
  }

  const start = output.selectionStart;
  const end = output.selectionEnd;
  const lineStart = output.value.lastIndexOf("\n", start - 1) + 1;
  const lineEndSearch = output.value.indexOf("\n", end);
  const lineEnd = lineEndSearch === -1 ? output.value.length : lineEndSearch;
  const before = output.value.slice(0, lineStart);
  const selected = output.value.slice(lineStart, lineEnd);
  const after = output.value.slice(lineEnd);
  const lines = selected.split("\n");
  let changedBeforeSelection = 0;
  let changedTotal = 0;

  const nextLines = lines.map((line, index) => {
    const delta = index === 0 ? 0 : changedTotal;
    const result = direction > 0 ? indentTextLine(line) : outdentTextLine(line);
    changedTotal += result.length - line.length;
    if (lineStart + delta < start) {
      changedBeforeSelection += result.length - line.length;
    }
    return result;
  });

  output.value = before + nextLines.join("\n") + after;
  output.focus();
  output.setSelectionRange(
    Math.max(lineStart, start + changedBeforeSelection),
    Math.max(lineStart, end + changedTotal)
  );
  updateSpaceGuide();
}

function indentTextLine(line) {
  return TEXT_INDENT + line;
}

function outdentTextLine(line) {
  const symbolLine = parseLine(line);
  if (symbolLine.type === "symbol") {
    return TEXT_INDENT.repeat(Math.max(0, symbolLine.depth - 1)) + symbolLine.name;
  }
  if (line.startsWith("\t")) {
    return line.slice(1);
  }
  if (line.startsWith(TEXT_INDENT)) {
    return line.slice(TEXT_INDENT.length);
  }
  if (line.startsWith(" ")) {
    return line.slice(1);
  }
  return line;
}

function normalizeParseText() {
  const parsedTree = parseTextToTree(output.value);
  if (parsedTree.length === 0) {
    copyStatus.textContent = "整形できる行がありません。";
    return;
  }

  output.value = buildIndentedTextFromTree(parsedTree, TEXT_INDENT);
  copyStatus.textContent = "2スペースの編集用テキストに整形しました。";
  updateSpaceGuide();
}

function buildIndentedTextFromTree(nodes, indentText) {
  const lines = [];
  nodes.forEach((node) => appendIndentedLine(node, 0, indentText, lines));
  return lines.join("\n");
}

function applyTemplate() {
  const ok = window.confirm("現在の内容をテンプレートで置き換えます。よろしいですか？");
  if (!ok) {
    return;
  }

  tree = parseTextToTree(TEMPLATES[templateSelect.value].join("\n"));
  selectedId = tree[0]?.id;
  pendingFocusId = selectedId;
  renderEditor();
  copyStatus.textContent = "テンプレートを適用しました。";
}

function updateSpaceGuide() {
  if (mode !== "parse") {
    spaceGuide.innerHTML = "";
    return;
  }

  const lines = output.value.split("\n");
  spaceGuide.innerHTML = lines.map((line) => {
    const spaceCount = (line.match(/^ */) || [""])[0].length;
    const markers = Array.from({ length: spaceCount }, (_, index) => {
      const isLevelBoundary = index % TEXT_INDENT.length === TEXT_INDENT.length - 1;
      return `<span class="${isLevelBoundary ? "space-dot level" : "space-dot"}">·</span>`;
    }).join("");
    return `<div class="space-guide-line">${markers || "&nbsp;"}</div>`;
  }).join("");
}

async function copyOutput() {
  output.select();
  output.setSelectionRange(0, output.value.length);

  try {
    await navigator.clipboard.writeText(output.value);
    copyStatus.textContent = "コピーしました。";
  } catch {
    document.execCommand("copy");
    copyStatus.textContent = "選択範囲をコピーしました。";
  }
}

addRootButton.addEventListener("click", () => {
  const node = createNode("新しいルート");
  tree.push(node);
  selectedId = node.id;
  pendingFocusId = node.id;
  renderEditor();
});

addChildButton.addEventListener("click", () => addChild(selectedId));
addSiblingButton.addEventListener("click", () => addSibling(selectedId));
moveUpButton.addEventListener("click", () => moveNode(selectedId, -1));
moveDownButton.addEventListener("click", () => moveNode(selectedId, 1));
outdentButton.addEventListener("click", () => outdentNode(selectedId));
indentButton.addEventListener("click", () => indentNode(selectedId));
removeNodeButton.addEventListener("click", () => removeNode(selectedId));
showRootCheckbox.addEventListener("change", renderOutput);
copyButton.addEventListener("click", copyOutput);
outputFormatSelect.addEventListener("change", renderOutput);
outputModeButton.addEventListener("click", () => setMode("output"));
parseModeButton.addEventListener("click", () => setMode("parse"));
textIndentButton.addEventListener("click", () => changeTextIndent(1));
textOutdentButton.addEventListener("click", () => changeTextIndent(-1));
textIndentButton.addEventListener("pointerdown", (event) => event.preventDefault());
textOutdentButton.addEventListener("pointerdown", (event) => event.preventDefault());
formatParseTextButton.addEventListener("click", normalizeParseText);
applyTemplateButton.addEventListener("click", applyTemplate);
output.addEventListener("keydown", (event) => {
  if (mode !== "parse" || event.key !== "Tab") {
    return;
  }

  event.preventDefault();
  changeTextIndent(event.shiftKey ? -1 : 1);
});
loadFromUiButton.addEventListener("click", () => {
  output.value = buildParseEditText();
  copyStatus.textContent = "現在のUIを取り込み用テキストに変換しました。";
  updateSpaceGuide();
});
applyParseButton.addEventListener("click", () => {
  const parsedTree = parseTextToTree(output.value);
  if (parsedTree.length === 0) {
    copyStatus.textContent = "反映できる行がありません。";
    return;
  }

  tree = parsedTree;
  selectedId = tree[0].id;
  renderEditor();
  setMode("output");
  copyStatus.textContent = "テキストの内容をUIに反映しました。";
});

output.addEventListener("input", updateSpaceGuide);
output.addEventListener("scroll", () => {
  spaceGuide.scrollTop = output.scrollTop;
  spaceGuide.scrollLeft = output.scrollLeft;
});

renderEditor();
