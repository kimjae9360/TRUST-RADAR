import { test, expect } from "@playwright/test";
test("unchanged workspace returns 304 and failed documents do not block the queue", async ({
  request,
}) => {
  const base = "http://127.0.0.1:3100";
  const first = await request.get("/api/workspace");
  const etag = first.headers()["etag"];
  expect(etag).toBeTruthy();
  expect(
    (
      await request.get("/api/workspace", {
        headers: { "If-None-Match": etag },
      })
    ).status(),
  ).toBe(304);
  for (let i = 0; i < 6; i++) {
    const r = await request.post("/api/documents", {
      headers: { Origin: base },
      multipart: {
        file: {
          name: `TEST-INVALID-${i}.pdf`,
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-TEST FIXTURE ONLY"),
        },
        classification: "Other",
        visibility: "team",
      },
    });
    expect(r.status()).toBe(200);
  }
  const headers = {
    Authorization: "Bearer e2e-only-not-a-live-secret-0123456789",
  };
  const queue = await request.get("/api/worker/documents", { headers });
  const jobs = (await queue.json()).documents;
  expect(jobs).toHaveLength(5);
  const invalidJobs=jobs.filter((job:{name:string})=>job.name.startsWith('TEST-INVALID-'));
  for (const job of invalidJobs)
    expect(
      (
        await request.post("/api/worker/documents", {
          headers,
          data: { id: job.id, error: "TEST parser failure" },
        })
      ).status(),
    ).toBe(200);
  const remaining=(await (await request.get("/api/worker/documents", { headers })).json()).documents;
  expect(remaining).toHaveLength(6-invalidJobs.length);
  expect(remaining.every((job:{id:string})=>!invalidJobs.some((failed:{id:string})=>failed.id===job.id))).toBe(true);
});
test("all navigation routes render without browser exceptions", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const pages = [
    ["", "대시보드"],
    ["news", "뉴스"],
    ["research", "정책·기관"],
    ["manage", "설정"],
    ["opportunities", "사업 기회"],
    ["competitors", "경쟁사"],
    ["investment", "투자 · IR"],
    ["policy", "정책 · 규제"],
    ["technology", "기술 · 특허"],
    ["documents", "자료"],
    ["institutions", "기관 · 지원처"],
    ["global", "해외 시장"],
    ["watchlist", "설정"],
    ["pipeline", "지원 현황"],
    ["reports", "자료"],
    ["support", "사업 기회"],
    ["weekly", "주간 동향"],
    ["notifications", "설정"],
    ["sources", "설정"],
    ["settings", "설정"],
  ];
  for (const [path, title] of pages) {
    await page.goto("/" + path);
    await expect(
      page.getByRole("heading", { name: title, exact: true, level: 1 }),
    ).toBeVisible();
  }
  expect(errors).toEqual([]);
});
test("search, country filter, sort and pagination work", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "전체 검색" }).fill("자료");
  await expect(page.locator("tbody tr")).toHaveCount(12);
  await page.getByRole("button", { name: "다음 페이지", exact: true }).click();
  await expect(page.locator(".pagination")).toContainText("13–24");
  await page.getByRole("textbox", { name: "전체 검색" }).fill("자료 30");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page
    .getByRole("textbox", { name: "전체 검색" })
    .fill("no-such-evidence");
  await expect(
    page.getByRole("heading", { name: "검색 결과가 없습니다" }),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "전체 검색" }).fill("");
  await expect(
    page.getByRole("heading", { name: "먼저 확인할 모집" }),
  ).toBeVisible();
});
test("saved records persist after reload and the detail panel has no review form", async ({
  page,
}) => {
  await page.goto("/opportunities");
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await page
    .getByRole("button", { name: /관심 저장$/ })
    .first()
    .click();
  await expect(page.getByRole("button", { name: /관심 해제$/ })).toHaveCount(1);
  await page.reload();
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await expect(
    page.getByRole("button", { name: /관심 해제$/ }).first(),
  ).toBeVisible();
  await page.locator(".record-title").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // The detail panel has no internal-review or application-stage inputs.
  await expect(page.getByLabel("진행 상태", { exact: true })).toHaveCount(0);
  await expect(page.getByLabel("검토 메모", { exact: true })).toHaveCount(0);
});
test("document upload, search and versioned download work", async ({
  page,
}) => {
  await page.goto("/documents");
  await page.getByRole("tab", { name: "내부 자료", exact: true }).click();
  await page.getByRole("button", { name: "자료 등록", exact: true }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "E2E-ONLY.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("E2E ONLY: device trust document"),
  });
  await page.getByRole("button", { name: "등록", exact: true }).click();
  await expect(page.locator("tbody")).toContainText("E2E-ONLY.txt");
  await page.getByRole("textbox", { name: "전체 검색" }).fill("device trust");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "E2E-ONLY.txt 다운로드" }).click();
  expect((await download).suggestedFilename()).toBe("E2E-ONLY.txt");
});
test("company CRUD, report snapshots and notifications persist", async ({
  page,
}) => {
  await page.goto("/companies");
  await page.getByRole("button", { name: "기업 추가" }).click();
  await page
    .getByRole("textbox", { name: "기업명", exact: true })
    .fill("E2E ONLY company");
  await page
    .getByRole("textbox", { name: "공식 홈페이지", exact: true })
    .fill("https://example.com");
  await page.getByRole("button", { name: "추가", exact: true }).click();
  await expect(page.locator("tbody")).toContainText("E2E ONLY company");
  await page.reload();
  await expect(page.locator("tbody")).toContainText("E2E ONLY company");
  await page.getByRole("button", { name: "E2E ONLY company 삭제" }).click();
  await expect(page.locator("tbody")).not.toContainText("E2E ONLY company");
  await page.goto("/reports");
  await page.getByRole("button", { name: "오늘 근거집계 초안" }).click();
  await expect(page.locator(".report-paper")).toContainText(
    "일간 근거집계 초안",
  );
  await page.reload();
  await expect(page.locator(".report-archive .report-entry")).toHaveCount(1);
});
test("theme, English and narrow viewport remain usable", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "다크 모드", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "영어로 전환" }).click();
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(
    page.getByRole("heading", { name: "Dashboard", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(
    page.getByRole("link", { name: "Library", exact: true }),
  ).toBeVisible();
});
test("news cards expose source evidence and incident review without prevention claims", async ({
  page,
}) => {
  await page.goto("/news?tab=competitor");
  await expect(page.locator(".intelligence-card")).toHaveCount(5);
  await page.getByRole("button", { name: /^전체/ }).click();
  await expect(page.locator(".intelligence-card")).toHaveCount(9);
  await page.getByRole("button", { name: "보안 사고", exact: true }).click();
  await expect(page.locator(".intelligence-card")).toHaveCount(1);
  await page.locator(".record-title").first().click();
  await expect(page.locator(".incident-review")).toContainText(
    "신원·인증 검증",
  );
  await expect(page.locator(".incident-review")).toContainText(
    "보장하지 않습니다",
  );
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("company profiles connect public documents and company filters", async ({
  page,
}) => {
  await page.goto("/competitors");
  await expect(page.locator(".company-cards > li")).toHaveCount(9);
  await page.getByRole("button", { name: "리스트형" }).click();
  await expect(page.locator(".company-directory table")).toBeVisible();
  await expect(page.locator(".company-directory tbody tr")).toHaveCount(9);
  await page.getByRole("tab", { name: /해외 기업/ }).click();
  await expect(page.locator(".company-directory tbody tr")).toHaveCount(13);
  await page.getByRole("tab", { name: /국내 기업/ }).click();
  await page
    .getByRole("link", { name: "Genians 기업 상세", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Genians", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".company-tabs")).toBeHidden();
  await page.getByRole("tab", { name: "당사 제품 비교", exact: true }).click();
  await expect(page.locator(".company-dossier")).toContainText("Trust Gateway");
  await page.getByRole("tab", { name: /^문서 / }).click();
  await expect(page.locator(".document-card")).toHaveCount(9);
  await page.getByRole("link", { name: "← 기업 목록", exact: true }).click();
  await expect(page.locator(".company-directory tbody tr")).toHaveCount(9);
  for (const width of [953, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/documents");
  await page
    .getByRole("combobox", { name: "기업 필터" })
    .selectOption("genians");
  await expect(page.locator(".document-card")).toHaveCount(12);
  await page.getByRole("combobox", { name: "문서 분류" }).selectOption("ir");
  await expect(
    page.getByRole("link", { name: /TEST ONLY company IR document/ }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "문서 분류" }).selectOption("all");
  await page.getByRole("button", { name: "다음 문서 페이지" }).click();
  await expect(page.locator(".document-card")).toHaveCount(1);
  await page
    .getByRole("combobox", { name: "기업 필터" })
    .selectOption("pribit");
  await expect(page.locator(".document-card")).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "기업 필터" })
    .selectOption("genians");
  await expect(page.locator(".document-card")).toHaveCount(12);
});
test("hosted mode, cron and cross-origin requests fail closed", async ({
  request,
}) => {
  expect(
    (await request.get("http://127.0.0.1:3101/api/workspace")).status(),
  ).toBe(401);
  expect((await request.get("/api/cron")).status()).toBe(401);
  expect((await request.get("/api/worker/documents")).status()).toBe(401);
  expect(
    (
      await request.post("/api/workspace", {
        headers: { Origin: "https://evil.example" },
        data: { action: "notifications-read" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.get("/api/workspace", {
        headers: { Host: "public.example" },
      })
    ).status(),
  ).toBe(401);
});
test("daily analysis is versioned, drafts preserve it, and unsafe links remain inert", async ({
  page,
  request,
}) => {
  const base = "http://127.0.0.1:3100";
  const headers = { Origin: base };
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
  }).format(new Date());
  const value = {
    action: "report-publish",
    date,
    title: "TEST ONLY reviewed daily analysis",
    body:
      "## Verified source\n\n[Safe reference](https://example.com/evidence)\n\n[Unsafe reference](javascript:alert(1))\n\n<script>alert(1)</script>\n\n" +
      "Evidence text. ".repeat(30),
    recordIds: [],
  };
  for (let i = 0; i < 2; i++)
    expect(
      (await request.post("/api/workspace", { headers, data: value })).status(),
    ).toBe(200);
  expect(
    (
      await request.post("/api/workspace", {
        headers,
        data: { action: "daily-report" },
      })
    ).status(),
  ).toBe(200);
  const { state } = await (await request.get("/api/workspace")).json();
  const reports = state.reports.filter(
    (r: { id: string }) => r.id === "daily:" + date,
  );
  expect(reports).toHaveLength(1);
  expect(reports[0].status).toBe("reviewed");
  expect(reports[0].version).toBe(3);
  await page.goto("/reports");
  await expect(page.locator(".report-paper")).toContainText(
    "TEST ONLY reviewed daily analysis",
  );
  await expect(
    page.locator('.report-paper a[href^="javascript:"]'),
  ).toHaveCount(0);
  await expect(page.locator(".report-paper script")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: /Safe reference/ }),
  ).toHaveAttribute("href", "https://example.com/evidence");
});
test("only relevant domestic programs enter opportunities and calendar days show program names", async ({
  page,
  request,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const common = {
    action: "research-register",
    country: "KR",
    agency: "TEST ONLY",
    publishedAt: null,
    deadline: "2026-12-10",
    category: "opportunity",
    summary:
      "TEST ONLY fixture. 공고 원문에서 확인한 사업 내용과 신청 자격을 테스트합니다.",
  };
  expect(
    (
      await request.post("/api/workspace", {
        headers,
        data: {
          ...common,
          title: "TEST ONLY 식품 홍보 영상 제작",
          url: "https://example.com/unrelated-food",
        },
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await request.post("/api/workspace", {
        headers,
        data: {
          ...common,
          country: "GLOBAL",
          title: "TEST ONLY 해외 제로트러스트",
          url: "https://example.com/foreign",
        },
      })
    ).status(),
  ).toBe(422);
  // Fixtures carry a fixed 2026-12-10 deadline, so pin the browser clock before it.
  await page.clock.setFixedTime(new Date("2026-12-04T00:00:00Z"));
  await page.goto("/opportunities");
  await page.getByRole("button", { name: "카드", exact: true }).click();
  await expect(page.locator(".program-card")).toHaveCount(6);
  await expect(
    page.locator(".program-card").filter({ hasText: "식품 홍보 영상" }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "기관·다음 모집" }).click();
  await expect(page.locator(".program-directory").first()).toContainText(
    "IBK창공 다음 회차",
  );
  await page.goto("/");
  const row = page
    .locator(".dash-pair .briefing-program-row")
    .filter({ hasText: "제로트러스트 자료" });
  await expect(row.first()).toBeVisible();
  await row.first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("the bell lists alerts in place and links to the full list", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^알림/ }).click();
  const panel = page.getByRole("region", { name: "최근 알림" });
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await page.getByRole("button", { name: /^알림/ }).click();
  await panel.getByRole("link", { name: /전체 알림 보기/ }).click();
  await expect(page).toHaveURL(/\/notifications$/);
});
