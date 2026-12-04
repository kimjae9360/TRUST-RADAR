import type { Company, Source } from "./domain";
import { aliases } from "./intelligence-index";

export function companyNewsTerms(company: Pick<Company, "id" | "name">) {
  return [...new Set([company.name, ...(aliases[company.id] ?? [])])];
}
export function companyNewsQuery(company: Pick<Company, "id" | "name">) {
  return companyNewsTerms(company)
    .map((n) => `"${n.replace(/["\r\n]/g, " ")}"`)
    .join(" OR ");
}
export function companyNewsTitleMatches(
  title: string,
  company: Pick<Company, "id" | "name">,
) {
  return companyNewsTerms(company).some((name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?=$|[^a-z0-9])`, "i").test(
      title,
    );
  });
}
export function companyNewsLinks(company: Pick<Company, "id" | "name">) {
  const query = companyNewsQuery(company);
  return {
    naver:
      "https://search.naver.com/search.naver?" +
      new URLSearchParams({
        where: "news",
        query:
          companyNewsTerms(company).find((n) => /[가-힣]/.test(n)) ??
          company.name,
        sort: "1",
      }),
    google:
      "https://www.google.com/search?" +
      new URLSearchParams({ tbm: "nws", q: query, hl: "ko", gl: "KR" }),
    rss:
      "https://news.google.com/rss/search?" +
      new URLSearchParams({
        q: `(${query}) when:30d`,
        hl: "ko",
        gl: "KR",
        ceid: "KR:ko",
      }),
  };
}
export function companyNewsSource(company: Company): Source {
  return {
    id: `company-news-${company.id}`,
    name: `${company.name} · 국내 기사 검색`,
    companyId: company.id,
    companyName: company.name,
    country: "KR",
    url: companyNewsLinks(company).google,
    feedUrl: companyNewsLinks(company).rss,
    connector: "company-news",
    kind: "rss",
    auth: "불필요 · 공개 Google News RSS",
    scope: "회사명·별칭의 국내 언론 기사 제목·매체·발행일·링크",
    intervalMinutes: 60,
    termsUrl: "https://policies.google.com/terms",
    enabled: company.watching,
    policy:
      "공개 검색 RSS의 제공 범위 내 수집. 매회 최대 50건·최근 30일 검색, 한 주기 최대 4개 기업. 전문 복제·검색 제한 우회 없음. 검색 누락·동명이인 가능. 네이버는 외부 검색 링크만 제공하며 API 미연결.",
    lastAttempt: null,
    lastSuccess: null,
    error: null,
  };
}
export function koreanPublisherLabel(name: string) {
  return (
    /[가-힣]/.test(name) ||
    /^(?:Chosunbiz|Daum|ITWorld|ZDNET(?: Korea)?|Bloter|TheElec|ITDaily|BusinessPost|ThinkPool)$/i.test(
      name.trim(),
    )
  );
}
