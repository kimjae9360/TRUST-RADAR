import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { include: ["tests/**/*.test.ts"], fileParallelism: false },
  // fileURLToPath, not .pathname: the folder name is Korean and would stay encoded.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
