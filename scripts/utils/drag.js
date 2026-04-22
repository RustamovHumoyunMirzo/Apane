function buildSplit(target, incoming, zone) {
    const isRow = zone === "left" || zone === "right";

    const node = new Node({
        id: crypto.randomUUID(),
        type: "split",
        direction: isRow ? "row" : "column",
        children: []
    });

    if (zone === "left" || zone === "top") {
        node.children = [incoming, target];
    } else if (zone === "right" || zone === "bottom") {
        node.children = [target, incoming];
    } else {
        return null;
    }

    return node;
}

function getDropZone(e, el) {
    const rect = el.getBoundingClientRect();

    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const EDGE = 0.25;

    let zone = "center";

    if (x < EDGE) zone = "left";
    else if (x > 1 - EDGE) zone = "right";
    else if (y < EDGE) zone = "top";
    else if (y > 1 - EDGE) zone = "bottom";

    return { zone, rect };
}

export { getDropZone, buildSplit };