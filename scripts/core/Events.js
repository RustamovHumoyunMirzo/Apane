import { renderLayout } from "./Renderer.js";
import { getDropZone, buildSplit } from "../utils/drag.js";
import { GhostOverlay } from "./GhostManager.js";
import { Node, Stack } from "./CoreLayout.js";

function attachResize(container, layout) {
    let active = null;

    container.addEventListener("pointerdown", (e) => {
        const splitter = e.target.closest(".splitter");
        if (!splitter) return;

        const parent = layout.registry.getNode(splitter.dataset.parentId);
        const index = Number(splitter.dataset.index);

        const a = parent.children[index];
        const b = parent.children[index + 1];

        const rect = splitter.parentElement.getBoundingClientRect();

        active = {
            parent,
            a,
            b,
            isRow: parent.direction === "row",
            size: parent.direction === "row" ? rect.width : rect.height,
            startX: e.clientX,
            startY: e.clientY,
            aW: a.weight,
            bW: b.weight
        };

        document.body.style.cursor = active.isRow ? "col-resize" : "row-resize";
        e.preventDefault();
    });

    window.addEventListener("pointermove", (e) => {
        if (!active) return;

        const delta = active.isRow
            ? e.clientX - active.startX
            : e.clientY - active.startY;

        const ratio = delta / active.size;

        const MIN = 0.05;

        let a = active.aW + ratio;
        let b = active.bW - ratio;

        if (a < MIN || b < MIN) return;

        const total = a + b;

        active.a.weight = a / total;
        active.b.weight = b / total;

        renderLayout(layout, container);
    });

    window.addEventListener("pointerup", () => {
        if (!active) return;

        layout.normalize();
        active = null;
        document.body.style.cursor = "";
    });
}

function attachEvents(container, layout) {

    container.addEventListener("click", (e) => {
        const tabEl = e.target.closest(".tab");
        if (!tabEl) return;

        const paneEl = e.target.closest(".pane");
        const node = layout.registry.getNode(paneEl.dataset.id);

        if (!node?.isStack()) return;

        node.stack.activeTabId = tabEl.dataset.tabId;

        renderLayout(layout, container);
    });

    container.addEventListener("mousedown", (e) => {
        const pane = e.target.closest(".pane");
        if (!pane) return;

        container.querySelectorAll(".pane.is-focused")
            .forEach(p => p.classList.remove("is-focused"));

        pane.classList.add("is-focused");
    });
}

function attachDragAndDrop(container, layout) {
    const ghost = new GhostOverlay(container);
    let drag = null;

    container.addEventListener("pointerdown", (e) => {
        const tabEl = e.target.closest(".tab");
        if (!tabEl) return;

        const paneEl = e.target.closest(".pane");
        const node = layout.registry.getNode(paneEl.dataset.id);

        if (!node?.isStack()) return;

        const tabId = tabEl.dataset.tabId;

        drag = {
            tabId,
            fromNode: node,
            fromIndex: node.stack.tabs.findIndex(t => t.id === tabId)
        };
    });

    container.addEventListener("pointermove", (e) => {
        if (!drag) return;

        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest(".pane");
        if (!el) return;

        const node = layout.registry.getNode(el.dataset.id);
        const { zone } = getDropZone(e, el);

        ghost.show(el.getBoundingClientRect(), zone);

        drag.target = node;
        drag.zone = zone;
    });

    container.addEventListener("pointerup", (e) => {
        if (!drag) return;

        const targetEl = document.elementFromPoint(e.clientX, e.clientY)?.closest(".pane");
        if (!targetEl) return;

        const target = layout.registry.getNode(targetEl.dataset.id);
        if (!target) return;

        const fromTabs = drag.fromNode.stack.tabs;

        const fromIndex = fromTabs.findIndex(t => t.id === drag.tabId);
        const [tab] = fromTabs.splice(fromIndex, 1);
        if (!tab) return;

        drag.fromNode.stack.removeTab(tab.id);

        if (target.isStack()) {
            const targetTabs = target.stack.tabs;

            let insertIndex = targetTabs.length;

            if (drag.zone === "top" || drag.zone === "left") {
                insertIndex = 0;
            }

            targetTabs.splice(insertIndex, 0, tab);
        }

        drag = null;
        ghost.hide();

        renderLayout(layout, container);
    });
}

export { attachEvents, attachResize, attachDragAndDrop };