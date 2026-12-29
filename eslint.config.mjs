import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

const jsx = { parserOptions: { ecmaFeatures: { jsx: true } } };

/* Without a React plugin, ESLint does not see that <Page /> uses `Page`. */
const usedInJsx = {
  meta: { type: "problem", schema: [] },
  create: (context) => ({
    JSXOpeningElement({ name }) {
      let node = name;
      while (node.type === "JSXMemberExpression") node = node.object;
      context.sourceCode.markVariableAsUsed(node.name, node);
    }
  })
};

export default [
  { ignores: ["dist/", "logs/", ".vercel/"] },
  js.configs.recommended,
  /* `{ secret, ...rest }` is how a field is left out on purpose. */
  { rules: { "no-unused-vars": ["error", { ignoreRestSiblings: true }] } },
  {
    files: ["**/*.js"],
    languageOptions: { sourceType: "commonjs", globals: globals.node }
  },
  {
    files: ["**/*.mjs", "shared/*.js", "vite.config.js"],
    languageOptions: { sourceType: "module", globals: globals.node }
  },
  {
    files: ["src/**/*.{js,jsx}"],
    plugins: { "react-hooks": reactHooks, local: { rules: { "used-in-jsx": usedInJsx } } },
    languageOptions: { sourceType: "module", globals: globals.browser, ...jsx },
    rules: {
      "local/used-in-jsx": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error"
    }
  },
  {
    files: ["server/tests/**/*.js"],
    languageOptions: { globals: globals.vitest }
  }
];
