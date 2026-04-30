import { getDropZone, getStackInsertIndex, getTabInsertMarkerPosition } from "../utils/drag.js";

function attachEvents(container, layout) {
    const onClick = (event) => {
        const stackControl = event.target.closest("[data-stack-control-id]");
        if (stackControl) {
            event.stopPropagation();
            if (stackControl.dataset.controlScope === "tab") {
                layout.triggerTabHeaderControl(
                    stackControl.dataset.stackControlId,
                    stackControl.dataset.tabId,
                    stackControl.dataset.stackId,
                    event
                );
            } else {
                layout.triggerStackHeaderControl(
                    stackControl.dataset.stackControlId,
                    stackControl.dataset.stackId,
                    event
                );
            }
            return;
        }

        const closeButton = event.target.closest("[data-close-tab]");
        if (closeButton) {
            event.stopPropagation();
            layout.closeTab(closeButton.dataset.closeTab);
            return;
        }

        const tab = event.target.closest(".tab");
        if (tab) {
            layout.activateTab(tab.dataset.tabId);
            return;
        }

        const pane = event.target.closest(".pane--stack");
        if (pane) {
            layout.focusedNodeId = pane.dataset.id;
            layout.render();
        }
    };

    container.addEventListener("click", onClick);

    return () => {
        container.removeEventListener("click", onClick);
    };
}

function attachResize(container, layout) {
    let activeResize = null;

    const onPointerDown = (event) => {
        const splitter = event.target.closest(".splitter");
        if (!splitter) return;

        const parent = layout.getNode(splitter.dataset.parentId);
        const index = Number(splitter.dataset.index);
        const left = parent?.children[index];
        const right = parent?.children[index + 1];

        if (!parent || !left || !right) return;

        const rect = splitter.parentElement.getBoundingClientRect();

        activeResize = {
            parent,
            left,
            right,
            index,
            isRow: parent.direction === "row",
            size: parent.direction === "row" ? rect.width : rect.height,
            startX: event.clientX,
            startY: event.clientY,
            leftSize: left.size,
            rightSize: right.size
        };

        document.body.style.cursor = activeResize.isRow ? "col-resize" : "row-resize";
        document.body.classList.add("apane-resizing");
        event.preventDefault();
    };

    const onPointerMove = (event) => {
        if (!activeResize) return;

        const delta = activeResize.isRow
            ? event.clientX - activeResize.startX
            : event.clientY - activeResize.startY;

        const ratioDelta = delta / Math.max(activeResize.size, 1);
        const total = activeResize.leftSize + activeResize.rightSize;
        const axis = activeResize.isRow ? "row" : "column";
        const leftMin = Math.max(0, Math.min(layout.getMinSizeForAxis(activeResize.left, axis), total));
        const rightMin = Math.max(0, Math.min(layout.getMinSizeForAxis(activeResize.right, axis), total));

        if (leftMin + rightMin >= total) {
            return;
        }

        let nextLeft = activeResize.leftSize + ratioDelta;
        let nextRight = activeResize.rightSize - ratioDelta;

        if (nextLeft < leftMin) {
            nextLeft = leftMin;
            nextRight = total - leftMin;
        }

        if (nextRight < rightMin) {
            nextRight = rightMin;
            nextLeft = total - rightMin;
        }

        activeResize.left.size = nextLeft / total;
        activeResize.right.size = nextRight / total;

        layout.render();
    };

    const stopResize = () => {
        if (!activeResize) return;
        activeResize = null;
        document.body.style.cursor = "";
        document.body.classList.remove("apane-resizing");
        layout.render();
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", stopResize);

    return () => {
        container.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", stopResize);
    };
}

function attachDragAndDrop(container, layout) {
    const overlay = document.createElement("div");
    overlay.className = "ghost-preview hidden";
    document.body.appendChild(overlay);

    const dragPreview = document.createElement("div");
    dragPreview.className = "tab-drag-preview hidden";
    document.body.appendChild(dragPreview);

    const insertMarker = document.createElement("div");
    insertMarker.className = "tab-insert-marker hidden";
    document.body.appendChild(insertMarker);

    let drag = null;

    const onPointerDown = (event) => {
        if (event.target.closest("[data-close-tab]")) return;

        const tab = event.target.closest(".tab");
        if (!tab) return;
        if (event.button !== 0) return;

        const pane = event.target.closest(".pane--stack");
        const node = pane ? layout.getNode(pane.dataset.id) : null;
        if (!node?.isStack()) return;

        tab.setPointerCapture?.(event.pointerId);
        event.preventDefault();

        drag = {
            tabId: tab.dataset.tabId,
            sourceNodeId: node.id,
            pointerId: event.pointerId,
            originX: event.clientX,
            originY: event.clientY,
            offsetX: event.clientX - tab.getBoundingClientRect().left,
            offsetY: event.clientY - tab.getBoundingClientRect().top,
            active: false,
            placement: "center",
            targetNodeId: node.id,
            insertIndex: node.stack.tabs.findIndex((item) => item.id === tab.dataset.tabId),
            sourceTabElement: tab
        };
    };

    const onPointerMove = (event) => {
        if (!drag) return;

        const distance = Math.abs(event.clientX - drag.originX) + Math.abs(event.clientY - drag.originY);
        if (!drag.active && distance < 6) return;

        if (!drag.active) {
            drag.active = true;
            drag.sourceTabElement?.classList.add("is-drag-source");
            syncDragPreview(dragPreview, drag.sourceTabElement);
        }

        document.body.classList.add("apane-dragging");
        positionDragPreview(dragPreview, event.clientX - drag.offsetX, event.clientY - drag.offsetY);

        const targetPane = document.elementFromPoint(event.clientX, event.clientY)?.closest(".pane--stack");
        if (!targetPane) {
            hideDropIndicators(overlay, insertMarker);
            return;
        }

        const targetNode = layout.getNode(targetPane.dataset.id);
        if (!targetNode?.isStack()) return;

        const tabsHost = targetPane.querySelector(".tabs");
        const stackHost = targetPane.querySelector(".stack");
        const { zone, rect } = getDropZone(event, targetPane, {
            tabsElement: tabsHost
        });
        const placement = zone;
        drag.targetNodeId = targetNode.id;
        drag.placement = placement;

        if (placement === "center") {
            drag.insertIndex = getStackInsertIndex(event, stackHost);
            showInsertMarker(insertMarker, tabsHost, drag.insertIndex);
            overlay.className = "ghost-preview hidden";
        } else {
            drag.insertIndex = undefined;
            insertMarker.className = "tab-insert-marker hidden";
            insertMarker.style.left = "";
            insertMarker.style.top = "";
            insertMarker.style.height = "";
            overlay.className = `ghost-preview ${placement}`;
            overlay.style.left = `${rect.left}px`;
            overlay.style.top = `${rect.top}px`;
            overlay.style.width = `${rect.width}px`;
            overlay.style.height = `${rect.height}px`;
        }
    };

    const finishDrag = (event) => {
        if (!drag) return;

        const wasActive = drag.active;
        const sourceNodeId = drag.sourceNodeId;
        const targetNodeId = drag.targetNodeId;
        const placement = drag.placement;
        const insertIndex = drag.insertIndex;
        const tabId = drag.tabId;
        const sourceTabElement = drag.sourceTabElement;
        const pointerId = drag.pointerId;

        drag = null;
        resetDragPreview(overlay, dragPreview, insertMarker);
        document.body.classList.remove("apane-dragging");
        sourceTabElement?.classList.remove("is-drag-source");
        sourceTabElement?.releasePointerCapture?.(pointerId);

        if (!wasActive || !targetNodeId) return;

        layout.moveTab(tabId ?? findActiveDragTabId(layout, sourceNodeId), targetNodeId, {
            placement,
            index: insertIndex
        });
    };

    const cleanup = () => {
        container.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", finishDrag);
        window.removeEventListener("pointercancel", finishDrag);
        overlay.remove();
        dragPreview.remove();
        insertMarker.remove();
    };

    container.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);

    return cleanup;
}

function findActiveDragTabId(layout, sourceNodeId) {
    const node = layout.getNode(sourceNodeId);
    return node?.stack?.activeTabId ?? node?.stack?.tabs[0]?.id ?? null;
}

function syncDragPreview(preview, sourceTabElement) {
    if (!sourceTabElement) return;

    preview.innerHTML = sourceTabElement.innerHTML;
    preview.className = "tab-drag-preview";
    if (sourceTabElement.classList.contains("is-dirty")) {
        preview.classList.add("is-dirty");
    }
    preview.style.width = `${sourceTabElement.offsetWidth}px`;
    preview.style.height = `${sourceTabElement.offsetHeight}px`;
}

function positionDragPreview(preview, left, top) {
    preview.style.left = `${left}px`;
    preview.style.top = `${top}px`;
}

function resetDragPreview(overlay, preview, insertMarker) {
    hideDropIndicators(overlay, insertMarker);
    preview.className = "tab-drag-preview hidden";
    preview.innerHTML = "";
    preview.style.left = "";
    preview.style.top = "";
    preview.style.width = "";
    preview.style.height = "";
}

function hideDropIndicators(overlay, insertMarker) {
    overlay.className = "ghost-preview hidden";
    overlay.style.left = "";
    overlay.style.top = "";
    overlay.style.width = "";
    overlay.style.height = "";
    insertMarker.className = "tab-insert-marker hidden";
    insertMarker.style.left = "";
    insertMarker.style.top = "";
    insertMarker.style.height = "";
}

function showInsertMarker(insertMarker, tabsElement, insertIndex) {
    const position = getTabInsertMarkerPosition(tabsElement, insertIndex);
    if (!position) {
        insertMarker.className = "tab-insert-marker hidden";
        return;
    }

    insertMarker.className = "tab-insert-marker";
    insertMarker.style.left = `${position.left}px`;
    insertMarker.style.top = `${position.top}px`;
    insertMarker.style.height = `${position.height}px`;
}

export { attachEvents, attachResize, attachDragAndDrop };
