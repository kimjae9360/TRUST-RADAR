import { test, expect } from "@playwright/test";
import JSZip from "jszip";
import type { IRDeck } from "../../src/lib/decks";
test("internal decks retain versions, original PPTX files and exact submission versions", async ({
  page,
  request,
}) => {
  await page.goto("/decks");
  await expect(page.getByRole('link',{name:'공개·사내 자료',exact:true})).toHaveCount(0);
  await expect(page.getByLabel('프로젝트 이름',{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'새 IR 덱',exact:true}).click();
  await page
    .getByLabel("프로젝트 이름", { exact: true })
    .fill("TEST ONLY 사내 IR 프로젝트");
  await page
    .getByRole("button", { name: "IR 프로젝트 추가", exact: true })
    .click();
  await page
    .getByLabel("슬라이드 제목", { exact: true })
    .fill("TEST ONLY 사업 개요");
  await page
    .getByLabel("슬라이드 본문", { exact: true })
    .fill("테스트 전용 본문. 실제 실적이나 투자 자료가 아닙니다.");
  await page
    .getByLabel("발표 노트", { exact: true })
    .fill("TEST ONLY 발표 메모");
  await page
    .getByRole("button", { name: "슬라이드 추가", exact: true })
    .click();
  await page
    .getByLabel("슬라이드 제목", { exact: true })
    .fill("TEST ONLY 두 번째 슬라이드");
  await page.getByRole("button", { name: "새 버전 저장", exact: true }).click();
  let payload = await (await request.get("/api/decks")).json();
  let deck: IRDeck = payload.decks.find(
    (d: IRDeck) => d.title === "TEST ONLY 사내 IR 프로젝트",
  );
  expect(deck.versions).toHaveLength(2);
  expect(deck.versions[1].slides).toHaveLength(2);
  await page.reload();
  await page
    .getByRole("button", { name: /TEST ONLY 사내 IR 프로젝트 작성 중/ })
    .click();
  await expect(page.getByLabel("슬라이드 본문", { exact: true })).toHaveValue(
    "테스트 전용 본문. 실제 실적이나 투자 자료가 아닙니다.",
  );
  const exported = await request.get(
    `/api/decks/export?id=${deck.id}&version=2`,
  );
  expect(exported.status()).toBe(200);
  const original = await exported.body();
  const zip = await JSZip.loadAsync(original);
  expect(await zip.file("ppt/slides/slide1.xml")!.async("string")).toContain(
    "테스트 전용 본문",
  );
  await page
    .getByLabel("슬라이드 본문", { exact: true })
    .fill("TEST ONLY 다음 수정본");
  await page.getByRole("button", { name: "새 버전 저장", exact: true }).click();
  await page.getByRole("tab", { name: "제출 이력", exact: true }).click();
  await page
    .getByLabel("공고·프로그램", { exact: true })
    .fill("TEST ONLY 지원 프로그램");
  await page.getByLabel("제출처", { exact: true }).fill("TEST ONLY 기관");
  await page.getByLabel("제출일", { exact: true }).fill("2026-12-04");
  await page
    .getByRole("combobox", { name: "제출 버전", exact: true })
    .selectOption("2");
  await page
    .getByRole("button", { name: "제출 이력 저장", exact: true })
    .click();
  await expect(page.locator(".ir-submissions article")).toContainText("v2");
  payload = await (await request.get("/api/decks")).json();
  deck = payload.decks.find((d: IRDeck) => d.id === deck.id);
  expect(deck.versions[1].slides[0].body).toContain("테스트 전용 본문");
  expect(deck.submissions[0].version).toBe(2);
  await page.getByRole("tab", { name: "파일·버전", exact: true }).click();
  await page
    .getByLabel("PPTX·PDF 원본·수정본 추가", { exact: true })
    .setInputFiles({
      name: "TEST ONLY original.pptx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      buffer: original,
    });
  await page.getByRole("button", { name: "원본 보관", exact: true }).click();
  await expect(page.locator(".ir-file-list")).toContainText(
    "TEST ONLY original.pptx",
  );
  payload = await (await request.get("/api/decks")).json();
  deck = payload.decks.find((d: IRDeck) => d.id === deck.id);
  const sourceId = deck.versions.at(-1)!.sourceDocumentId;
  expect(sourceId).toBeTruthy();
  expect(
    await (await request.get(`/api/documents?id=${sourceId}`)).body(),
  ).toEqual(original);
  expect(
    (await (await request.get("/api/workspace")).json()).state.irDecks,
  ).toEqual([]);
  const headers = { Origin: "http://127.0.0.1:3100" };
  const state = (await (await request.get("/api/workspace")).json()).state;
  const denied = await request.post("/api/decks/improve", {
    headers,
    data: {
      id: deck.id,
      version: deck.versions.at(-1)!.number,
      slideId: deck.versions.at(-1)!.slides[0].id,
      publicRecordId: state.records[0].id,
      instruction: "공개자료로 간결하게 작성",
      consent: true,
    },
  });
  expect(denied.status()).toBe(403);
});
test("IR endpoints reject cross-origin writes, unavailable production access and stale revisions", async ({
  request,
}) => {
  expect((await request.get("http://127.0.0.1:3101/api/decks")).status()).toBe(
    401,
  );
  expect(
    (
      await request.post("/api/decks", {
        headers: { Origin: "https://evil.example" },
        data: { action: "create", title: "not allowed" },
      })
    ).status(),
  ).toBe(403);
  const headers = { Origin: "http://127.0.0.1:3100" };
  const { deck } = await (
    await request.post("/api/decks", {
      headers,
      data: { action: "create", title: "TEST ONLY revision guard" },
    })
  ).json();
  const version = deck.versions[0];
  const body = {
    action: "save",
    id: deck.id,
    revision: deck.revision,
    title: deck.title,
    status: "draft",
    theme: version.theme,
    slides: version.slides,
    reason: "TEST ONLY",
  };
  expect(
    (await request.post("/api/decks", { headers, data: body })).status(),
  ).toBe(200);
  expect(
    (await request.post("/api/decks", { headers, data: body })).status(),
  ).toBe(409);
});
test("IR deck templates, local evidence picker and version diff work", async ({
  page,
}) => {
  await page.goto("/decks");
  await page.getByRole('button',{name:'새 IR 덱',exact:true}).click();
  await page
    .getByLabel("프로젝트 이름", { exact: true })
    .fill("TEST ONLY 10장 템플릿 덱");
  await page
    .getByLabel("구성 템플릿", { exact: true })
    .selectOption("accelerator-10");
  await page
    .getByRole("button", { name: "IR 프로젝트 추가", exact: true })
    .click();
  await expect(page.locator(".ir-slide-list > div > button")).toHaveCount(10);
  await page.getByRole("button", { name: "근거 찾기", exact: true }).click();
  await page.getByRole("button", { name: "출처 추가", exact: true }).first().click();
  await expect(page.getByLabel("근거·출처", { exact: true })).not.toHaveValue("");
  await page
    .getByLabel("이번 변경 내용", { exact: true })
    .fill("TEST ONLY 근거 연결");
  await page.getByRole("button", { name: "새 버전 저장", exact: true }).click();
  await page.getByRole("tab", { name: "파일·버전", exact: true }).click();
  await page
    .getByRole("button", { name: "v1 대비 비교", exact: true })
    .click();
  await expect(page.locator(".ir-version-diff")).toContainText("출처 변경");
});
