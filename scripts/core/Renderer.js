function renderLayout(layout, container) {
    container.innerHTML = "";
    if (!layout?.root) return;
    container.appendChild(renderNode(layout.root, layout));
}

function renderNode(node, layout) {
    if (!node) return document.createDocumentFragment();

    const el = document.createElement("div");
    el.className = "pane";
    el.dataset.id = node.id;
    el.style.setProperty("--weight", node.weight ?? 1);

    if (node.isSplit()) {
        el.classList.add(
            "pane--split",
            node.direction === "row" ? "pane--row" : "pane--column"
        );

        node.children.forEach((child, i) => {
            el.appendChild(renderNode(child, layout));

            if (i < node.children.length - 1) {
                const splitter = document.createElement("div");
                splitter.className = "splitter";
                splitter.dataset.index = i;
                splitter.dataset.parentId = node.id;
                el.appendChild(splitter);
            }
        });
    }

    if (node.isStack()) {
        el.classList.add("pane--stack");
        el.appendChild(renderStack(node.stack, layout));
    }

    return el;
}

function renderStack(stack, layout) {
    const root = document.createElement("div");
    root.className = "stack";

    const tabsEl = document.createElement("div");
    tabsEl.className = "tabs";

    const contentEl = document.createElement("div");
    contentEl.className = "content";

    const activeTab = stack.tabs.find(t => t.id === stack.activeTabId);

    for (const tab of stack.tabs) {
        const tabEl = document.createElement("div");
        tabEl.className = "tab";
        tabEl.dataset.tabId = tab.id;
        tabEl.textContent = tab.title;

        if (tab.id === stack.activeTabId) tabEl.classList.add("is-active");
        if (tab.isDirty) tabEl.classList.add("is-dirty");

        tabsEl.appendChild(tabEl);
    }

    if (activeTab) {
        layout.contentRegistry.render(activeTab.contentKey, contentEl);
    }

    root.appendChild(tabsEl);
    root.appendChild(contentEl);

    return root;
}

export { renderLayout };