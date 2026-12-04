import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import {
  authorize,
  errorResponse,
  sameOrigin,
  ApiError,
} from "@/lib/server/auth";
import { readState, mutateState, adminClient, audit } from "@/lib/server/store";
import { validateFile, safePublicUrl } from "@/lib/domain";
import { hashText } from "@/lib/server/pipeline";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const actor = await authorize(request, true);
    if (
      Number(request.headers.get("content-length") ?? 0) >
      (actor.local ? 51 : 5) * 1024 * 1024
    )
      throw new ApiError(413, "업로드 크기 초과");
    const form = await request.formData();
    const file = form.get("file");
    if (
      !(file instanceof File) ||
      file.size > (actor.local ? 50 : 4) * 1024 * 1024
    )
      throw new ApiError(
        400,
        "파일을 확인하세요. 운영 업로드 한도는 4MB입니다.",
      );
    const bytes = Buffer.from(await file.arrayBuffer());
    const kind = validateFile(
      file.name,
      bytes,
      (actor.local ? 50 : 4) * 1024 * 1024,
    );
    const hash = hashText(bytes.toString("base64"));
    const companyId = String(form.get("companyId") ?? "") || undefined;
    const existing = await readState(actor.local);
    if (
      companyId &&
      companyId !== "syinnovation" &&
      !existing.companies.some((c) => c.id === companyId)
    )
      throw new ApiError(400, "등록된 기업을 선택하세요.");
    const originUrl = String(form.get("originUrl") ?? "").slice(0, 5000);
    if (originUrl && !safePublicUrl(originUrl))
      throw new ApiError(400, "공개 HTTPS 출처를 확인하세요.");
    const visibility =
      form.get("visibility") === "private" ? "private" : "team";
    const duplicate = existing.documents.find(
      (d) =>
        d.ownerId === actor.id &&
        d.hash === hash &&
        d.name === file.name &&
        d.visibility === visibility &&
        d.companyId === companyId,
    );
    if (duplicate)
      return Response.json({ ok: true, duplicate: true, id: duplicate.id });
    const id = crypto.randomUUID();
    const storagePath = `${actor.id}/${id}`;
    if (actor.local) {
      const folder = path.resolve("data/uploads", actor.id);
      await mkdir(folder, { recursive: true });
      await writeFile(path.join(folder, id), bytes);
    } else {
      const { error } = await adminClient()
        .storage.from("documents")
        .upload(storagePath, bytes, {
          contentType: "application/octet-stream",
          upsert: false,
        });
      if (error) throw new Error(error.message);
    }
    await mutateState(actor.local, (state) => {
      state.documents.unshift({
        id,
        name: file.name.replace(/[\x00-\x1f]/g, "").slice(0, 200),
        hash,
        size: file.size,
        kind,
        classification: String(form.get("classification") ?? "Other").slice(
          0,
          50,
        ),
        visibility: form.get("visibility") === "private" ? "private" : "team",
        ownerId: actor.id,
        createdAt: new Date().toISOString(),
        text: kind === "text" ? bytes.toString("utf8").slice(0, 200000) : "",
        storagePath,
        companyId,
        originUrl: originUrl || undefined,
        publisher:
          String(form.get("publisher") ?? "").slice(0, 100) || undefined,
        sourceGroup:
          form.get("sourceGroup") === "company"
            ? "company"
            : form.get("sourceGroup") === "institution"
              ? "institution"
              : undefined,
        originObservedAt: /^\d{4}-\d{2}-\d{2}$/.test(
          String(form.get("originObservedAt") ?? ""),
        )
          ? String(form.get("originObservedAt"))
          : undefined,
        extractionStatus:
          kind === "text"
            ? "complete"
            : kind === "hwp"
              ? "unsupported"
              : "pending",
        version:
          1 +
          Math.max(
            0,
            ...state.documents
              .filter((d) => d.name === file.name && d.ownerId === actor.id)
              .map((d) => d.version),
          ),
      });
      audit(state, "document:upload", actor.id);
    });
    return Response.json({
      ok: true,
      id,
      extraction: kind === "text" ? "complete" : "pending-worker",
    });
  } catch (e) {
    return errorResponse(e);
  }
}
export async function GET(request: Request) {
  try {
    const actor = await authorize(request);
    const id = new URL(request.url).searchParams.get("id");
    const state = await readState(actor.local);
    const query = new URL(request.url).searchParams.get("query");
    if (query !== null) {
      const q = query.slice(0, 200).toLowerCase();
      const documents = state.documents
        .filter(
          (d) =>
            (actor.public ||
              d.visibility === "team" ||
              d.ownerId === actor.id ||
              actor.role === "admin") &&
            `${d.name} ${d.classification} ${d.text}`.toLowerCase().includes(q),
        )
        .map((d) => {
          const at = d.text.toLowerCase().indexOf(q);
          return {
            ...d,
            storagePath: "",
            text: d.text.slice(
              Math.max(0, at - 150),
              Math.max(0, at - 150) + 20000,
            ),
          };
        });
      return Response.json(
        { documents },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    const doc = state.documents.find((d) => d.id === id);
    if (!doc) throw new ApiError(404, "문서를 찾을 수 없습니다.");
    if (
      !actor.public &&
      doc.visibility === "private" &&
      doc.ownerId !== actor.id &&
      actor.role !== "admin"
    )
      throw new ApiError(403, "문서 접근 권한이 없습니다.");
    let bytes: Uint8Array;
    if (actor.local)
      bytes = await readFile(path.resolve("data/uploads", doc.storagePath));
    else {
      const { data, error } = await adminClient()
        .storage.from("documents")
        .download(doc.storagePath);
      if (error) {
        if (doc.originUrl && doc.visibility === 'team' && /^https:\/\//.test(doc.originUrl)) return Response.redirect(doc.originUrl, 302);
        throw new ApiError(404, '파일이 아직 클라우드에 동기화되지 않았습니다.');
      }
      bytes = new Uint8Array(await data.arrayBuffer());
    }
    const inline =
      doc.kind === "pdf" &&
      new URL(request.url).searchParams.get("inline") === "1";
    return new Response(bytes as BodyInit, {
      headers: {
        "Content-Type": inline ? "application/pdf" : "application/octet-stream",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(doc.name)}`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
