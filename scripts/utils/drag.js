function getDropZone(event, element, options = {}) {
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const edge = 0.22;
    const tabsElement = options.tabsElement ?? null;

    let zone = "center";

    if (isPointInsideElement(event, tabsElement)) {
        return { zone, rect };
    }

    if (x <= edge) zone = "left";
    else if (x >= 1 - edge) zone = "right";
    else if (y <= edge) zone = "top";
    else if (y >= 1 - edge) zone = "bottom";

    return { zone, rect };
}

function getTabInsertIndex(event, tabsElement) {
    if (!tabsElement) return 0;

    const tabs = [...tabsElement.querySelectorAll(".tab")];
    if (tabs.length === 0) return 0;

    const hovered = tabs.find((tab) => {
        const rect = tab.getBoundingClientRect();
        return event.clientX >= rect.left && event.clientX <= rect.right;
    });

    if (!hovered) return tabs.length;

    const rect = hovered.getBoundingClientRect();
    const midpoint = rect.left + rect.width / 2;
    const hoveredIndex = tabs.indexOf(hovered);

    return event.clientX <= midpoint ? hoveredIndex : hoveredIndex + 1;
}

function getStackInsertIndex(event, stackElement) {
    if (!stackElement) {
        return 0;
    }

    const tabsElement = stackElement.querySelector(".tabs");
    const contentElement = stackElement.querySelector(".content");

    if (!tabsElement) {
        return 0;
    }

    if (contentElement) {
        const contentRect = contentElement.getBoundingClientRect();
        const isOverContent = event.clientY >= contentRect.top
            && event.clientY <= contentRect.bottom
            && event.clientX >= contentRect.left
            && event.clientX <= contentRect.right;

        if (isOverContent) {
            return tabsElement.querySelectorAll(".tab").length;
        }
    }

    return getTabInsertIndex(event, tabsElement);
}

function getTabInsertMarkerPosition(tabsElement, insertIndex) {
    if (!tabsElement) {
        return null;
    }

    const tabs = [...tabsElement.querySelectorAll(".tab")];
    const hostRect = tabsElement.getBoundingClientRect();

    if (tabs.length === 0) {
        return {
            left: hostRect.left + 6,
            top: hostRect.top + 6,
            height: Math.max(0, hostRect.height - 12)
        };
    }

    const clampedIndex = Math.max(0, Math.min(insertIndex, tabs.length));

    if (clampedIndex === tabs.length) {
        const rect = tabs[tabs.length - 1].getBoundingClientRect();
        return {
            left: rect.right,
            top: rect.top + 6,
            height: Math.max(0, rect.height - 12)
        };
    }

    const rect = tabs[clampedIndex].getBoundingClientRect();
    return {
        left: rect.left,
        top: rect.top + 6,
        height: Math.max(0, rect.height - 12)
    };
}

function isPointInsideElement(event, element) {
    if (!element) {
        return false;
    }

    const rect = element.getBoundingClientRect();
    return event.clientX >= rect.left
        && event.clientX <= rect.right
        && event.clientY >= rect.top
        && event.clientY <= rect.bottom;
}

function isDockingPlacement(placement) {
    return placement === "left"
        || placement === "right"
        || placement === "top"
        || placement === "bottom";
}

export { getDropZone, getStackInsertIndex, getTabInsertIndex, getTabInsertMarkerPosition, isDockingPlacement };
