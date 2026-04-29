import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig({
    build: {
        lib: {
            entry: resolve(__dirname, "scripts/index.js"),
            name: "Apane",
            fileName: (format) => format === "es" ? "apane.esm.js" : "apane.umd.js",
            formats: ["es", "umd"]
        },
        rollupOptions: {
            output: {
                assetFileNames: (assetInfo) => {
                    if (assetInfo.name === "style.css") {
                        return "assets/apane.css";
                    }

                    return "assets/[name][extname]";
                }
            }
        }
    }
});
