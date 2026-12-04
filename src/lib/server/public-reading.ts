// Owner requested public reading of company material on 2026-12-04.
export function publicReadingEnabled() {
  return process.env.RADAR_PUBLIC_ACCESS === "true" ||
    (Boolean(process.env.VERCEL) && process.env.RADAR_PUBLIC_ACCESS !== "false");
}
