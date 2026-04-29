function lt() {
  return "1.0.0";
}
const z = /* @__PURE__ */ new Map();
function R(i, t) {
  if (t.innerHTML = "", !i?.root)
    return;
  const e = A(i.root, i);
  t.appendChild(e);
}
function A(i, t) {
  const e = document.createElement("section");
  return e.className = "pane", e.dataset.id = i.id, e.style.setProperty("--pane-size", String(i.size ?? 1)), t.focusedNodeId === i.id && e.classList.add("is-focused"), i.isSplit() ? (e.classList.add("pane--split", i.direction === "row" ? "pane--row" : "pane--column"), i.children.forEach((s, r) => {
    if (e.appendChild(A(s, t)), r < i.children.length - 1) {
      const n = document.createElement("div");
      n.className = "splitter", n.dataset.parentId = i.id, n.dataset.index = String(r), n.setAttribute("role", "separator"), n.setAttribute("aria-orientation", i.direction === "row" ? "vertical" : "horizontal"), e.appendChild(n);
    }
  }), e) : (e.classList.add("pane--stack"), e.dataset.stackId = i.stack.id, e.appendChild($(i, t)), e);
}
function $(i, t) {
  const e = i.stack, s = document.createElement("div");
  s.className = "stack";
  const r = document.createElement("div");
  r.className = "stack__header";
  const n = document.createElement("div");
  n.className = "tabs", n.dataset.stackId = e.id, e.tabs.forEach((a) => {
    const c = document.createElement("button");
    c.className = "tab", c.type = "button", c.dataset.tabId = a.id, c.dataset.stackId = e.id, c.draggable = !1, a.id === e.activeTabId && c.classList.add("is-active"), a.isDirty && c.classList.add("is-dirty");
    const h = x(a.icon, "tab__icon");
    h && c.appendChild(h);
    const l = document.createElement("span");
    if (l.className = "tab__title", l.textContent = a.title, c.appendChild(l), a.closable) {
      const d = document.createElement("span");
      if (d.className = "tab__close", d.dataset.closeTab = a.id, d.setAttribute("role", "button"), d.setAttribute("aria-label", `Close ${a.title}`), d.setAttribute("title", "Close"), a.isDirty) {
        const f = x(
          a.isDirtyIcon ?? X(),
          "tab__dirty-indicator"
        );
        f && (f.setAttribute("aria-hidden", "true"), d.appendChild(f));
      }
      const u = x(a.closeIcon ?? "x", "tab__close-icon");
      u && d.appendChild(u), c.appendChild(d);
    }
    n.appendChild(c);
  });
  const o = document.createElement("div");
  return o.className = "content", o.dataset.stackId = e.id, t.contentRegistry.render(e.getActiveTab(), o, {
    layout: t,
    node: i,
    stack: e
  }), r.appendChild(n), s.appendChild(r), s.appendChild(o), s;
}
function x(i, t) {
  if (i == null || i === !1)
    return null;
  const e = document.createElement("span");
  return e.className = t, i instanceof globalThis.Element ? (e.appendChild(i.cloneNode(!0)), M(e), e) : typeof i == "string" ? J(i) ? (Y(e, i, t), e) : B(i) ? (e.innerHTML = i, M(e), e) : (e.textContent = i === "x" ? "×" : i, e) : (e.textContent = String(i), e);
}
function B(i) {
  const t = i.trim();
  return t.startsWith("<") && t.endsWith(">");
}
function J(i) {
  const t = i.trim();
  return /^(https?:\/\/|data:|blob:|\/|\.\/|\.\.\/)/.test(t) || /\.(svg|png|jpg|jpeg|gif|webp|avif|ico)(\?.*)?(#.*)?$/i.test(t);
}
function X() {
  const i = document.createElement("span");
  return i.textContent = "•", i;
}
function Y(i, t, e) {
  if (G(t)) {
    i.dataset.iconSource = t, _(i, t, e);
    return;
  }
  i.appendChild(L(t, e));
}
function _(i, t, e) {
  H(t).then((s) => {
    if (i.dataset.iconSource === t) {
      if (s) {
        i.innerHTML = s, M(i);
        return;
      }
      i.replaceChildren(L(t, e));
    }
  }).catch(() => {
    i.dataset.iconSource === t && i.replaceChildren(L(t, e));
  });
}
function L(i, t) {
  const e = document.createElement("img");
  return e.className = `${t}-image`, e.src = i, e.alt = "", e.draggable = !1, e;
}
function H(i) {
  if (z.has(i))
    return z.get(i);
  const t = q(i).catch(() => null);
  return z.set(i, t), t;
}
async function q(i) {
  if (i.startsWith("data:image/svg+xml"))
    return F(i);
  const t = await fetch(i);
  if (!t.ok)
    return null;
  const e = await t.text();
  return O(e) ? e : null;
}
function F(i) {
  const [, t = ""] = i.split(",", 2), e = i.includes(";base64,");
  try {
    const s = e ? atob(t) : decodeURIComponent(t);
    return O(s) ? s : null;
  } catch {
    return null;
  }
}
function G(i) {
  const t = i.trim();
  return /^data:image\/svg\+xml/i.test(t) || /\.svg(\?.*)?(#.*)?$/i.test(t);
}
function O(i) {
  return typeof i == "string" && /<svg[\s>]/i.test(i);
}
function M(i) {
  i.querySelectorAll("svg, svg *").forEach((e) => {
    if (!(e instanceof globalThis.Element))
      return;
    const s = e.getAttribute("fill"), r = e.getAttribute("stroke");
    if (s && s.toLowerCase() !== "none" && e.setAttribute("fill", "currentColor"), r && r.toLowerCase() !== "none" && e.setAttribute("stroke", "currentColor"), e.hasAttribute("style")) {
      const o = (e.getAttribute("style") ?? "").replace(/fill\s*:\s*[^;]+;?/gi, "fill: currentColor;").replace(/stroke\s*:\s*[^;]+;?/gi, "stroke: currentColor;");
      e.setAttribute("style", o);
    }
  });
}
function U(i, t, e = {}) {
  const s = t.getBoundingClientRect(), r = (i.clientX - s.left) / s.width, n = (i.clientY - s.top) / s.height, o = 0.22, a = e.tabsElement ?? null;
  let c = "center";
  return V(i, a) ? { zone: c, rect: s } : (r <= o ? c = "left" : r >= 1 - o ? c = "right" : n <= o ? c = "top" : n >= 1 - o && (c = "bottom"), { zone: c, rect: s });
}
function j(i, t) {
  if (!t) return 0;
  const e = [...t.querySelectorAll(".tab")];
  if (e.length === 0) return 0;
  const s = e.find((a) => {
    const c = a.getBoundingClientRect();
    return i.clientX >= c.left && i.clientX <= c.right;
  });
  if (!s) return e.length;
  const r = s.getBoundingClientRect(), n = r.left + r.width / 2, o = e.indexOf(s);
  return i.clientX <= n ? o : o + 1;
}
function W(i, t) {
  if (!t)
    return 0;
  const e = t.querySelector(".tabs"), s = t.querySelector(".content");
  if (!e)
    return 0;
  if (s) {
    const r = s.getBoundingClientRect();
    if (i.clientY >= r.top && i.clientY <= r.bottom && i.clientX >= r.left && i.clientX <= r.right)
      return e.querySelectorAll(".tab").length;
  }
  return j(i, e);
}
function K(i, t) {
  if (!i)
    return null;
  const e = [...i.querySelectorAll(".tab")], s = i.getBoundingClientRect();
  if (e.length === 0)
    return {
      left: s.left + 6,
      top: s.top + 6,
      height: Math.max(0, s.height - 12)
    };
  const r = Math.max(0, Math.min(t, e.length));
  if (r === e.length) {
    const o = e[e.length - 1].getBoundingClientRect();
    return {
      left: o.right,
      top: o.top + 6,
      height: Math.max(0, o.height - 12)
    };
  }
  const n = e[r].getBoundingClientRect();
  return {
    left: n.left,
    top: n.top + 6,
    height: Math.max(0, n.height - 12)
  };
}
function V(i, t) {
  if (!t)
    return !1;
  const e = t.getBoundingClientRect();
  return i.clientX >= e.left && i.clientX <= e.right && i.clientY >= e.top && i.clientY <= e.bottom;
}
function Z(i, t) {
  const e = (s) => {
    const r = s.target.closest("[data-close-tab]");
    if (r) {
      s.stopPropagation(), t.closeTab(r.dataset.closeTab);
      return;
    }
    const n = s.target.closest(".tab");
    if (n) {
      t.activateTab(n.dataset.tabId);
      return;
    }
    const o = s.target.closest(".pane--stack");
    o && (t.focusedNodeId = o.dataset.id, t.render());
  };
  return i.addEventListener("click", e), () => {
    i.removeEventListener("click", e);
  };
}
function Q(i, t) {
  let e = null;
  const s = (o) => {
    const a = o.target.closest(".splitter");
    if (!a) return;
    const c = t.getNode(a.dataset.parentId), h = Number(a.dataset.index), l = c?.children[h], d = c?.children[h + 1];
    if (!c || !l || !d) return;
    const u = a.parentElement.getBoundingClientRect();
    e = {
      parent: c,
      left: l,
      right: d,
      index: h,
      isRow: c.direction === "row",
      size: c.direction === "row" ? u.width : u.height,
      startX: o.clientX,
      startY: o.clientY,
      leftSize: l.size,
      rightSize: d.size
    }, document.body.style.cursor = e.isRow ? "col-resize" : "row-resize", document.body.classList.add("apane-resizing"), o.preventDefault();
  }, r = (o) => {
    if (!e) return;
    const c = (e.isRow ? o.clientX - e.startX : o.clientY - e.startY) / Math.max(e.size, 1), h = e.leftSize + e.rightSize, l = e.isRow ? "row" : "column", d = Math.max(0, Math.min(t.getMinSizeForAxis(e.left, l), h)), u = Math.max(0, Math.min(t.getMinSizeForAxis(e.right, l), h));
    if (d + u >= h)
      return;
    let f = e.leftSize + c, m = e.rightSize - c;
    f < d && (f = d, m = h - d), m < u && (m = u, f = h - u), e.left.size = f / h, e.right.size = m / h, t.render();
  }, n = () => {
    e && (e = null, document.body.style.cursor = "", document.body.classList.remove("apane-resizing"), t.render());
  };
  return i.addEventListener("pointerdown", s), window.addEventListener("pointermove", r), window.addEventListener("pointerup", n), () => {
    i.removeEventListener("pointerdown", s), window.removeEventListener("pointermove", r), window.removeEventListener("pointerup", n);
  };
}
function tt(i, t) {
  const e = document.createElement("div");
  e.className = "ghost-preview hidden", document.body.appendChild(e);
  const s = document.createElement("div");
  s.className = "tab-drag-preview hidden", document.body.appendChild(s);
  const r = document.createElement("div");
  r.className = "tab-insert-marker hidden", document.body.appendChild(r);
  let n = null;
  const o = (l) => {
    if (l.target.closest("[data-close-tab]")) return;
    const d = l.target.closest(".tab");
    if (!d || l.button !== 0) return;
    const u = l.target.closest(".pane--stack"), f = u ? t.getNode(u.dataset.id) : null;
    f?.isStack() && (d.setPointerCapture?.(l.pointerId), l.preventDefault(), n = {
      tabId: d.dataset.tabId,
      sourceNodeId: f.id,
      pointerId: l.pointerId,
      originX: l.clientX,
      originY: l.clientY,
      offsetX: l.clientX - d.getBoundingClientRect().left,
      offsetY: l.clientY - d.getBoundingClientRect().top,
      active: !1,
      placement: "center",
      targetNodeId: f.id,
      insertIndex: f.stack.tabs.findIndex((m) => m.id === d.dataset.tabId),
      sourceTabElement: d
    });
  }, a = (l) => {
    if (!n) return;
    const d = Math.abs(l.clientX - n.originX) + Math.abs(l.clientY - n.originY);
    if (!n.active && d < 6) return;
    n.active || (n.active = !0, n.sourceTabElement?.classList.add("is-drag-source"), it(s, n.sourceTabElement)), document.body.classList.add("apane-dragging"), st(s, l.clientX - n.offsetX, l.clientY - n.offsetY);
    const u = document.elementFromPoint(l.clientX, l.clientY)?.closest(".pane--stack");
    if (!u) {
      P(e, r);
      return;
    }
    const f = t.getNode(u.dataset.id);
    if (!f?.isStack()) return;
    const m = u.querySelector(".tabs"), E = u.querySelector(".stack"), { zone: I, rect: b } = U(l, u, {
      tabsElement: m
    }), S = I;
    n.targetNodeId = f.id, n.placement = S, S === "center" ? (n.insertIndex = W(l, E), rt(r, m, n.insertIndex), e.className = "ghost-preview hidden") : (n.insertIndex = void 0, r.className = "tab-insert-marker hidden", r.style.left = "", r.style.top = "", r.style.height = "", e.className = `ghost-preview ${S}`, e.style.left = `${b.left}px`, e.style.top = `${b.top}px`, e.style.width = `${b.width}px`, e.style.height = `${b.height}px`);
  }, c = (l) => {
    if (!n) return;
    const d = n.active, u = n.sourceNodeId, f = n.targetNodeId, m = n.placement, E = n.insertIndex, I = n.tabId, b = n.sourceTabElement, S = n.pointerId;
    n = null, nt(e, s, r), document.body.classList.remove("apane-dragging"), b?.classList.remove("is-drag-source"), b?.releasePointerCapture?.(S), !(!d || !f) && t.moveTab(I ?? et(t, u), f, {
      placement: m,
      index: E
    });
  }, h = () => {
    i.removeEventListener("pointerdown", o), window.removeEventListener("pointermove", a), window.removeEventListener("pointerup", c), window.removeEventListener("pointercancel", c), e.remove(), s.remove(), r.remove();
  };
  return i.addEventListener("pointerdown", o), window.addEventListener("pointermove", a), window.addEventListener("pointerup", c), window.addEventListener("pointercancel", c), h;
}
function et(i, t) {
  const e = i.getNode(t);
  return e?.stack?.activeTabId ?? e?.stack?.tabs[0]?.id ?? null;
}
function it(i, t) {
  t && (i.innerHTML = t.innerHTML, i.className = "tab-drag-preview", t.classList.contains("is-dirty") && i.classList.add("is-dirty"), i.style.width = `${t.offsetWidth}px`, i.style.height = `${t.offsetHeight}px`);
}
function st(i, t, e) {
  i.style.left = `${t}px`, i.style.top = `${e}px`;
}
function nt(i, t, e) {
  P(i, e), t.className = "tab-drag-preview hidden", t.innerHTML = "", t.style.left = "", t.style.top = "", t.style.width = "", t.style.height = "";
}
function P(i, t) {
  i.className = "ghost-preview hidden", i.style.left = "", i.style.top = "", i.style.width = "", i.style.height = "", t.className = "tab-insert-marker hidden", t.style.left = "", t.style.top = "", t.style.height = "";
}
function rt(i, t, e) {
  const s = K(t, e);
  if (!s) {
    i.className = "tab-insert-marker hidden";
    return;
  }
  i.className = "tab-insert-marker", i.style.left = `${s.left}px`, i.style.top = `${s.top}px`, i.style.height = `${s.height}px`;
}
const v = 2;
function g(i = "apane") {
  return globalThis.crypto?.randomUUID ? `${i}-${globalThis.crypto.randomUUID()}` : `${i}-${Math.random().toString(36).slice(2, 10)}`;
}
class T {
  constructor(t, e, s, r = null, n = !1, o = {}) {
    if (!t) throw new Error("Tab: id is required");
    if (!e) throw new Error("Tab: title is required");
    const a = typeof o == "object" && o !== null ? o : {};
    this.id = t, this.title = e, this.contentKey = typeof s == "string" && s.length > 0 ? s : t, this.icon = r, this.isDirty = !!n, this.closable = a.closable ?? !0, this.closeIcon = a.closeIcon ?? null, this.isDirtyIcon = a.isDirtyIcon ?? null, this.meta = a.meta ?? {};
  }
  clone() {
    return new T(
      this.id,
      this.title,
      this.contentKey,
      y(this.icon),
      this.isDirty,
      {
        closable: this.closable,
        closeIcon: y(this.closeIcon),
        isDirtyIcon: y(this.isDirtyIcon),
        meta: { ...this.meta }
      }
    );
  }
  toJSON() {
    return {
      id: this.id,
      title: this.title,
      contentKey: this.contentKey,
      icon: C(this.icon),
      isDirty: this.isDirty,
      closable: this.closable,
      closeIcon: C(this.closeIcon),
      isDirtyIcon: C(this.isDirtyIcon),
      meta: this.meta
    };
  }
  static fromJSON(t) {
    return new T(
      t.id,
      t.title,
      t.contentKey,
      N(t.icon ?? null),
      t.isDirty ?? !1,
      {
        closable: t.closable ?? !0,
        closeIcon: N(t.closeIcon ?? null),
        isDirtyIcon: N(t.isDirtyIcon ?? null),
        meta: t.meta ?? {}
      }
    );
  }
}
class k {
  constructor(t, e = [], s = {}) {
    if (!t) throw new Error("Stack: id is required");
    this.id = t, this.tabs = e, this.activeTabId = s.activeTabId ?? e[0]?.id ?? null, this.meta = s.meta ?? {}, this.acceptsDrop = s.acceptsDrop ?? !0;
  }
  getActiveTab() {
    return this.tabs.find((t) => t.id === this.activeTabId) ?? this.tabs[0] ?? null;
  }
  hasTab(t) {
    return this.tabs.some((e) => e.id === t);
  }
  setActiveTab(t) {
    this.hasTab(t) && (this.activeTabId = t);
  }
  addTab(t, e = {}) {
    const s = typeof e.index == "number" ? Math.max(0, Math.min(e.index, this.tabs.length)) : this.tabs.length;
    this.tabs.splice(s, 0, t), e.activate ?? !0 ? this.activeTabId = t.id : this.activeTabId || (this.activeTabId = this.tabs[0]?.id ?? null);
  }
  removeTab(t) {
    const e = this.tabs.findIndex((r) => r.id === t);
    if (e === -1) return null;
    const [s] = this.tabs.splice(e, 1);
    return this.activeTabId === t && (this.activeTabId = this.tabs[Math.max(0, e - 1)]?.id ?? this.tabs[0]?.id ?? null), s;
  }
  moveTab(t, e) {
    const s = this.tabs.findIndex((o) => o.id === t);
    if (s === -1) return !1;
    const r = Math.max(0, Math.min(e, this.tabs.length - 1)), [n] = this.tabs.splice(s, 1);
    return this.tabs.splice(r, 0, n), this.activeTabId = n.id, !0;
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
      tabs: this.tabs.map((t) => t.toJSON())
    };
  }
  static fromJSON(t) {
    return new k(
      t.id,
      (t.tabs ?? []).map((e) => T.fromJSON(e)),
      {
        activeTabId: t.activeTabId ?? null,
        acceptsDrop: t.acceptsDrop ?? !0,
        meta: t.meta ?? {}
      }
    );
  }
}
class p {
  constructor({
    id: t,
    type: e,
    direction: s = null,
    children: r = [],
    stack: n = null,
    size: o = 1,
    weight: a,
    minSize: c = 0.12,
    meta: h = {}
  }) {
    if (!t) throw new Error("Node: id is required");
    if (e !== "split" && e !== "stack")
      throw new Error(`Node: unsupported type "${e}"`);
    if (this.id = t, this.type = e, this.parent = null, this.size = typeof o == "number" ? o : typeof a == "number" ? a : 1, this.minSize = w(c, 0.12), this.meta = h, e === "split") {
      if (s !== "row" && s !== "column")
        throw new Error("Split node must have direction: row or column");
      this.direction = s, this.children = r, this.stack = null;
    } else {
      if (!(n instanceof k))
        throw new Error("Stack node must provide a Stack instance");
      this.stack = n, this.children = [], this.direction = null;
    }
  }
  get weight() {
    return this.size;
  }
  set weight(t) {
    this.size = t;
  }
  isSplit() {
    return this.type === "split";
  }
  isStack() {
    return this.type === "stack";
  }
  toJSON() {
    const t = {
      id: this.id,
      type: this.type,
      size: this.size,
      minSize: this.minSize,
      meta: this.meta
    };
    return this.isSplit() ? {
      ...t,
      direction: this.direction,
      children: this.children.map((e) => e.toJSON())
    } : {
      ...t,
      stack: this.stack.toJSON()
    };
  }
  static fromJSON(t) {
    return t.type === "split" ? new p({
      id: t.id,
      type: "split",
      direction: t.direction,
      size: t.size ?? t.weight ?? 1,
      minSize: t.minSize ?? 0.12,
      meta: t.meta ?? {},
      children: (t.children ?? []).map((e) => p.fromJSON(e))
    }) : new p({
      id: t.id,
      type: "stack",
      size: t.size ?? t.weight ?? 1,
      minSize: t.minSize ?? 0.12,
      meta: t.meta ?? {},
      stack: k.fromJSON(t.stack ?? { id: g("stack"), tabs: [] })
    });
  }
}
class ot {
  constructor() {
    this.clear();
  }
  clear() {
    this.nodes = /* @__PURE__ */ new Map(), this.stacks = /* @__PURE__ */ new Map(), this.tabs = /* @__PURE__ */ new Map();
  }
  registerNode(t) {
    this.nodes.set(t.id, t);
  }
  registerStack(t, e) {
    this.stacks.set(t.id, { stack: t, node: e });
  }
  registerTab(t, e) {
    this.tabs.set(t.id, { tab: t, node: e });
  }
  getNode(t) {
    return this.nodes.get(t) ?? null;
  }
  getStackEntry(t) {
    return this.stacks.get(t) ?? null;
  }
  getTabEntry(t) {
    return this.tabs.get(t) ?? null;
  }
}
class at {
  constructor() {
    this.listeners = /* @__PURE__ */ new Map();
  }
  on(t, e) {
    if (typeof e != "function")
      throw new Error("Event listener must be a function");
    return this.listeners.has(t) || this.listeners.set(t, /* @__PURE__ */ new Set()), this.listeners.get(t).add(e), () => this.off(t, e);
  }
  once(t, e) {
    const s = this.on(t, (r) => {
      s(), e(r);
    });
    return s;
  }
  off(t, e) {
    const s = this.listeners.get(t);
    if (!s) return !1;
    const r = s.delete(e);
    return s.size === 0 && this.listeners.delete(t), r;
  }
  emit(t, e) {
    const s = this.listeners.get(t), r = this.listeners.get("*");
    [s, r].filter(Boolean).forEach((n) => {
      [...n].forEach((o) => {
        o(e);
      });
    });
  }
}
class ct {
  constructor() {
    this.map = /* @__PURE__ */ new Map();
  }
  register(t, e) {
    if (typeof e != "function")
      throw new Error("Content renderer must be a function");
    this.map.set(t, e);
  }
  registerMany(t = {}) {
    Object.entries(t).forEach(([e, s]) => this.register(e, s));
  }
  render(t, e, s) {
    if (e.innerHTML = "", !t)
      return;
    const r = this.map.get(t.contentKey) ?? this.map.get(t.id);
    if (!r) {
      console.warn(`Apane: no renderer registered for "${t.contentKey}"`, {
        tabId: t.id,
        title: t.title
      });
      return;
    }
    const n = r({
      tab: t,
      container: e,
      layout: s.layout,
      stack: s.stack,
      node: s.node
    });
    typeof n == "string" ? e.innerHTML = n : n instanceof NodeList || Array.isArray(n) ? n.forEach((o) => {
      o instanceof globalThis.Node && e.appendChild(o);
    }) : n instanceof globalThis.Node && e.appendChild(n);
  }
}
class D {
  constructor(t, e, s = {}) {
    if (!(t instanceof HTMLElement))
      throw new Error("ApaneLayout: rootElement must be a DOM HTMLElement");
    this.rootElement = t, this.options = {
      minSize: w(s.minSize, 0.12),
      className: "",
      ...s
    }, this.options.minSize = w(this.options.minSize, 0.12), this.globalTabParams = { ...s.globalTabParams ?? {} }, this.root = e instanceof p ? e : p.fromJSON(e), this.registry = new ot(), this.contentRegistry = new ct(), this.events = new at(), this.focusedNodeId = null, this.cleanup = [], this.state = {
      isDragging: !1
    }, this.rootElement.classList.add("apane-root"), this.options.className && this.rootElement.classList.add(this.options.className), s.contents && this.registerContents(s.contents), this.normalize(), this.applyGlobalParams(), this.render(), this._attach();
  }
  _attach() {
    this.cleanup = [
      Z(this.rootElement, this),
      Q(this.rootElement, this),
      tt(this.rootElement, this)
    ].filter(Boolean);
  }
  _rebuild() {
    this.registry.clear();
    const t = (e, s = null) => {
      if (e.parent = s, this.registry.registerNode(e), e.isStack()) {
        this.registry.registerStack(e.stack, e), e.stack.tabs.forEach((r) => this.registry.registerTab(r, e));
        return;
      }
      e.children.forEach((r) => t(r, e));
    };
    this.root && t(this.root);
  }
  registerContent(t, e) {
    return this.contentRegistry.register(t, e), this.render(), this.emit("content:register", {
      type: "content:register",
      key: t,
      layout: this
    }), this;
  }
  registerContents(t) {
    return this.contentRegistry.registerMany(t), this.render(), this;
  }
  setLayout(t) {
    const e = this.root;
    return this.root = t instanceof p ? t : p.fromJSON(t), this.normalize(), this.applyGlobalParams(), this.render(), this.emit("layout:set", {
      type: "layout:set",
      layout: this,
      root: this.root,
      previousRoot: e
    }), this;
  }
  updateLayout(t) {
    if (typeof t != "function")
      throw new Error("updateLayout: updater must be a function");
    const e = t(this.root, this);
    return e && (this.root = e), this.normalize(), this.applyGlobalParams(), this.render(), this.emit("layout:update", {
      type: "layout:update",
      layout: this,
      root: this.root
    }), this;
  }
  getNode(t) {
    return this.registry.getNode(t);
  }
  getNodes() {
    return [...this.registry.nodes.values()];
  }
  getStack(t) {
    return this.registry.getStackEntry(t)?.stack ?? null;
  }
  getStacks() {
    return [...this.registry.stacks.values()].map(({ stack: t }) => t);
  }
  getTab(t) {
    return this.registry.getTabEntry(t)?.tab ?? null;
  }
  getTabs() {
    return [...this.registry.tabs.values()].map(({ tab: t }) => t);
  }
  activateTab(t) {
    const e = this.registry.getTabEntry(t);
    if (!e) return !1;
    const s = e.node.stack.activeTabId;
    return e.node.stack.setActiveTab(t), this.focusedNodeId = e.node.id, this.render(), this.emit("tab:activate", {
      type: "tab:activate",
      layout: this,
      tab: e.tab,
      tabId: t,
      node: e.node,
      stack: e.node.stack,
      previousTabId: s
    }), !0;
  }
  addTab(t, e, s = {}) {
    const r = this.registry.getStackEntry(t);
    if (!r) return !1;
    const n = e instanceof T ? e : T.fromJSON(e);
    return this._applyGlobalParamsToTab(n), r.stack.addTab(n, s), this.normalize(), this.render(), this.emit("tab:add", {
      type: "tab:add",
      layout: this,
      tab: n,
      stack: r.stack,
      node: r.node,
      index: r.stack.tabs.indexOf(n)
    }), this.emit("stack:change", {
      type: "stack:change",
      layout: this,
      stack: r.stack,
      node: r.node,
      reason: "tab:add"
    }), !0;
  }
  insertTab(t, e, s, r = {}) {
    return this.addTab(t, e, {
      ...r,
      index: s
    });
  }
  setGlobalParam(t, e) {
    if (typeof t != "string" || t.length === 0)
      throw new Error("setGlobalParam: paramName must be a non-empty string");
    return e === void 0 ? delete this.globalTabParams[t] : this.globalTabParams[t] = y(e), this.applyGlobalParams(), this.render(), this.emit("global:param", {
      type: "global:param",
      layout: this,
      paramName: t,
      value: this.globalTabParams[t]
    }), this;
  }
  applyGlobalParams() {
    return this.registry.tabs.forEach(({ tab: t }) => {
      this._applyGlobalParamsToTab(t);
    }), this;
  }
  closeTab(t) {
    const e = this.registry.getTabEntry(t);
    if (!e) return !1;
    const s = e.node.stack.removeTab(t), r = e.node.stack, n = e.node;
    return this.normalize(), this.render(), this.emit("tab:close", {
      type: "tab:close",
      layout: this,
      tab: s,
      tabId: t,
      stack: r,
      node: n
    }), this.emit("stack:change", {
      type: "stack:change",
      layout: this,
      stack: r,
      node: n,
      reason: "tab:close"
    }), !0;
  }
  closeTabs(t = []) {
    return t.map((e) => this.closeTab(e)).every(Boolean);
  }
  updateTab(t, e = {}) {
    const s = this.registry.getTabEntry(t);
    if (!s) return !1;
    const r = s.tab.clone(), n = typeof e == "function" ? e(s.tab, this) : e;
    return !n || typeof n != "object" ? !1 : (Object.entries(n).forEach(([o, a]) => {
      s.tab[o] = o === "icon" || o === "closeIcon" || o === "isDirtyIcon" ? y(a) : a;
    }), this.render(), this.emit("tab:update", {
      type: "tab:update",
      layout: this,
      tab: s.tab,
      tabId: t,
      previous: r,
      patch: n,
      stack: s.node.stack,
      node: s.node
    }), !0);
  }
  setTabTitle(t, e) {
    return this.updateTab(t, { title: e });
  }
  setTabIcon(t, e) {
    return this.updateTab(t, { icon: e });
  }
  setTabCloseIcon(t, e) {
    return this.updateTab(t, { closeIcon: e });
  }
  setTabDirtyIcon(t, e) {
    return this.updateTab(t, { isDirtyIcon: e });
  }
  setTabDirty(t, e = !0) {
    return this.updateTab(t, { isDirty: !!e });
  }
  toggleTabDirty(t) {
    const e = this.getTab(t);
    return e ? this.setTabDirty(t, !e.isDirty) : !1;
  }
  setTabClosable(t, e = !0) {
    return this.updateTab(t, { closable: !!e });
  }
  toggleTabClosable(t) {
    const e = this.getTab(t);
    return e ? this.setTabClosable(t, !e.closable) : !1;
  }
  setStackActiveTab(t, e) {
    const s = this.registry.getStackEntry(t);
    return s ? (s.stack.setActiveTab(e), this.focusedNodeId = s.node.id, this.render(), this.emit("stack:change", {
      type: "stack:change",
      layout: this,
      stack: s.stack,
      node: s.node,
      reason: "stack:activate"
    }), this.emit("tab:activate", {
      type: "tab:activate",
      layout: this,
      tab: this.getTab(e),
      tabId: e,
      node: s.node,
      stack: s.stack
    }), !0) : !1;
  }
  moveTab(t, e, s = {}) {
    const r = this.registry.getTabEntry(t), n = this.registry.getNode(e);
    if (!r || !n || !n.isStack())
      return !1;
    const o = s.placement ?? "center", a = r.node, c = a.stack.tabs.findIndex((l) => l.id === t), h = a.stack.removeTab(t);
    if (!h)
      return !1;
    if (o === "center") {
      const l = n.stack;
      let d = typeof s.index == "number" ? s.index : l.tabs.length;
      a.id === n.id && (d = Math.max(0, Math.min(d, l.tabs.length)), c !== -1 && d > c && (d -= 1)), l.addTab(h, { index: d, activate: !0 });
    } else {
      if (a.id === n.id && a.stack.isEmpty())
        return a.stack.addTab(h, { activate: !0 }), !1;
      this._splitNodeWithTab(n, h, o);
    }
    return this.focusedNodeId = e, this.normalize(), this.render(), this.emit("tab:move", {
      type: "tab:move",
      layout: this,
      tab: h,
      tabId: t,
      sourceNode: a,
      targetNode: n,
      placement: o,
      index: s.index
    }), this.emit("stack:change", {
      type: "stack:change",
      layout: this,
      stack: a.stack,
      node: a,
      reason: "tab:move:source"
    }), this.emit("stack:change", {
      type: "stack:change",
      layout: this,
      stack: n.stack,
      node: n,
      reason: "tab:move:target"
    }), !0;
  }
  _splitNodeWithTab(t, e, s) {
    const r = s === "left" || s === "right" ? "row" : "column", n = t.parent, o = new p({
      id: g("node"),
      type: "stack",
      size: 0.5,
      minSize: t.minSize ?? this.options.minSize,
      stack: new k(g("stack"), [e], {
        activeTabId: e.id
      })
    }), a = s === "left" || s === "top", c = t.size || 1;
    if (t.parent && t.parent.isSplit() && t.parent.direction === r) {
      o.parent = t.parent, o.size = c / 2, t.size = c / 2;
      const u = t.parent.children, f = u.indexOf(t), m = a ? f : f + 1;
      u.splice(m, 0, o), this._normalizeSizes(u);
      return;
    }
    const h = new p({
      id: g("split"),
      type: "split",
      direction: r,
      size: c,
      minSize: t.minSize ?? this.options.minSize,
      children: a ? [o, t] : [t, o]
    });
    if (o.parent = h, t.parent = h, o.size = 0.5, t.size = 0.5, !n || this.root === t) {
      this.root = h;
      return;
    }
    const l = n, d = l.children.indexOf(t);
    l.children.splice(d, 1, h), h.parent = l;
  }
  normalize() {
    const t = (e, s = !1) => e ? e.isStack() ? !s && e.stack.isEmpty() ? null : (!e.stack.activeTabId && e.stack.tabs.length > 0 && (e.stack.activeTabId = e.stack.tabs[0].id), e) : (e.children = e.children.map((r) => t(r, !1)).filter(Boolean), e.children.length === 0 ? s ? new p({
      id: g("root"),
      type: "stack",
      stack: new k(g("stack"), [])
    }) : null : !s && e.children.length === 1 ? e.children[0] : (this._normalizeSizes(e.children), e)) : null;
    return this.root = t(this.root, !0), this._rebuild(), this;
  }
  _normalizeSizes(t) {
    const e = 1 / Math.max(t.length, 1), s = t.reduce((r, n) => r + (Number.isFinite(n.size) ? n.size : e), 0);
    if (s <= 0) {
      t.forEach((r) => {
        r.size = e;
      });
      return;
    }
    t.forEach((r) => {
      r.size = (Number.isFinite(r.size) ? r.size : e) / s;
    });
  }
  getMinSizeForAxis(t, e) {
    if (!t)
      return this.options.minSize;
    if (!t.isSplit())
      return w(t.minSize, this.options.minSize);
    const s = w(t.minSize, this.options.minSize), r = t.children.map((o) => this.getMinSizeForAxis(o, e));
    if (r.length === 0)
      return s;
    const n = t.direction === e ? r.reduce((o, a) => o + a, 0) : Math.max(...r);
    return Math.max(s, Math.min(n, 1));
  }
  serialize() {
    return JSON.stringify(this.toJSON(), null, 2);
  }
  toJSON() {
    return {
      version: v,
      root: this.root.toJSON()
    };
  }
  render() {
    return this.normalize(), this.emit("render:before", {
      type: "render:before",
      layout: this,
      root: this.root
    }), R(this, this.rootElement), this.emit("render", {
      type: "render",
      layout: this,
      root: this.root
    }), this;
  }
  _applyGlobalParamsToTab(t) {
    Object.entries(this.globalTabParams).forEach(([e, s]) => {
      t[e] = y(s);
    });
  }
  on(t, e) {
    return this.events.on(t, e);
  }
  once(t, e) {
    return this.events.once(t, e);
  }
  off(t, e) {
    return this.events.off(t, e);
  }
  emit(t, e) {
    return this.events.emit(t, e), this;
  }
  destroy() {
    this.cleanup.forEach((t) => {
      typeof t == "function" && t();
    }), this.cleanup = [], this.rootElement.innerHTML = "";
  }
  static fromJSON(t, e, s = {}) {
    const r = typeof e == "string" ? JSON.parse(e) : e;
    if (!r || r.version !== v)
      throw new Error(`Unsupported layout version. Expected ${v}.`);
    return new D(t, p.fromJSON(r.root), s);
  }
}
function dt(i, t = {}) {
  if (!t.layout)
    throw new Error("createApane: config.layout is required");
  return new D(i, t.layout, t);
}
function w(i, t) {
  return Number.isFinite(i) ? Math.max(0, Math.min(i, 1)) : t;
}
function y(i) {
  return i instanceof globalThis.Element ? i.cloneNode(!0) : i && typeof i == "object" ? { ...i } : i;
}
function C(i) {
  return i instanceof globalThis.Element ? {
    type: "html",
    value: i.outerHTML
  } : i ?? null;
}
function N(i) {
  return i && typeof i == "object" && i.type === "html" ? i.value : i ?? null;
}
export {
  D as ApaneLayout,
  p as Node,
  k as Stack,
  T as Tab,
  dt as createApane,
  lt as getVersion
};
