import { load } from "cheerio";
import { boundedFetch } from "./network";
import { readState, mutateState, audit } from "./store";
import { ingest } from "./pipeline";
import { safePublicUrl, type Incoming } from "../domain";
import { ApiError, type Actor } from "./auth";
export async function monitorCompany(id: string, actor: Actor) {
  if (process.env.VERCEL) throw new ApiError(409, "기업 수집은 로컬 수집기에서 실행합니다.");
  const state = await readState(actor.local);
  const company = state.companies.find((c) => c.id === id);
  if (!company || !company.verified || !company.watching)
    throw new ApiError(422, "기업의 이용조건 확인과 추적 설정이 필요합니다.");
  const last = state.logs.find((l) => l.sourceId === `company:${id}`);
  if (last && Date.now() - Date.parse(last.startedAt) < 3600000)
    throw new ApiError(429, "기업 홈페이지는 최소 1시간 간격으로 확인합니다.");
  const startedAt = new Date().toISOString();
  try {
    const u = new URL(company.url);
    let robots = "";
    try {
      robots = (await boundedFetch(`${u.origin}/robots.txt`, {}, 200000)).text;
    } catch {
      throw new ApiError(
        422,
        "robots.txt를 확인할 수 없어 수집하지 않았습니다.",
      );
    }
    const incoming: Incoming[] = [];
    for (const target of company.pages?.length
      ? company.pages.slice(0, 3)
      : [company.url]) {
      if (!safePublicUrl(target) || new URL(target).hostname !== u.hostname)
        throw new ApiError(422, "기업 공식 호스트 외 수집 차단");
      if (
        robots.split("\n").some((line) => {
          const rule = line.match(/^\s*disallow:\s*(\S+)/i)?.[1];
          return rule && new URL(target).pathname.startsWith(rule);
        })
      ) {
        throw new ApiError(422, "robots 정책에서 수집이 제한됩니다.");
      }
      const { text } = await boundedFetch(target);
      const $ = load(text);
      $("script,style,nav,footer,header,noscript,form").remove();
      const title = $("title").text().trim() || company.name;
      const main = $("main").length ? $("main") : $("body");
      const summary = main.text().replace(/\s+/g, " ").trim().slice(0, 30000);
      if (summary.length < 80)
        throw new Error("공개 본문이 없거나 JavaScript 렌더링이 필요합니다.");
      const documents = $("a[href]")
        .map((_, a) => {
          const href = $(a).attr("href") ?? "";
          if (!/\.pdf(?:[?#]|$)|whitepaper|datasheet|brochure/i.test(href))
            return null;
          try {
            const url = new URL(href, target).toString();
            return safePublicUrl(url)
              ? { title: $(a).text().trim() || "Public document", url }
              : null;
          } catch {
            return null;
          }
        })
        .get()
        .slice(0, 30);
      incoming.push({
        title: `${company.name} · ${title}`,
        url: target,
        summary,
        sourceId: `company:${id}`,
        companyId: id,
        agency: company.name,
        country: company.country,
        category: /investor|funding|acquisition|투자|IR\b/i.test(title)
          ? "investment"
          : "competitor",
        publishedAt: null,
        deadline: null,
        documents,
      });
    }
    return await mutateState(actor.local, (s) => {
      const result = ingest(s, incoming);
      s.logs.unshift({
        id: crypto.randomUUID(),
        sourceId: `company:${id}`,
        startedAt,
        finishedAt: new Date().toISOString(),
        status: "success",
        ...result,
        error: null,
      });
      audit(s, `company:monitor:${id}`, actor.id);
      if (result.added || result.changed)
        s.notifications.unshift({
          id: crypto.randomUUID(),
          title: `${company.name}: 신규 ${result.added} · 변경 ${result.changed}`,
          createdAt: new Date().toISOString(),
          read: false,
        });
      s.logs = s.logs.slice(0, 500);
      return result;
    });
  } catch (error) {
    await mutateState(actor.local, (s) => {
      s.logs.unshift({
        id: crypto.randomUUID(),
        sourceId: `company:${id}`,
        startedAt,
        finishedAt: new Date().toISOString(),
        status: "error",
        added: 0,
        changed: 0,
        error: error instanceof Error ? error.message : "Failed",
      });
    });
    throw error;
  }
}
export async function monitorDue(actor: Actor) {
  const state = await readState(actor.local);
  const due = state.companies
    .filter((c) => c.watching && c.verified)
    .map((c) => ({
      c,
      last: state.logs.find((l) => l.sourceId === `company:${c.id}`)?.startedAt,
    }))
    .filter((x) => !x.last || Date.now() - Date.parse(x.last) >= 3600000)
    .sort((a, b) => (a.last ?? "").localeCompare(b.last ?? ""));
  const results = [];
  for (const { c } of due.slice(0, 1)) {
    try {
      results.push({ company: c.id, ...(await monitorCompany(c.id, actor)) });
    } catch (e) {
      results.push({
        company: c.id,
        error: e instanceof Error ? e.message : "Failed",
      });
    }
  }
  return results;
}
