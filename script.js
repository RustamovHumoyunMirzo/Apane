import { getVersion, ApaneLayout, Node, Tab, Stack } from "./scripts/index.js";

console.log(getVersion());

const root = document.getElementById("apaneRoot");
const layout = new ApaneLayout(root,
    new Node({
        id: "root",
        type: "split",
        direction: "row",
        children: [

            // ===== LEFT SIDEBAR =====
            new Node({
                id: "sidebar",
                type: "stack",
                weight: 0.2,
                stack: new Stack("sidebar-stack", [
                    new Tab("explorer", "Explorer"),
                    new Tab("search", "Search"),
                    new Tab("git", "Source Control", true)
                ])
            }),

            // ===== MAIN AREA =====
            new Node({
                id: "main",
                type: "split",
                direction: "column",
                weight: 0.6,
                children: [

                    // ===== EDITOR GRID =====
                    new Node({
                        id: "editor-grid",
                        type: "split",
                        direction: "row",
                        weight: 0.7,
                        children: [

                            // LEFT EDITOR GROUP
                            new Node({
                                id: "editor-left",
                                type: "split",
                                direction: "column",
                                weight: 0.5,
                                children: [
                                    new Node({
                                        id: "editor-a",
                                        type: "stack",
                                        weight: 0.6,
                                        stack: new Stack("editor-a-stack", [
                                            new Tab("a1", "index.js"),
                                            new Tab("a2", "app.js", true)
                                        ])
                                    }),
                                    new Node({
                                        id: "editor-b",
                                        type: "stack",
                                        weight: 0.4,
                                        stack: new Stack("editor-b-stack", [
                                            new Tab("b1", "styles.css"),
                                            new Tab("b2", "theme.css")
                                        ])
                                    })
                                ]
                            }),

                            // RIGHT EDITOR GROUP
                            new Node({
                                id: "editor-right",
                                type: "split",
                                direction: "column",
                                weight: 0.5,
                                children: [
                                    new Node({
                                        id: "editor-c",
                                        type: "stack",
                                        weight: 0.5,
                                        stack: new Stack("editor-c-stack", [
                                            new Tab("c1", "README.md"),
                                            new Tab("c2", "docs.md")
                                        ])
                                    }),
                                    new Node({
                                        id: "editor-d",
                                        type: "split",
                                        direction: "row",
                                        weight: 0.5,
                                        children: [
                                            new Node({
                                                id: "editor-d1",
                                                type: "stack",
                                                weight: 0.5,
                                                stack: new Stack("editor-d1-stack", [
                                                    new Tab("d1", "config.json")
                                                ])
                                            }),
                                            new Node({
                                                id: "editor-d2",
                                                type: "stack",
                                                weight: 0.5,
                                                stack: new Stack("editor-d2-stack", [
                                                    new Tab("d2", "package.json")
                                                ])
                                            })
                                        ]
                                    })
                                ]
                            })
                        ]
                    }),

                    // ===== BOTTOM PANEL =====
                    new Node({
                        id: "bottom",
                        type: "split",
                        direction: "row",
                        weight: 0.3,
                        children: [
                            new Node({
                                id: "terminal",
                                type: "stack",
                                weight: 0.5,
                                stack: new Stack("terminal-stack", [
                                    new Tab("t1", "Terminal 1"),
                                    new Tab("t2", "Terminal 2")
                                ])
                            }),
                            new Node({
                                id: "problems",
                                type: "stack",
                                weight: 0.3,
                                stack: new Stack("problems-stack", [
                                    new Tab("p1", "Problems")
                                ])
                            }),
                            new Node({
                                id: "output",
                                type: "stack",
                                weight: 0.2,
                                stack: new Stack("output-stack", [
                                    new Tab("o1", "Output")
                                ])
                            })
                        ]
                    })
                ]
            }),

            // ===== RIGHT PANEL =====
            new Node({
                id: "rightbar",
                type: "split",
                direction: "column",
                weight: 0.2,
                children: [
                    new Node({
                        id: "outline",
                        type: "stack",
                        weight: 0.5,
                        stack: new Stack("outline-stack", [
                            new Tab("outline1", "Outline")
                        ])
                    }),
                    new Node({
                        id: "debug",
                        type: "stack",
                        weight: 0.5,
                        stack: new Stack("debug-stack", [
                            new Tab("debug1", "Debug Console")
                        ])
                    })
                ]
            })
        ]
    })
);