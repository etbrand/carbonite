import { defineConfig } from "vite";
import { copyPlexFonts } from "../srcjs/vite-plugins.js";

// The shared Carbon code (../srcjs/core.js) resolves its npm packages from
// srcjs/node_modules, so run `npm install` in srcjs/ before building here.
export default defineConfig({
    plugins: [copyPlexFonts()],
    test: {
        environment: "happy-dom",
        include: ["test/**/*.test.js"],
        setupFiles: ["test/setup.js"]
    },
    build: {
        lib: {
            entry: "src/index.js",
            formats: ["iife"],
            fileName: () => "dash_carbonite.min.js",
            // The global Dash looks components up on: the Python package name
            name: "dash_carbonite"
        },
        outDir: "dash_carbonite/dist",
        emptyOutDir: true,
        rollupOptions: {
            // Dash provides React and PropTypes as globals
            external: ["react", "prop-types"],
            output: {
                globals: {
                    react: "React",
                    "prop-types": "PropTypes"
                },
                assetFileNames: assetInfo => {
                    if (assetInfo.name?.endsWith(".css")) {
                        return "dash_carbonite.min.css";
                    }
                    return "[name][extname]";
                }
            }
        }
    }
});
