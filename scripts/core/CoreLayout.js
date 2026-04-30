import { renderLayout } from "./Renderer.js";
import { attachEvents, attachResize, attachDragAndDrop } from "./Events.js";

const LAYOUT_VERSION = 2;

function createId(prefix = "apane") {
    if (globalThis.crypto?.randomUUID) {
        return `${prefix}-${globalThis.crypto.randomUUID()}`;
    }

    return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

class Tab {
    constructor(id, title, contentKey, icon = null, isDirty = false, options = {}) {
        if (!id) throw new Error("Tab: id is required");
        if (!title) throw new Error("Tab: title is required");

        const normalizedOptions = typeof options === "object" && options !== null ? options : {};

        this.id = id;
        this.title = title;
        this.contentKey = typeof contentKey === "string" && contentKey.length > 0 ? contentKey : id;
        this.icon = icon;
        this.isDirty = Boolean(isDirty);
        this.closable = normalizedOptions.closable ?? true;
        this.closeIcon = normalizedOptions.closeIcon ?? null;
        this.isDirtyIcon = normalizedOptions.isDirtyIcon ?? null;
        this.meta = normalizedOptions.meta ?? {};
    }

    clone() {
        return new Tab(
            this.id,
            this.title,
            this.contentKey,
            cloneRenderableValue(this.icon),
            this.isDirty,
            {
                closable: this.closable,
                closeIcon: cloneRenderableValue(this.closeIcon),
                isDirtyIcon: cloneRenderableValue(this.isDirtyIcon),
                meta: { ...this.meta }
            }
        );
    }

    toJSON() {
        return {
            id: this.id,
            title: this.title,
            contentKey: this.contentKey,
            icon: serializeRenderableValue(this.icon),
            isDirty: this.isDirty,
            closable: this.closable,
            closeIcon: serializeRenderableValue(this.closeIcon),
            isDirtyIcon: serializeRenderableValue(this.isDirtyIcon),
            meta: this.meta
        };
    }

    static fromJSON(data) {
        return new Tab(
            data.id,
            data.title,
            data.contentKey,
            deserializeRenderableValue(data.icon ?? null),
            data.isDirty ?? false,
            {
                closable: data.closable ?? true,
                closeIcon: deserializeRenderableValue(data.closeIcon ?? null),
                isDirtyIcon: deserializeRenderableValue(data.isDirtyIcon ?? null),
                meta: data.meta ?? {}
            }
        );
    }
}

class Stack {
    constructor(id, tabs = [], options = {}) {
        if (!id) throw new Error("Stack: id is required");

        this.id = id;
        this.tabs = tabs;
        this.activeTabId = options.activeTabId ?? tabs[0]?.id ?? null;
        this.meta = options.meta ?? {};
        this.acceptsDrop = options.acceptsDrop ?? true;
    }

    getActiveTab() {
        return this.tabs.find((tab) => tab.id === this.activeTabId) ?? this.tabs[0] ?? null;
    }

    hasTab(tabId) {
        return this.tabs.some((tab) => tab.id === tabId);
    }

    setActiveTab(tabId) {
        if (this.hasTab(tabId)) {
            this.activeTabId = tabId;
        }
    }

    addTab(tab, options = {}) {
        const index = typeof options.index === "number"
            ? Math.max(0, Math.min(options.index, this.tabs.length))
            : this.tabs.length;

        this.tabs.splice(index, 0, tab);

        if (options.activate ?? true) {
            this.activeTabId = tab.id;
        } else if (!this.activeTabId) {
            this.activeTabId = this.tabs[0]?.id ?? null;
        }
    }

    removeTab(tabId) {
        const index = this.tabs.findIndex((tab) => tab.id === tabId);
        if (index === -1) return null;

        const [removed] = this.tabs.splice(index, 1);

        if (this.activeTabId === tabId) {
            this.activeTabId = this.tabs[Math.max(0, index - 1)]?.id ?? this.tabs[0]?.id ?? null;
        }

        return removed;
    }

    moveTab(tabId, toIndex) {
        const fromIndex = this.tabs.findIndex((tab) => tab.id === tabId);
        if (fromIndex === -1) return false;

        const boundedIndex = Math.max(0, Math.min(toIndex, this.tabs.length - 1));
        const [tab] = this.tabs.splice(fromIndex, 1);
        this.tabs.splice(boundedIndex, 0, tab);
        this.activeTabId = tab.id;
        return true;
    }

    isEmpty() {
        return this.tabs.length === 0;
    }

    toJSON() {
        return {
            id: this.id,
            activeTabId: this.activeTabId,
            acceptsDrop: this.acceptsDrop,
            meta: this.meta,
            tabs: this.tabs.map((tab) => tab.toJSON())
        };
    }

    static fromJSON(data) {
        return new Stack(
            data.id,
            (data.tabs ?? []).map((tab) => Tab.fromJSON(tab)),
            {
                activeTabId: data.activeTabId ?? null,
                acceptsDrop: data.acceptsDrop ?? true,
                meta: data.meta ?? {}
            }
        );
    }
}

class Node {
    constructor({
        id,
        type,
        direction = null,
        children = [],
        stack = null,
        size = 1,
        weight,
        minSize = 0.12,
        meta = {}
    }) {
        if (!id) throw new Error("Node: id is required");
        if (type !== "split" && type !== "stack") {
            throw new Error(`Node: unsupported type "${type}"`);
        }

        this.id = id;
        this.type = type;
        this.parent = null;
        this.size = typeof size === "number" ? size : (typeof weight === "number" ? weight : 1);
        this.minSize = normalizeMinSize(minSize, 0.12);
        this.meta = meta;

        if (type === "split") {
            if (direction !== "row" && direction !== "column") {
                throw new Error("Split node must have direction: row or column");
            }

            this.direction = direction;
            this.children = children;
            this.stack = null;
        } else {
            if (!(stack instanceof Stack)) {
                throw new Error("Stack node must provide a Stack instance");
            }

            this.stack = stack;
            this.children = [];
            this.direction = null;
        }
    }

    get weight() {
        return this.size;
    }

    set weight(value) {
        this.size = value;
    }

    isSplit() {
        return this.type === "split";
    }

    isStack() {
        return this.type === "stack";
    }

    toJSON() {
        const base = {
            id: this.id,
            type: this.type,
            size: this.size,
            minSize: this.minSize,
            meta: this.meta
        };

        if (this.isSplit()) {
            return {
                ...base,
                direction: this.direction,
                children: this.children.map((child) => child.toJSON())
            };
        }

        return {
            ...base,
            stack: this.stack.toJSON()
        };
    }

    static fromJSON(data) {
        if (data.type === "split") {
            return new Node({
                id: data.id,
                type: "split",
                direction: data.direction,
                size: data.size ?? data.weight ?? 1,
                minSize: data.minSize ?? 0.12,
                meta: data.meta ?? {},
                children: (data.children ?? []).map((child) => Node.fromJSON(child))
            });
        }

        return new Node({
            id: data.id,
            type: "stack",
            size: data.size ?? data.weight ?? 1,
            minSize: data.minSize ?? 0.12,
            meta: data.meta ?? {},
            stack: Stack.fromJSON(data.stack ?? { id: createId("stack"), tabs: [] })
        });
    }
}

class Registry {
    constructor() {
        this.clear();
    }

    clear() {
        this.nodes = new Map();
        this.stacks = new Map();
        this.tabs = new Map();
    }

    registerNode(node) {
        this.nodes.set(node.id, node);
    }

    registerStack(stack, node) {
        this.stacks.set(stack.id, { stack, node });
    }

    registerTab(tab, node) {
        this.tabs.set(tab.id, { tab, node });
    }

    getNode(nodeId) {
        return this.nodes.get(nodeId) ?? null;
    }

    getStackEntry(stackId) {
        return this.stacks.get(stackId) ?? null;
    }

    getTabEntry(tabId) {
        return this.tabs.get(tabId) ?? null;
    }
}

class EventBus {
    constructor() {
        this.listeners = new Map();
    }

    on(eventName, listener) {
        if (typeof listener !== "function") {
            throw new Error("Event listener must be a function");
        }

        if (!this.listeners.has(eventName)) {
            this.listeners.set(eventName, new Set());
        }

        this.listeners.get(eventName).add(listener);
        return () => this.off(eventName, listener);
    }

    once(eventName, listener) {
        const unsubscribe = this.on(eventName, (payload) => {
            unsubscribe();
            listener(payload);
        });

        return unsubscribe;
    }

    off(eventName, listener) {
        const bucket = this.listeners.get(eventName);
        if (!bucket) return false;

        const deleted = bucket.delete(listener);
        if (bucket.size === 0) {
            this.listeners.delete(eventName);
        }

        return deleted;
    }

    emit(eventName, payload) {
        const direct = this.listeners.get(eventName);
        const wildcard = this.listeners.get("*");

        [direct, wildcard].filter(Boolean).forEach((bucket) => {
            [...bucket].forEach((listener) => {
                listener(payload);
            });
        });
    }
}

class ContentRegistry {
    constructor() {
        this.map = new Map();
    }

    register(key, renderer) {
        if (typeof renderer !== "function") {
            throw new Error("Content renderer must be a function");
        }

        this.map.set(key, renderer);
    }

    registerMany(renderers = {}) {
        Object.entries(renderers).forEach(([key, renderer]) => this.register(key, renderer));
    }

    render(tab, container, context) {
        container.innerHTML = "";

        if (!tab) {
            return;
        }

        const renderer = this.map.get(tab.contentKey) ?? this.map.get(tab.id);

        if (!renderer) {
            console.warn(`Apane: no renderer registered for "${tab.contentKey}"`, {
                tabId: tab.id,
                title: tab.title
            });
            return;
        }

        const result = renderer({
            tab,
            container,
            layout: context.layout,
            stack: context.stack,
            node: context.node
        });

        if (typeof result === "string") {
            container.innerHTML = result;
        } else if (result instanceof NodeList || Array.isArray(result)) {
            result.forEach((child) => {
                if (child instanceof globalThis.Node) {
                    container.appendChild(child);
                }
            });
        } else if (result instanceof globalThis.Node) {
            container.appendChild(result);
        }
    }
}

class ApaneLayout {
    constructor(element, root, options = {}) {
        if (!(element instanceof HTMLElement)) {
            throw new Error("ApaneLayout: rootElement must be a DOM HTMLElement");
        }

        this.rootElement = element;
        this.options = {
            minSize: normalizeMinSize(options.minSize, 0.12),
            className: "",
            ...options
        };
        this.options.minSize = normalizeMinSize(this.options.minSize, 0.12);
        this.globalTabParams = { ...(options.globalTabParams ?? {}) };
        this.root = root instanceof Node ? root : Node.fromJSON(root);
        this.registry = new Registry();
        this.contentRegistry = new ContentRegistry();
        this.events = new EventBus();
        this.stackHeaderControls = new Map();
        this.tabHeaderControls = new Map();
        this.focusedNodeId = null;
        this.cleanup = [];
        this.state = {
            isDragging: false,
            fillRoot: null
        };

        this.rootElement.classList.add("apane-root");
        if (this.options.className) {
            this.rootElement.classList.add(this.options.className);
        }

        if (options.contents) {
            this.registerContents(options.contents);
        }

        this.normalize();
        this.applyGlobalParams();
        this.render();
        this._attach();
    }

    _attach() {
        this.cleanup = [
            attachEvents(this.rootElement, this),
            attachResize(this.rootElement, this),
            attachDragAndDrop(this.rootElement, this)
        ].filter(Boolean);
    }

    _rebuild() {
        this.registry.clear();

        const indexNode = (node, parent = null) => {
            node.parent = parent;
            this.registry.registerNode(node);

            if (node.isStack()) {
                this.registry.registerStack(node.stack, node);
                node.stack.tabs.forEach((tab) => this.registry.registerTab(tab, node));
                return;
            }

            node.children.forEach((child) => indexNode(child, node));
        };

        if (this.root) {
            indexNode(this.root);
        }
    }

    registerContent(key, renderer) {
        this.contentRegistry.register(key, renderer);
        this.render();
        this.emit("content:register", {
            type: "content:register",
            key,
            layout: this
        });
        return this;
    }

    registerContents(renderers) {
        this.contentRegistry.registerMany(renderers);
        this.render();
        return this;
    }

    setLayout(root) {
        const previousRoot = this.root;
        this.root = root instanceof Node ? root : Node.fromJSON(root);
        this.state.fillRoot = null;
        this.normalize();
        this.applyGlobalParams();
        this.render();
        this.emit("layout:set", {
            type: "layout:set",
            layout: this,
            root: this.root,
            previousRoot
        });
        return this;
    }

    updateLayout(updater) {
        if (typeof updater !== "function") {
            throw new Error("updateLayout: updater must be a function");
        }

        const nextRoot = updater(this.root, this);
        if (nextRoot) {
            this.root = nextRoot;
        }

        this.state.fillRoot = null;
        this.normalize();
        this.applyGlobalParams();
        this.render();
        this.emit("layout:update", {
            type: "layout:update",
            layout: this,
            root: this.root
        });
        return this;
    }

    getNode(nodeId) {
        return this.registry.getNode(nodeId);
    }

    getNodes() {
        return [...this.registry.nodes.values()];
    }

    getStack(stackId) {
        return this.registry.getStackEntry(stackId)?.stack ?? null;
    }

    getStacks() {
        return [...this.registry.stacks.values()].map(({ stack }) => stack);
    }

    getTab(tabId) {
        return this.registry.getTabEntry(tabId)?.tab ?? null;
    }

    getTabs() {
        return [...this.registry.tabs.values()].map(({ tab }) => tab);
    }

    isFillRootActive() {
        return Boolean(this.state.fillRoot?.enabled);
    }

    getFillRootState() {
        return this.state.fillRoot
            ? { ...this.state.fillRoot }
            : null;
    }

    addStackHeaderControl({
        id,
        title,
        icon = null,
        stackId = null,
        order = 0,
        className = "",
        onClick = null
    }) {
        if (!id || typeof id !== "string") {
            throw new Error("addStackHeaderControl: id is required");
        }

        const control = {
            id,
            title: title ?? id,
            icon: cloneRenderableValue(icon),
            stackId,
            order,
            className,
            onClick
        };
        const key = this._getStackHeaderControlKey(id, stackId);

        this.stackHeaderControls.set(key, control);
        this.render();
        this.emit("stack:control:add", {
            type: "stack:control:add",
            layout: this,
            control
        });

        return {
            id,
            stackId,
            remove: () => this.removeStackHeaderControl(id, stackId),
            update: (patch) => this.updateStackHeaderControl(id, patch, stackId)
        };
    }

    addTabHeaderControl({
        id,
        title,
        icon = null,
        tabId = null,
        order = 0,
        className = "",
        onClick = null
    }) {
        if (!id || typeof id !== "string") {
            throw new Error("addTabHeaderControl: id is required");
        }

        if (!tabId || typeof tabId !== "string") {
            throw new Error("addTabHeaderControl: tabId is required");
        }

        const control = {
            id,
            title: title ?? id,
            icon: cloneRenderableValue(icon),
            tabId,
            order,
            className,
            onClick
        };
        const key = this._getTabHeaderControlKey(id, tabId);

        this.tabHeaderControls.set(key, control);
        this.render();
        this.emit("tab:control:add", {
            type: "tab:control:add",
            layout: this,
            control
        });

        return {
            id,
            tabId,
            remove: () => this.removeTabHeaderControl(id, tabId),
            update: (patch) => this.updateTabHeaderControl(id, patch, tabId)
        };
    }

    updateStackHeaderControl(id, patch = {}, stackId = null) {
        const key = this._getStackHeaderControlKey(id, stackId);
        const control = this.stackHeaderControls.get(key);
        if (!control) return false;

        const updates = typeof patch === "function" ? patch({ ...control }, this) : patch;
        if (!updates || typeof updates !== "object") {
            return false;
        }

        Object.entries(updates).forEach(([field, value]) => {
            control[field] = field === "icon" ? cloneRenderableValue(value) : value;
        });

        this.render();
        this.emit("stack:control:update", {
            type: "stack:control:update",
            layout: this,
            control
        });
        return true;
    }

    updateTabHeaderControl(id, patch = {}, tabId) {
        const key = this._getTabHeaderControlKey(id, tabId);
        const control = this.tabHeaderControls.get(key);
        if (!control) return false;

        const updates = typeof patch === "function" ? patch({ ...control }, this) : patch;
        if (!updates || typeof updates !== "object") {
            return false;
        }

        Object.entries(updates).forEach(([field, value]) => {
            control[field] = field === "icon" ? cloneRenderableValue(value) : value;
        });

        this.render();
        this.emit("tab:control:update", {
            type: "tab:control:update",
            layout: this,
            control
        });
        return true;
    }

    removeStackHeaderControl(id, stackId = null) {
        const key = this._getStackHeaderControlKey(id, stackId);
        const control = this.stackHeaderControls.get(key);
        if (!control) return false;

        this.stackHeaderControls.delete(key);
        this.render();
        this.emit("stack:control:remove", {
            type: "stack:control:remove",
            layout: this,
            control
        });
        return true;
    }

    removeTabHeaderControl(id, tabId) {
        const key = this._getTabHeaderControlKey(id, tabId);
        const control = this.tabHeaderControls.get(key);
        if (!control) return false;

        this.tabHeaderControls.delete(key);
        this.render();
        this.emit("tab:control:remove", {
            type: "tab:control:remove",
            layout: this,
            control
        });
        return true;
    }

    getStackHeaderControls(stackId = null) {
        return [...this.stackHeaderControls.values()]
            .filter((control) => control.stackId === null || control.stackId === stackId)
            .sort((a, b) => a.order - b.order);
    }

    getTabHeaderControls(tabId = null) {
        return [...this.tabHeaderControls.values()]
            .filter((control) => control.tabId === tabId)
            .sort((a, b) => a.order - b.order);
    }

    getResolvedHeaderControls(stackId = null, activeTabId = null) {
        const stackControls = this.getStackHeaderControls(stackId);
        const tabControls = activeTabId ? this.getTabHeaderControls(activeTabId) : [];
        const merged = new Map();

        stackControls.forEach((control) => {
            merged.set(control.id, {
                ...control,
                scope: "stack"
            });
        });

        tabControls.forEach((control) => {
            merged.set(control.id, {
                ...control,
                scope: "tab"
            });
        });

        return [...merged.values()].sort((a, b) => a.order - b.order);
    }

    triggerStackHeaderControl(id, stackId, event) {
        const control = this.stackHeaderControls.get(this._getStackHeaderControlKey(id, stackId))
            ?? this.stackHeaderControls.get(this._getStackHeaderControlKey(id, null));

        if (!control) {
            return false;
        }

        const stackEntry = stackId ? this.registry.getStackEntry(stackId) : null;
        const payload = {
            type: "stack:control:click",
            layout: this,
            control,
            stackId,
            stack: stackEntry?.stack ?? null,
            node: stackEntry?.node ?? null,
            event
        };

        if (typeof control.onClick === "function") {
            control.onClick(payload);
        }

        this.emit("stack:control:click", payload);
        return true;
    }

    triggerTabHeaderControl(id, tabId, stackId, event) {
        const control = this.tabHeaderControls.get(this._getTabHeaderControlKey(id, tabId));
        if (!control) {
            return false;
        }

        const stackEntry = stackId ? this.registry.getStackEntry(stackId) : null;
        const tabEntry = tabId ? this.registry.getTabEntry(tabId) : null;
        const payload = {
            type: "tab:control:click",
            layout: this,
            control,
            tabId,
            tab: tabEntry?.tab ?? null,
            stackId,
            stack: stackEntry?.stack ?? null,
            node: stackEntry?.node ?? null,
            event
        };

        if (typeof control.onClick === "function") {
            control.onClick(payload);
        }

        this.emit("tab:control:click", payload);
        return true;
    }

    activateTab(tabId) {
        const entry = this.registry.getTabEntry(tabId);
        if (!entry) return false;

        const previousTabId = entry.node.stack.activeTabId;
        entry.node.stack.setActiveTab(tabId);
        this.focusedNodeId = entry.node.id;
        this._syncFillRootSnapshot();
        this._restoreFromEmptyFillRootIfNeeded();
        this.render();
        this.emit("tab:activate", {
            type: "tab:activate",
            layout: this,
            tab: entry.tab,
            tabId,
            node: entry.node,
            stack: entry.node.stack,
            previousTabId
        });
        return true;
    }

    addTab(stackId, tab, options = {}) {
        const stackEntry = this.registry.getStackEntry(stackId);
        if (!stackEntry) return false;

        const nextTab = tab instanceof Tab ? tab : Tab.fromJSON(tab);
        this._applyGlobalParamsToTab(nextTab);
        stackEntry.stack.addTab(nextTab, options);
        this.normalize();
        this._syncFillRootSnapshot();
        this._restoreFromEmptyFillRootIfNeeded();
        this.render();
        this.emit("tab:add", {
            type: "tab:add",
            layout: this,
            tab: nextTab,
            stack: stackEntry.stack,
            node: stackEntry.node,
            index: stackEntry.stack.tabs.indexOf(nextTab)
        });
        this.emit("stack:change", {
            type: "stack:change",
            layout: this,
            stack: stackEntry.stack,
            node: stackEntry.node,
            reason: "tab:add"
        });
        return true;
    }

    insertTab(stackId, tab, index, options = {}) {
        return this.addTab(stackId, tab, {
            ...options,
            index
        });
    }

    setGlobalParam(paramName, value) {
        if (typeof paramName !== "string" || paramName.length === 0) {
            throw new Error("setGlobalParam: paramName must be a non-empty string");
        }

        if (value === undefined) {
            delete this.globalTabParams[paramName];
        } else {
            this.globalTabParams[paramName] = cloneRenderableValue(value);
        }

        this.applyGlobalParams();
        this.render();
        this.emit("global:param", {
            type: "global:param",
            layout: this,
            paramName,
            value: this.globalTabParams[paramName]
        });
        return this;
    }

    applyGlobalParams() {
        this.registry.tabs.forEach(({ tab }) => {
            this._applyGlobalParamsToTab(tab);
        });

        return this;
    }

    closeTab(tabId) {
        const entry = this.registry.getTabEntry(tabId);
        if (!entry) return false;

        const removedTab = entry.node.stack.removeTab(tabId);
        const stack = entry.node.stack;
        const node = entry.node;
        this.normalize();
        this._syncFillRootSnapshot();
        this._restoreFromEmptyFillRootIfNeeded();
        this.render();
        this.emit("tab:close", {
            type: "tab:close",
            layout: this,
            tab: removedTab,
            tabId,
            stack,
            node
        });
        this.emit("stack:change", {
            type: "stack:change",
            layout: this,
            stack,
            node,
            reason: "tab:close"
        });
        return true;
    }

    closeTabs(tabIds = []) {
        return tabIds.map((tabId) => this.closeTab(tabId)).every(Boolean);
    }

    updateTab(tabId, patch = {}) {
        const entry = this.registry.getTabEntry(tabId);
        if (!entry) return false;

        const previous = entry.tab.clone();
        const updates = typeof patch === "function" ? patch(entry.tab, this) : patch;
        if (!updates || typeof updates !== "object") {
            return false;
        }

        Object.entries(updates).forEach(([key, value]) => {
            entry.tab[key] = key === "icon" || key === "closeIcon" || key === "isDirtyIcon"
                ? cloneRenderableValue(value)
                : value;
        });

        this._syncFillRootSnapshot();
        this._restoreFromEmptyFillRootIfNeeded();
        this.render();
        this.emit("tab:update", {
            type: "tab:update",
            layout: this,
            tab: entry.tab,
            tabId,
            previous,
            patch: updates,
            stack: entry.node.stack,
            node: entry.node
        });
        return true;
    }

    setTabTitle(tabId, title) {
        return this.updateTab(tabId, { title });
    }

    setTabIcon(tabId, icon) {
        return this.updateTab(tabId, { icon });
    }

    setTabCloseIcon(tabId, closeIcon) {
        return this.updateTab(tabId, { closeIcon });
    }

    setTabDirtyIcon(tabId, isDirtyIcon) {
        return this.updateTab(tabId, { isDirtyIcon });
    }

    setTabDirty(tabId, isDirty = true) {
        return this.updateTab(tabId, { isDirty: Boolean(isDirty) });
    }

    toggleTabDirty(tabId) {
        const tab = this.getTab(tabId);
        return tab ? this.setTabDirty(tabId, !tab.isDirty) : false;
    }

    setTabClosable(tabId, closable = true) {
        return this.updateTab(tabId, { closable: Boolean(closable) });
    }

    toggleTabClosable(tabId) {
        const tab = this.getTab(tabId);
        return tab ? this.setTabClosable(tabId, !tab.closable) : false;
    }

    setStackActiveTab(stackId, tabId) {
        const stackEntry = this.registry.getStackEntry(stackId);
        if (!stackEntry) return false;

        stackEntry.stack.setActiveTab(tabId);
        this.focusedNodeId = stackEntry.node.id;
        this._syncFillRootSnapshot();
        this._restoreFromEmptyFillRootIfNeeded();
        this.render();
        this.emit("stack:change", {
            type: "stack:change",
            layout: this,
            stack: stackEntry.stack,
            node: stackEntry.node,
            reason: "stack:activate"
        });
        this.emit("tab:activate", {
            type: "tab:activate",
            layout: this,
            tab: this.getTab(tabId),
            tabId,
            node: stackEntry.node,
            stack: stackEntry.stack
        });
        return true;
    }

    setFillRoot(stackId, enabled = true) {
        if (!enabled) {
            if (!this.state.fillRoot?.enabled) {
                return false;
            }

            const snapshot = this.state.fillRoot.snapshot;
            this.root = Node.fromJSON(snapshot.root);
            this.state.fillRoot = null;
            this.normalize();
            this.applyGlobalParams();
            this.render();
            this.emit("layout:fill-root", {
                type: "layout:fill-root",
                layout: this,
                stackId,
                enabled: false,
                restored: true
            });
            return true;
        }

        const entry = this.registry.getStackEntry(stackId);
        if (!entry) {
            return false;
        }

        if (this.state.fillRoot?.enabled && this.state.fillRoot.stackId === stackId) {
            return true;
        }

        const snapshot = this.state.fillRoot?.snapshot ?? this.toJSON();
        const filledRoot = Node.fromJSON(entry.node.toJSON());

        this.root = filledRoot;
        this.state.fillRoot = {
            enabled: true,
            stackId,
            targetNodeId: entry.node.id,
            snapshot
        };
        this.normalize();
        this.applyGlobalParams();
        this.render();
        this.emit("layout:fill-root", {
            type: "layout:fill-root",
            layout: this,
            stackId,
            enabled: true,
            restored: false
        });
        return true;
    }

    moveTab(tabId, targetNodeId, options = {}) {
        const sourceEntry = this.registry.getTabEntry(tabId);
        const targetNode = this.registry.getNode(targetNodeId);

        if (!sourceEntry || !targetNode || !targetNode.isStack()) {
            return false;
        }

        const placement = options.placement ?? "center";
        const sourceNode = sourceEntry.node;
        const sourceIndex = sourceNode.stack.tabs.findIndex((item) => item.id === tabId);
        const tab = sourceNode.stack.removeTab(tabId);

        if (!tab) {
            return false;
        }

        if (placement === "center") {
            const targetStack = targetNode.stack;

            let index = typeof options.index === "number" ? options.index : targetStack.tabs.length;
            if (sourceNode.id === targetNode.id) {
                index = Math.max(0, Math.min(index, targetStack.tabs.length));
                if (sourceIndex !== -1 && index > sourceIndex) {
                    index -= 1;
                }
            }

            targetStack.addTab(tab, { index, activate: true });
        } else {
            if (sourceNode.id === targetNode.id && sourceNode.stack.isEmpty()) {
                sourceNode.stack.addTab(tab, { activate: true });
                return false;
            }

            this._splitNodeWithTab(targetNode, tab, placement);
        }

        this.focusedNodeId = targetNodeId;
        this.normalize();
        this._syncFillRootSnapshot();
        this._restoreFromEmptyFillRootIfNeeded();
        this.render();
        this.emit("tab:move", {
            type: "tab:move",
            layout: this,
            tab,
            tabId,
            sourceNode,
            targetNode,
            placement,
            index: options.index
        });
        this.emit("stack:change", {
            type: "stack:change",
            layout: this,
            stack: sourceNode.stack,
            node: sourceNode,
            reason: "tab:move:source"
        });
        this.emit("stack:change", {
            type: "stack:change",
            layout: this,
            stack: targetNode.stack,
            node: targetNode,
            reason: "tab:move:target"
        });
        return true;
    }

    _splitNodeWithTab(targetNode, tab, placement) {
        const splitDirection = placement === "left" || placement === "right" ? "row" : "column";
        const originalParent = targetNode.parent;
        const incomingNode = new Node({
            id: createId("node"),
            type: "stack",
            size: 0.5,
            minSize: targetNode.minSize ?? this.options.minSize,
            stack: new Stack(createId("stack"), [tab], {
                activeTabId: tab.id
            })
        });

        const before = placement === "left" || placement === "top";
        const targetSize = targetNode.size || 1;

        if (targetNode.parent && targetNode.parent.isSplit() && targetNode.parent.direction === splitDirection) {
            incomingNode.parent = targetNode.parent;
            incomingNode.size = targetSize / 2;
            targetNode.size = targetSize / 2;

            const siblings = targetNode.parent.children;
            const targetIndex = siblings.indexOf(targetNode);
            const insertAt = before ? targetIndex : targetIndex + 1;
            siblings.splice(insertAt, 0, incomingNode);
            this._normalizeSizes(siblings);
            return;
        }

        const wrapper = new Node({
            id: createId("split"),
            type: "split",
            direction: splitDirection,
            size: targetSize,
            minSize: targetNode.minSize ?? this.options.minSize,
            children: before ? [incomingNode, targetNode] : [targetNode, incomingNode]
        });

        incomingNode.parent = wrapper;
        targetNode.parent = wrapper;
        incomingNode.size = 0.5;
        targetNode.size = 0.5;

        if (!originalParent || this.root === targetNode) {
            this.root = wrapper;
            return;
        }

        const parent = originalParent;
        const index = parent.children.indexOf(targetNode);
        parent.children.splice(index, 1, wrapper);
        wrapper.parent = parent;
    }

    normalize() {
        const cleanNode = (node, isRoot = false) => {
            if (!node) return null;

            if (node.isStack()) {
                if (!isRoot && node.stack.isEmpty()) {
                    return null;
                }

                if (!node.stack.activeTabId && node.stack.tabs.length > 0) {
                    node.stack.activeTabId = node.stack.tabs[0].id;
                }

                return node;
            }

            node.children = node.children
                .map((child) => cleanNode(child, false))
                .filter(Boolean);

            if (node.children.length === 0) {
                return isRoot
                    ? new Node({
                        id: createId("root"),
                        type: "stack",
                        stack: new Stack(createId("stack"), [])
                    })
                    : null;
            }

            if (!isRoot && node.children.length === 1) {
                return node.children[0];
            }

            this._normalizeSizes(node.children);
            return node;
        };

        this.root = cleanNode(this.root, true);
        this._rebuild();
        return this;
    }

    _normalizeSizes(children) {
        const fallback = 1 / Math.max(children.length, 1);
        const total = children.reduce((sum, child) => sum + (Number.isFinite(child.size) ? child.size : fallback), 0);

        if (total <= 0) {
            children.forEach((child) => {
                child.size = fallback;
            });
            return;
        }

        children.forEach((child) => {
            child.size = (Number.isFinite(child.size) ? child.size : fallback) / total;
        });
    }

    getMinSizeForAxis(node, axis) {
        if (!node) {
            return this.options.minSize;
        }

        if (!node.isSplit()) {
            return normalizeMinSize(node.minSize, this.options.minSize);
        }

        const ownMin = normalizeMinSize(node.minSize, this.options.minSize);
        const childMins = node.children.map((child) => this.getMinSizeForAxis(child, axis));

        if (childMins.length === 0) {
            return ownMin;
        }

        const axisMin = node.direction === axis
            ? childMins.reduce((sum, value) => sum + value, 0)
            : Math.max(...childMins);

        return Math.max(ownMin, Math.min(axisMin, 1));
    }

    serialize() {
        return JSON.stringify(this.toJSON(), null, 2);
    }

    toJSON() {
        return {
            version: LAYOUT_VERSION,
            root: this.root.toJSON()
        };
    }

    render() {
        this.normalize();
        this.emit("render:before", {
            type: "render:before",
            layout: this,
            root: this.root
        });
        renderLayout(this, this.rootElement);
        this.emit("render", {
            type: "render",
            layout: this,
            root: this.root
        });
        return this;
    }

    _applyGlobalParamsToTab(tab) {
        Object.entries(this.globalTabParams).forEach(([key, value]) => {
            tab[key] = cloneRenderableValue(value);
        });
    }

    _syncFillRootSnapshot() {
        if (!this.state.fillRoot?.enabled || !this.state.fillRoot.snapshot || !this.state.fillRoot.targetNodeId) {
            return;
        }

        this.state.fillRoot.snapshot = {
            ...this.state.fillRoot.snapshot,
            root: replaceNodeById(
                this.state.fillRoot.snapshot.root,
                this.state.fillRoot.targetNodeId,
                this.root.toJSON()
            )
        };
    }

    _restoreFromEmptyFillRootIfNeeded() {
        if (!this.state.fillRoot?.enabled || !this.root?.isStack?.() || !this.root.stack?.isEmpty()) {
            return;
        }

        const snapshot = this.state.fillRoot.snapshot;
        this.root = Node.fromJSON(snapshot.root);
        this.state.fillRoot = null;
        this.normalize();
        this.applyGlobalParams();
    }

    _getStackHeaderControlKey(id, stackId = null) {
        return `${stackId ?? "*"}::${id}`;
    }

    _getTabHeaderControlKey(id, tabId) {
        return `${tabId}::${id}`;
    }

    on(eventName, listener) {
        return this.events.on(eventName, listener);
    }

    once(eventName, listener) {
        return this.events.once(eventName, listener);
    }

    off(eventName, listener) {
        return this.events.off(eventName, listener);
    }

    emit(eventName, payload) {
        this.events.emit(eventName, payload);
        return this;
    }

    destroy() {
        this.cleanup.forEach((dispose) => {
            if (typeof dispose === "function") {
                dispose();
            }
        });

        this.cleanup = [];
        this.rootElement.innerHTML = "";
    }

    static fromJSON(element, json, options = {}) {
        const data = typeof json === "string" ? JSON.parse(json) : json;

        if (!data || data.version !== LAYOUT_VERSION) {
            throw new Error(`Unsupported layout version. Expected ${LAYOUT_VERSION}.`);
        }

        return new ApaneLayout(element, Node.fromJSON(data.root), options);
    }
}

function createApane(element, config = {}) {
    if (!config.layout) {
        throw new Error("createApane: config.layout is required");
    }

    return new ApaneLayout(element, config.layout, config);
}

function normalizeMinSize(value, fallback) {
    if (!Number.isFinite(value)) {
        return fallback;
    }

    return Math.max(0, Math.min(value, 1));
}

function cloneRenderableValue(value) {
    if (value instanceof globalThis.Element) {
        return value.cloneNode(true);
    }

    if (value && typeof value === "object") {
        return { ...value };
    }

    return value;
}

function serializeRenderableValue(value) {
    if (value instanceof globalThis.Element) {
        return {
            type: "html",
            value: value.outerHTML
        };
    }

    return value ?? null;
}

function deserializeRenderableValue(value) {
    if (value && typeof value === "object" && value.type === "html") {
        return value.value;
    }

    return value ?? null;
}

function replaceNodeById(node, targetId, replacement) {
    if (!node) {
        return node;
    }

    if (node.id === targetId) {
        return replacement;
    }

    if (node.type !== "split" || !Array.isArray(node.children)) {
        return node;
    }

    return {
        ...node,
        children: node.children.map((child) => replaceNodeById(child, targetId, replacement))
    };
}

export {
    LAYOUT_VERSION,
    ApaneLayout,
    ContentRegistry,
    Node,
    Registry,
    Stack,
    Tab,
    createApane,
    createId
};
