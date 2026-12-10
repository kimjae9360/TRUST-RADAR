/** KakaoTalk memo messages are limited to 200 characters, so long summaries are sent as [i/N] parts. */
export function splitForKakao(text: string, limit = 200, maxParts = 9) {
  const room = limit - 7; // "[9/9]\n"
  const chunks: string[] = [];
  let current = "";
  for (const raw of text.split("\n")) {
    let line = raw;
    while (line.length > room) {
      if (current) chunks.push(current);
      current = "";
      chunks.push(line.slice(0, room));
      line = line.slice(room);
    }
    const joined = current ? current + "\n" + line : line;
    if (joined.length > room) {
      chunks.push(current);
      current = line;
    } else current = joined;
  }
  if (current.trim()) chunks.push(current);
  const parts = chunks.map((c) => c.trim()).filter(Boolean);
  if (parts.length > maxParts) {
    parts.length = maxParts;
    parts[maxParts - 1] = parts[maxParts - 1].slice(0, room - 1) + "…";
  }
  return parts.map((c, i) => `[${i + 1}/${parts.length}]\n${c}`);
}
