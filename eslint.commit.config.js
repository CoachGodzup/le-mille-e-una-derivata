import tseslint from "typescript-eslint";
import base from "./eslint.config.js";

/**
 * The rules of the project plus the ban on unproven casts (`as T`). Only the
 * pre-commit hook and `npm run lint:casts` use it: CI runs `eslint.config.js`.
 * The casts already accepted are counted, file by file, in
 * `.githooks/accepted-casts.json` (`docs/design/testing.md`, section "Types").
 */
export default tseslint.config(...base, {
  files: ["{game,fighter,shared,design-system}/**/*.ts"],
  rules: { "@typescript-eslint/no-unsafe-type-assertion": "error" },
});
