import { z } from "zod";
import { workerAuthorized } from "@/lib/server/worker-auth";
import { cloudWorkerAuthorized } from "@/lib/server/cloud-worker-auth";
import { mutateState, readState, adminClient } from "@/lib/server/store";
import {
  ApiError,
  errorResponse,
  authorize,
  sameOrigin,
} from "@/lib/server/auth";
import { validateFile } from "@/lib/domain";
import { createHash } from "node:crypto";
import {
  mergeCollectedRows,
  mergeCollectedBase,
  syncedTooRecently,
} from "@/lib/server/sync-merge";
import { readJson } from "@/lib/server/compress";
export const runtime = "nodejs";
const row = z.object({ id: z.string().min(1).max(300) }).passthrough();
const payload = z.discriminatedUnion("part", [
  z.object({
    part: z.enum(["records", "documents"]),
    rows: z.array(row).max(500),
  }),
  z.object({
    part: z.literal("base"),
    state: z.record(z.string(), z.unknown()),
  }),
  z.object({
    part: z.literal("complete"),
    localRevision: z.number().int().nonnegative(),
  }),
]);
export async function POST(request: Request) {
  try {
    if (!workerAuthorized(request) && !(await cloudWorkerAuthorized(request))) {
      sameOrigin(request);
      await authorize(request, true, true);
    }
    if (Number(request.headers.get("content-length") ?? 0) > 4_000_000)
      throw new ApiError(413, "동기화 요청 크기 초과");
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await request.formData();
      const id = z.string().uuid().parse(form.get("id"));
      const file = form.get("file");
      if (!(file instanceof File) || file.size > 3_800_000)
        throw new ApiError(413, "파일은 3.8MB 이하만 동기화합니다.");
      const state = await readState(false);
      const doc = state.documents.find((d) => d.id === id);
      if (!doc) throw new ApiError(404, "문서 없음");
      const bytes = Buffer.from(await file.arrayBuffer());
      validateFile(doc.name, bytes, 3_800_000);
      if (createHash("sha256").update(bytes).digest("hex") !== doc.hash)
        throw new ApiError(422, "문서 해시 불일치");
      const storagePath = `sync/${id}/${doc.hash}.${doc.kind}`;
      const { error } = await adminClient()
        .storage.from("documents")
        .upload(storagePath, bytes, {
          upsert: true,
          contentType: "application/octet-stream",
        });
      if (error) throw new ApiError(502, "문서 저장 실패");
      return Response.json({ ok: true, hash: doc.hash });
    }
    const input = payload.parse(await readJson(request));
    const result = await mutateState(false, (s) => {
      if (input.part === "records" || input.part === "documents") {
        return { count: mergeCollectedRows(s, input.part, input.rows) };
      }
      if (input.part === "base") {
        // "base" opens every sync, so an early one is turned away before anything is written.
        if (syncedTooRecently(s.publishedAt))
          throw new ApiError(429, "동기화는 1시간에 한 번만 받습니다.");
        mergeCollectedBase(s, input.state);
        return { accepted: true };
      }
      if (input.part !== "complete")
        throw new ApiError(422, "동기화 작업을 확인하세요.");
      s.publishedAt = new Date().toISOString();
      return { publishedAt: s.publishedAt, localRevision: input.localRevision };
    });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error);
  }
}
