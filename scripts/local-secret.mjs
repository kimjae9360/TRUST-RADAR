import fs from "node:fs";
import crypto from "node:crypto";
const file = ".env.local";
const text = fs.readFileSync(file, "utf8");
if (!/^CRON_SECRET=/m.test(text))
  fs.appendFileSync(
    file,
    `\nCRON_SECRET=${crypto.randomBytes(32).toString("hex")}\n`,
  );
console.log("Local scheduler credential prepared (not displayed).");
