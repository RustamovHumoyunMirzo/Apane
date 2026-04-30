const iconContentCache = new Map();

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

    const controls = document.createElement("div");
    controls.className = "stack__controls";
    controls.dataset.stackId = stack.id;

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

            if (tab.isDirty) {
                const dirtyIndicator = renderTabAdornment(
                    tab.isDirtyIcon ?? createDefaultDirtyIcon(),
                    "tab__dirty-indicator"
                );

                if (dirtyIndicator) {
                    dirtyIndicator.setAttribute("aria-hidden", "true");
                    close.appendChild(dirtyIndicator);
                }
            }

            const closeContent = renderTabAdornment(tab.closeIcon ?? "x", "tab__close-icon");
            if (closeContent) {
                close.appendChild(closeContent);
            }

            tabButton.appendChild(close);
        }

        tabs.appendChild(tabButton);
    });

    layout.getResolvedHeaderControls(stack.id, stack.activeTabId).forEach((control) => {
        const button = document.createElement("button");
        button.className = "stack__control";
        button.type = "button";
        button.dataset.stackControlId = control.id;
        button.dataset.stackId = stack.id;
        button.dataset.controlScope = control.scope;
        if (control.tabId) {
            button.dataset.tabId = control.tabId;
        }
        button.setAttribute("aria-label", control.title);
        button.setAttribute("title", control.title);

        if (control.className) {
            button.classList.add(...String(control.className).split(/\s+/).filter(Boolean));
        }

        const icon = renderTabAdornment(control.icon, "stack__control-icon");
        if (icon) {
            button.appendChild(icon);
        } else {
            button.textContent = control.title;
        }

        controls.appendChild(button);
    });

    const content = document.createElement("div");
    content.className = "content";
    content.dataset.stackId = stack.id;

    layout.contentRegistry.render(stack.getActiveTab(), content, {
        layout,
        node,
        stack
    });

    if (stack.tabs.length > 0) {
        header.appendChild(tabs);
        header.appendChild(controls);
        root.appendChild(header);
    }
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
        normalizeSvgColoring(wrapper);
        return wrapper;
    }

    if (typeof value === "string") {
        if (isImageSource(value)) {
            mountImageLikeAdornment(wrapper, value, className);
            return wrapper;
        }

        if (isHtmlMarkup(value)) {
            wrapper.innerHTML = value;
            normalizeSvgColoring(wrapper);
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

function createDefaultDirtyIcon() {
    const element = document.createElement("span");
    element.textContent = "\u2022";
    return element;
}

function mountImageLikeAdornment(wrapper, source, className) {
    if (looksLikeSvgSource(source)) {
        wrapper.dataset.iconSource = source;
        renderSvgOrFallback(wrapper, source, className);
        return;
    }

    wrapper.appendChild(createImageElement(source, className));
}

function renderSvgOrFallback(wrapper, source, className) {
    resolveSvgContent(source)
        .then((svgMarkup) => {
            if (wrapper.dataset.iconSource !== source) {
                return;
            }

            if (svgMarkup) {
                wrapper.innerHTML = svgMarkup;
                normalizeSvgColoring(wrapper);
                return;
            }

            wrapper.replaceChildren(createImageElement(source, className));
        })
        .catch(() => {
            if (wrapper.dataset.iconSource !== source) {
                return;
            }

            wrapper.replaceChildren(createImageElement(source, className));
        });
}

function createImageElement(source, className) {
    const image = document.createElement("img");
    image.className = `${className}-image`;
    image.src = source;
    image.alt = "";
    image.draggable = false;
    return image;
}

function resolveSvgContent(source) {
    if (iconContentCache.has(source)) {
        return iconContentCache.get(source);
    }

    const pending = loadSvgContent(source)
        .catch(() => null);

    iconContentCache.set(source, pending);
    return pending;
}

async function loadSvgContent(source) {
    if (source.startsWith("data:image/svg+xml")) {
        return extractSvgFromDataUrl(source);
    }

    const response = await fetch(source);
    if (!response.ok) {
        return null;
    }

    const text = await response.text();
    return looksLikeSvgMarkup(text) ? text : null;
}

function extractSvgFromDataUrl(source) {
    const [, payload = ""] = source.split(",", 2);
    const isBase64 = source.includes(";base64,");

    try {
        const decoded = isBase64
            ? atob(payload)
            : decodeURIComponent(payload);
        return looksLikeSvgMarkup(decoded) ? decoded : null;
    } catch {
        return null;
    }
}

function looksLikeSvgSource(source) {
    const trimmed = source.trim();
    return /^data:image\/svg\+xml/i.test(trimmed)
        || /\.svg(\?.*)?(#.*)?$/i.test(trimmed);
}

function looksLikeSvgMarkup(text) {
    return typeof text === "string" && /<svg[\s>]/i.test(text);
}

function normalizeSvgColoring(root) {
    const nodes = root.querySelectorAll("svg, svg *");

    nodes.forEach((node) => {
        if (!(node instanceof globalThis.Element)) {
            return;
        }

        const fill = node.getAttribute("fill");
        const stroke = node.getAttribute("stroke");

        if (fill && fill.toLowerCase() !== "none") {
            node.setAttribute("fill", "currentColor");
        }

        if (stroke && stroke.toLowerCase() !== "none") {
            node.setAttribute("stroke", "currentColor");
        }

        if (node.hasAttribute("style")) {
            const style = node.getAttribute("style") ?? "";
            const normalized = style
                .replace(/fill\s*:\s*[^;]+;?/gi, "fill: currentColor;")
                .replace(/stroke\s*:\s*[^;]+;?/gi, "stroke: currentColor;");
            node.setAttribute("style", normalized);
        }
    });
}

export { renderLayout };
