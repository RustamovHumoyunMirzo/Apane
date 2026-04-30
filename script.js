import { createApane, Node, Stack, Tab } from "./scripts/index.js";

const root = document.getElementById("apaneRoot");

const layout = createApane(root, {
    minSize: 0.16,
    layout: new Node({
        id: "root",
        type: "split",
        direction: "row",
        children: [
            new Node({
                id: "sidebar",
                type: "stack",
                size: 0.22,
                minSize: 0.18,
                stack: new Stack("sidebar", [
                    new Tab("files", "Files", "files", null, true),
                    new Tab("search", "Search", "search")
                ])
            }),
            new Node({
                id: "workspace",
                type: "split",
                direction: "column",
                size: 0.78,
                children: [
                    new Node({
                        id: "editors",
                        type: "split",
                        direction: "row",
                        size: 0.72,
                        children: [
                            new Node({
                                id: "editor-a",
                                type: "stack",
                                size: 0.58,
                                minSize: 0.24,
                                stack: new Stack("editor-a", [
                                    new Tab("index", "index.js", "index"),
                                    new Tab("app", "app.js", "app", null, true)
                                ], {
                                    activeTabId: "app"
                                })
                            }),
                            new Node({
                                id: "editor-b",
                                type: "stack",
                                size: 0.42,
                                minSize: 0.5,
                                stack: new Stack("editor-b", [
                                    new Tab("readme", "README.md", "readme")
                                ])
                            })
                        ]
                    }),
                    new Node({
                        id: "bottom",
                        type: "stack",
                        size: 0.28,
                        minSize: 0.18,
                        stack: new Stack("bottom", [
                            new Tab("terminal", "Terminal", "terminal"),
                            new Tab("problems", "Problems", "problems")
                        ])
                    })
                ]
            })
        ]
    }),
    contents: {
        files: () => `<div class="lib-panel">src\nstyles\nREADME.md\npackage.json</div>`,
        search: () => `<div class="lib-panel">Search results appear here.</div>`,
        index: () => codeBlock([
            "import { createApane } from 'apane';",
            "",
            "const pane = createApane(root, {",
            "  minSize: 0.16,",
            "  layout,",
            "  contents",
            "});"
        ]),
        app: () => codeBlock([
            "export function start() {",
            "  return 'ready';",
            "}"
        ]),
        readme: () => `<div class="lib-panel">Framework-agnostic docking panes.</div>`,
        terminal: () => `<div class="lib-panel">pnpm dev\nvite v7 ready</div>`,
        problems: () => `<div class="lib-panel">No problems detected.</div>`
    }
});

window.apane = layout;

const closeAllControl = apane.addStackHeaderControl({
    id: "close-all",
    title: "Close all tabs",
    icon: "./icons/close.svg",
    stackId: "sidebar",
    onClick: ({ stack, layout }) => {
        if (!stack) return;
        layout.closeTabs(stack.tabs.map((tab) => tab.id));
    }
});

apane.addStackHeaderControl({
    id: "maximize",
    title: "Maximize editor",
    icon: "<span style='font-size: 14px;'>&#x26F6;</span>",
    stackId: "editor-a",
    onClick: ({ stack, layout }) => {
        if (apane.isFillRootActive(stack.id)) {
            apane.setFillRoot(stack.id, false);
        } else {
            apane.setFillRoot(stack.id, true);
        }
    }
});

apane.addStackHeaderControl({
    id: "close-all",
    title: "Close all tabs for editor",
    icon: "./icons/close.svg",
    stackId: "editor-a",
    onClick: ({ stack, layout }) => {
        if (!stack) return;
        layout.closeTabs(stack.tabs.map((tab) => tab.id));
    }
});

closeAllControl.update({ title: "Close every tab" });

apane.addTabHeaderControl({
    id: "close-all",
    title: "Special close for this tab",
    icon: "./icons/close.svg",
    tabId: "index",
    onClick: ({ stack, layout }) => {
        if (!stack) return;
        layout.closeTabs(stack.tabs.map((tab) => tab.id));
    }
});

const unsubscribe = apane.on("tab:close", (event) => {
    console.log("closed", event.tab.id);
});

apane.setGlobalParam("isDirtyIcon", "./icons/circle.svg");
apane.setGlobalParam("closeIcon", "./icons/close.svg");

function codeBlock(lines) {
    return `<pre class="lib-panel lib-panel--code">${escapeHtml(lines.join("\n"))}</pre>`;
}

function escapeHtml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}
