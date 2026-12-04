import { workerAuthorized } from "@/lib/server/worker-auth";
import { localAllowed, errorResponse, ApiError } from "@/lib/server/auth";
import { readState, mutateState, adminClient, audit } from "@/lib/server/store";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
export const runtime = "nodejs";
export async function GET(request: Request) {
  try {
    if (!workerAuthorized(request)) throw new ApiError(401, "워커 인증 실패");
    const local = localAllowed(request);
    const id = new URL(request.url).searchParams.get("id");
    if (!id) {
      const documents = await mutateState(local, (s) => {
        const jobs = s.documents
          .filter(
            (d) =>
              (!d.text || d.kind === 'pptx' && !d.slides) &&
              d.kind !== "hwp" &&
              (d.extractionStatus !== "complete" || d.kind === 'pptx' && !d.slides) &&
              d.extractionStatus !== "unsupported" &&
              (d.extractionAttempts ?? 0) < 3 &&
              (!d.retryAt || Date.parse(d.retryAt) <= Date.now()),
          )
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
          .slice(0, 5);
        for (const d of jobs) {
          d.extractionAttempts = (d.extractionAttempts ?? 0) + 1;
          d.retryAt = new Date(Date.now() + 10 * 60000).toISOString();
        }
        return jobs.map((d) => ({ id: d.id, kind: d.kind, name: d.name }));
      });
      return Response.json({ documents });
    }
    const state = await readState(local);
    const doc = state.documents.find((d) => d.id === id);
    if (!doc) throw new ApiError(404, "문서 없음");
    let bytes: Uint8Array;
    if (local)
      bytes = await readFile(path.resolve("data/uploads", doc.storagePath));
    else {
      const { data, error } = await adminClient()
        .storage.from("documents")
        .download(doc.storagePath);
      if (error) throw error;
      bytes = new Uint8Array(await data.arrayBuffer());
    }
    return new Response(bytes as BodyInit, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function POST(request: Request) {
  try {
    if (!workerAuthorized(request)) throw new ApiError(401, "워커 인증 실패");
    if (Number(request.headers.get("content-length") ?? 0) > 1000000)
      throw new ApiError(413, "본문 크기 초과");
    const input = z
      .object({
        id: z.string().uuid(),
        text: z.string().max(200000).optional(),
        error: z.string().max(1000).optional(),
        slides: z.array(z.object({number:z.number().int().min(1).max(100),title:z.string().max(180),body:z.string().max(3500)})).max(100).optional(),
      })
      .parse(await request.json());
    await mutateState(localAllowed(request), (s) => {
      const doc = s.documents.find((d) => d.id === input.id);
      if (!doc) throw new ApiError(404, "문서 없음");
      if (input.error || !input.text?.trim()) {
        doc.extractionStatus = "failed";
        doc.extractionError =
          input.error || "추출 가능한 텍스트 없음 · OCR 확인 필요";
        doc.retryAt = new Date(
          Date.now() + 30 * 60000 * 2 ** (doc.extractionAttempts ?? 0),
        ).toISOString();
      } else {
        doc.text = input.text;
        if(doc.kind==='pptx'&&input.slides)doc.slides=input.slides;
        doc.extractionStatus = "complete";
        doc.extractionError = undefined;
        doc.retryAt = undefined;
      }
      audit(s, "document:extract", "parser-worker");
    });
    return Response.json({ ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}
