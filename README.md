# Apane

Framework-agnostic pane layout library for IDE-style workspaces.

## Install

```bash
npm install
```

## Develop

```bash
npm run dev
```

## Build

```bash
npm run build
```

## Usage

```js
import { createApane, Node, Stack, Tab } from "apane";
import "apane/style.css";

const pane = createApane(document.getElementById("app"), {
  minSize: 0.16,
  layout: new Node({
    id: "root",
    type: "stack",
    minSize: 0.2,
    stack: new Stack("main", [
      new Tab("welcome", "Welcome", "welcome")
    ])
  }),
  contents: {
    welcome: () => "<div>Hello</div>"
  }
});
```

`minSize` can be set globally in `createApane({ minSize })` and overridden per `Node` with `new Node({ ..., minSize: 0.2 })`.

`Tab` supports flexible icons:

```js
new Tab("welcome", "Welcome", "welcome", "/icons/file.svg", false, {
  closeIcon: document.createElement("span")
});
```

`icon` and `closeIcon` can be text, image URLs/paths, HTML markup strings, or DOM elements.

## Exports

- `createApane`
- `ApaneLayout`
- `Node`
- `Stack`
- `Tab`
- `getVersion`
