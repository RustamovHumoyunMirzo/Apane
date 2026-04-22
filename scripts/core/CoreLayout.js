/* Test layout
{
  "root": {
    "id": "root",
    "type": "split",
    "direction": "row",
    "weight": 1,
    "children": [
      {
        "id": "editor",
        "type": "stack",
        "weight": 1,
        "stack": {
          "id": "editor-stack",
          "activeTabId": "tab1",
          "tabs": [
            { "id": "tab1", "title": "index.js" },
            { "id": "tab2", "title": "app.js" }
          ]
        }
      }
    ]
  }
}
*/

import { renderLayout } from "./Renderer.js";
import { attachDragAndDrop, attachEvents, attachResize } from "./Events.js";

class ApaneLayout {
    constructor(element, root) {
        if (!(element instanceof HTMLElement)) {
            throw new Error("ApaneLayout: rootElement must be a DOM HTMLElement");
        }

        this.rootElement = element;
        this.root = root;
        this.registry = new Registry();
        this.focusedNodeId = null;
        this.contentRegistry = new ContentRegistry();

        this.normalize();
        this._rebuild();

        renderLayout(this, this.rootElement);
        attachEvents(this.rootElement, this);
        attachResize(this.rootElement, this);
        attachDragAndDrop(this.rootElement, this);
    }

    _rebuild() {
        this.registry.clear();

        if (!this.root) return;

        this._indexNode(this.root, null);
    }

    _indexNode(node, parent) {
        if (!node) return;

        node.parent = parent;
        this.registry.registerNode(node);

        if (node.isStack()) {
            this.registry.registerStack(node.stack);

            node.stack.tabs.forEach(tab => {
                this.registry.registerTab(tab);
            });
        }

        if (node.isSplit() && node.children) {
            node.children.forEach(child => {
                this._indexNode(child, node);
            });
        }
    }

    serialize() {
        return JSON.stringify({
            version: 1,
            root: this._serializeNode(this.root)
        }, null, 2);
    }

    _serializeNode(node) {
        const base = {
            id: node.id,
            type: node.type,
            weight: node.weight
        };

        if (node.isSplit()) {
            return {
                ...base,
                direction: node.direction,
                children: node.children.map(c => this._serializeNode(c))
            };
        }

        return {
            ...base,
            stack: {
                id: node.stack.id,
                activeTabId: node.stack.activeTabId,
                tabs: node.stack.tabs.map(t => ({
                    id: t.id,
                    title: t.title,
                    icon: t.icon,
                    isDirty: t.isDirty
                }))
            }
        };
    }

    static fromJSON(json) {
        const data = typeof json === "string" ? JSON.parse(json) : json;

        if (data.version !== 1) {
            throw new Error("Unsupported layout version");
        }

        const root = this._deserializeNode(data.root);
        return new ApaneLayout(root);
    }

    static _deserializeNode(data) {
        if (data.type === "split") {
            const node = new Node({
                id: data.id,
                type: "split",
                direction: data.direction,
                weight: data.weight
            });

            node.children = data.children.map(child => {
                const c = this._deserializeNode(child);
                c.parent = node;
                return c;
            });

            return node;
        }

        const stack = new Stack(
            data.stack.id,
            data.stack.tabs.map(t => new Tab(
                t.id,
                t.title,
                t.icon,
                t.isDirty
            ))
        );

        stack.activeTabId = data.stack.activeTabId;

        return new Node({
            id: data.id,
            type: "stack",
            weight: data.weight,
            stack
        });
    }

    normalize() {
        this.root = this._cleanNode(this.root);

        if (!this.root) {
            this.root = new Node({
                id: "root-fallback",
                type: "stack",
                stack: new Stack("fallback", [])
            });
        }

        this._rebuild();
    }

    _cleanNode(node) {
        if (!node) return null;

        if (node.isStack()) {
            if (node.stack.tabs.length === 0) {
                return null;
            }
            return node;
        }

        node.children = node.children
            .map(child => this._cleanNode(child))
            .filter(Boolean);

        if (node.children.length === 0) {
            return null;
        }

        if (node.children.length === 1) {
            return node.children[0];
        }

        this._normalizeWeights(node.children);

        return node;
    }

    _normalizeWeights(children) {
        const total = children.reduce((s, c) => s + (c.weight ?? 1), 0);

        if (total === 0) return;

        children.forEach(c => {
            c.weight = (c.weight ?? 1) / total;
        });
    }
}

class Node {
    constructor({ id, type, direction = null, children = [], stack = null, weight = 1 }) {
        this.id = id;
        this.type = type;
        this.weight = weight;
        this.parent = null;

        if (type === "split") {
            this.direction = direction;
            this.children = children;
            this.stack = null;

            if (!direction) {
                throw new Error("Split node must have direction");
            }
        }

        if (type === "stack") {
            this.stack = stack;
            this.children = [];
            this.direction = null;

            if (!stack) {
                throw new Error("Stack node must have a stack");
            }
        }
    }

    isSplit() {
        return this.type === "split";
    }

    isStack() {
        return this.type === "stack";
    }
}

class Stack {
    constructor(id, tabs = []) {
        this.id = id;
        this.tabs = tabs;
        this.activeTabId = tabs[0]?.id || null;
    }

    addTab(tab) {
        this.tabs.push(tab);
        this.activeTabId = tab.id;
    }

    removeTab(tabId) {
        this.tabs = this.tabs.filter(t => t.id !== tabId);

        if (this.activeTabId === tabId) {
            this.activeTabId = this.tabs[0]?.id || null;
        }
    }

    isEmpty() {
        return this.tabs.length === 0;
    }

    moveTab(tabId, toIndex) {
        const fromIndex = this.tabs.findIndex(t => t.id === tabId);
        if (fromIndex === -1) return;

        const [tab] = this.tabs.splice(fromIndex, 1);
        this.tabs.splice(toIndex, 0, tab);
    }
}

class Tab {
    constructor(id, title, contentKey, icon = null, isDirty = false) {
        this.id = id;
        this.title = title;
        this.contentKey = contentKey;
        this.icon = icon;
        this.isDirty = isDirty;
    }
}

class Registry {
    constructor() {
        this.nodes = new Map();
        this.stacks = new Map();
        this.tabs = new Map();
    }

    clear() {
        this.nodes.clear();
        this.stacks.clear();
        this.tabs.clear();
    }

    registerNode(node) {
        this.nodes.set(node.id, node);
    }

    registerStack(stack) {
        this.stacks.set(stack.id, stack);
    }

    registerTab(tab) {
        this.tabs.set(tab.id, tab);
    }

    getNode(id) {
        return this.nodes.get(id);
    }
}

class ContentRegistry {
    constructor() {
        this.map = new Map();
    }

    register(key, renderer) {
        this.map.set(key, renderer);
    }

    render(key, container) {
        const fn = this.map.get(key);
        if (!fn) {
            container.textContent = "No content registered: " + key;
            return;
        }

        fn(container);
    }
}

export {
    ApaneLayout,
    Node,
    Tab,
    Stack
};