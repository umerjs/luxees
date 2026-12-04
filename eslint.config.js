import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "dist",
      ".next",
      "generated",
      "src/integrations/supabase/types.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    files: [
      "src/shared/ui/**/*.tsx",
      "src/entities/**/ui/*.tsx",
      "src/app/providers/**/*.tsx",
      "src/app/components/**/*.tsx",
      "src/app/layout.tsx",
      "src/app/**/layout.tsx",
      "src/app/**/page.tsx",
      "src/shared/ui/LazyLoad.tsx",
      "src/shared/ui/SEOHead.tsx",
    ],
    rules: {
      "react-refresh/only-export-components": "off",
    },
  },
);
