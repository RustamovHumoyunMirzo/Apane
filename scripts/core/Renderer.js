function renderLayout(layout, container) {
    container.innerHTML = "";

    if (!layout?.root) {
        return;
    }

    const tree = renderNode(layout.root, layout);
    container.appendChild(tree);
}

function renderNode(node, layout) {
    const element = document.createElement("section");
    element.className = "pane";
    element.dataset.id = node.id;
    element.style.setProperty("--pane-size", String(node.size ?? 1));

    if (layout.focusedNodeId === node.id) {
        element.classList.add("is-focused");
    }

    if (node.isSplit()) {
        element.classList.add("pane--split", node.direction === "row" ? "pane--row" : "pane--column");

        node.children.forEach((child, index) => {
            element.appendChild(renderNode(child, layout));

            if (index < node.children.length - 1) {
                const splitter = document.createElement("div");
                splitter.className = "splitter";
                splitter.dataset.parentId = node.id;
                splitter.dataset.index = String(index);
                splitter.setAttribute("role", "separator");
                splitter.setAttribute("aria-orientation", node.direction === "row" ? "vertical" : "horizontal");
                element.appendChild(splitter);
            }
        });

        return element;
    }

    element.classList.add("pane--stack");
    element.dataset.stackId = node.stack.id;
    element.appendChild(renderStack(node, layout));
    return element;
}

function renderStack(node, layout) {
    const stack = node.stack;
    const root = document.createElement("div");
    root.className = "stack";

    const header = document.createElement("div");
    header.className = "stack__header";

    const tabs = document.createElement("div");
    tabs.className = "tabs";
    tabs.dataset.stackId = stack.id;

    stack.tabs.forEach((tab) => {
        const tabButton = document.createElement("button");
        tabButton.className = "tab";
        tabButton.type = "button";
        tabButton.dataset.tabId = tab.id;
        tabButton.dataset.stackId = stack.id;
        tabButton.draggable = false;

        if (tab.id === stack.activeTabId) {
            tabButton.classList.add("is-active");
        }

        if (tab.isDirty) {
            tabButton.classList.add("is-dirty");
        }

        const icon = renderTabAdornment(tab.icon, "tab__icon");
        if (icon) {
            tabButton.appendChild(icon);
        }

        const title = document.createElement("span");
        title.className = "tab__title";
        title.textContent = tab.title;
        tabButton.appendChild(title);

        if (tab.closable) {
            const close = document.createElement("span");
            close.className = "tab__close";
            close.dataset.closeTab = tab.id;
            close.setAttribute("role", "button");
            close.setAttribute("aria-label", `Close ${tab.title}`);
            close.setAttribute("title", "Close");

            const closeContent = renderTabAdornment(tab.closeIcon ?? "x", "tab__close-icon");
            if (closeContent) {
                close.appendChild(closeContent);
            }

            tabButton.appendChild(close);
        }

        tabs.appendChild(tabButton);
    });

    const content = document.createElement("div");
    content.className = "content";
    content.dataset.stackId = stack.id;

    layout.contentRegistry.render(stack.getActiveTab(), content, {
        layout,
        node,
        stack
    });

    header.appendChild(tabs);
    root.appendChild(header);
    root.appendChild(content);
    return root;
}

function renderTabAdornment(value, className) {
    if (value === null || value === undefined || value === false) {
        return null;
    }

    const wrapper = document.createElement("span");
    wrapper.className = className;

    if (value instanceof globalThis.Element) {
        wrapper.appendChild(value.cloneNode(true));
        return wrapper;
    }

    if (typeof value === "string") {
        if (isImageSource(value)) {
            const image = document.createElement("img");
            image.className = `${className}-image`;
            image.src = value;
            image.alt = "";
            image.draggable = false;
            wrapper.appendChild(image);
            return wrapper;
        }

        if (isHtmlMarkup(value)) {
            wrapper.innerHTML = value;
            return wrapper;
        }

        wrapper.textContent = value === "x" ? "\u00D7" : value;
        return wrapper;
    }

    wrapper.textContent = String(value);
    return wrapper;
}

function isHtmlMarkup(value) {
    const trimmed = value.trim();
    return trimmed.startsWith("<") && trimmed.endsWith(">");
}

function isImageSource(value) {
    const trimmed = value.trim();

    return /^(https?:\/\/|data:|blob:|\/|\.\/|\.\.\/)/.test(trimmed)
        || /\.(svg|png|jpg|jpeg|gif|webp|avif|ico)(\?.*)?(#.*)?$/i.test(trimmed);
}

export { renderLayout };
