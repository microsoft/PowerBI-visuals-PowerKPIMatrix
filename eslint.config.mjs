import powerbiVisualsConfigs from "eslint-plugin-powerbi-visuals";

export default [
    powerbiVisualsConfigs.configs.recommended,
    {
        ignores: [
            "node_modules/**",
            "dist/**",
            "coverage/**",
            "specs/**",
            ".tmp/**",
            ".vscode/**",
            "karma.conf.ts",
            "test.webpack.config.js",
        ],
    },
    {
        linterOptions: {
            reportUnusedDisableDirectives: "error",
        },
    },
];
