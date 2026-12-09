import { test, expect } from "@playwright/test";
test("strategy topics persist separately, retain feedback, and link directly", async ({
  page,
  request,
}) => {
  const headers = { Origin: "http://127.0.0.1:3100" };
  const date = "2026-12-09";
  const body =
    "## TEST ONLY strategy hypothesis\n\n[Evidence](https://example.com/strategy-evidence)\n\n" +
    "Test evidence and proposed actions. ".repeat(10);
  for (const topic of ["marketing", "growth"]) {
    expect(
      (
        await request.post("/api/workspace", {
          headers,
          data: {
            action: "report-publish",
            date,
            topic,
            title: `TEST ONLY ${topic}`,
            body,
            recordIds: [],
          },
        })
      ).status(),
    ).toBe(200);
  }
  await page.goto("/reports?topic=marketing");
  await expect(page.locator(".report-paper")).toContainText(
    "TEST ONLY marketing",
  );
  await page
    .getByLabel(/진행한 일, 고객 반응/)
    .fill("TEST ONLY actual response");
  await page.getByRole("button", { name: "실행 기록 저장" }).click();
  await expect(page.getByRole("status")).toContainText("저장했습니다");
  await page.reload();
  await expect(page.getByLabel(/진행한 일, 고객 반응/)).toHaveValue(
    "TEST ONLY actual response",
  );
  await page.getByRole("link", { name: "사업 성장 전략", exact: true }).click();
  await expect(page.locator(".report-paper")).toContainText("TEST ONLY growth");
  await expect(page.getByLabel(/진행한 일, 고객 반응/)).toHaveValue("");
  await request.post("/api/workspace", {
    headers,
    data: {
      action: "report-publish",
      date,
      topic: "marketing",
      title: "TEST ONLY marketing updated",
      body: body + "Updated evidence",
      recordIds: [],
    },
  });
  const { state } = await (await request.get("/api/workspace")).json();
  expect(
    state.reports.find((r: { id: string }) => r.id === "marketing:" + date),
  ).toMatchObject({ version: 2, executionNotes: "TEST ONLY actual response" });
  expect(
    state.reports.find((r: { id: string }) => r.id === "growth:" + date).body,
  ).toBe(body);
  expect(
    (
      await request.post("http://127.0.0.1:3101/api/workspace", {
        headers: { Origin: "http://127.0.0.1:3101" },
        data: {
          action: "report-note",
          id: "marketing:" + date,
          notes: "blocked",
        },
      })
    ).status(),
  ).toBe(401);
});
