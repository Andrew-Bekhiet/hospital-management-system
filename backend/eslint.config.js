import { defineConfig } from "eslint/config";
import globals from "globals";
import js from "@eslint/js";

export default defineConfig([
  { ignores: ["node_modules/"] },
  {
    files: ["**/*.js"],
    languageOptions: { sourceType: "module", globals: globals.node },
    plugins: { js },
    extends: ["js/recommended"],
    rules: {
      eqeqeq: "error",
      "no-var": "error",
      "prefer-const": "error",
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      complexity: ["error", 10],
      "max-lines": ["error", 300],
      "max-params": ["error", 4],
    },
  },
]);
