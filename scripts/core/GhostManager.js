class GhostOverlay {
    constructor() {
        this.el = document.createElement("div");
        this.el.className = "ghost-preview hidden";
        document.body.appendChild(this.el);
    }

    show(rect, zone) {
        this.el.className = `ghost-preview ${zone}`;

        this.el.style.left = rect.left + "px";
        this.el.style.top = rect.top + "px";
        this.el.style.width = rect.width + "px";
        this.el.style.height = rect.height + "px";
    }

    hide() {
        this.el.className = "ghost-preview hidden";
    }
}

export { GhostOverlay };