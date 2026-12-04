import { boundedFetch } from "./network";
import { load } from "cheerio";
import type { Incoming, Source } from "../domain";
const text = (v: unknown) =>
  load(String(v ?? ""))
    .text()
    .replace(/\s+/g, " ")
    .trim();
const date = (v: unknown) => {
  if (!v) return null;
  const d = new Date(String(v));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
};
export async function grants(source: Source): Promise<Incoming[]> {
  const hits = new Map<
    string,
    { row: Record<string, string>; topic: string }
  >();
  for (const keyword of ['"zero trust"', "cybersecurity"]) {
    const response = await boundedFetch(
      "https://api.grants.gov/v1/api/search2",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          keyword,
          oppStatuses: "forecasted|posted",
          rows: 25,
          startRecordNum: 0,
          sortBy: "openDate|desc",
        }),
      },
    );
    const body = JSON.parse(response.text);
    if (body.errorcode !== 0 || !Array.isArray(body.data?.oppHits))
      throw new Error("Grants.gov 검색 응답 형식 변경");
    for (const row of body.data.oppHits as Record<string, string>[]) {
      if (!/^\d+$/.test(row.id)) continue;
      if (
        keyword === '"zero trust"' ||
        /cyber|zero.?trust|SBIR|STTR|Build to Scale|accelerator|small business/i.test(
          row.title,
        )
      ) {
        if (!hits.has(row.id))
          hits.set(row.id, {
            row,
            topic:
              keyword === '"zero trust"'
                ? "zero-trust-query"
                : "cybersecurity-title",
          });
      }
    }
  }
  const result: Incoming[] = [];
  for (const { row: r, topic } of [...hits.values()].slice(0, 10)) {
    const response = await boundedFetch(
      "https://api.grants.gov/v1/api/fetchOpportunity",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: Number(r.id) }),
      },
      4_000_000,
    );
    const body = JSON.parse(response.text);
    if (body.errorcode !== 0 || !body.data)
      throw new Error("Grants.gov 상세 응답 확인 필요");
    const synopsis = body.data.synopsis ?? body.data.forecast ?? {};
    result.push({
      title: text(r.title),
      summary: text(
        synopsis.synopsisDesc ?? synopsis.forecastDesc ?? r.title,
      ).slice(0, 18000),
      url: `https://www.grants.gov/search-results-detail/${r.id}`,
      sourceId: source.id,
      agency: r.agency ?? r.agencyName ?? r.agencyCode ?? "Grants.gov",
      country: "US",
      category: "opportunity",
      publishedAt: date(r.openDate),
      deadline: date(r.closeDate),
      topic,
      budget: synopsis.awardCeiling
        ? `USD ${synopsis.awardCeiling} (award ceiling)`
        : undefined,
      eligibility:
        (synopsis.applicantTypes ?? [])
          .map((a: { description?: string }) => a.description ?? "")
          .join(", ") || "상세 자격·국외 기업 참여 가능 여부는 원문 확인 필요",
    });
  }
  return result;
}
