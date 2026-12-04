import { workerAuthorized } from "@/lib/server/worker-auth";
import { collectDue } from "@/lib/server/collect";
import { monitorDue } from "@/lib/server/monitor";
import {
  errorResponse,
  ApiError,
  localAllowed,
  type Actor,
} from "@/lib/server/auth";
import { mutateState } from "@/lib/server/store";
import {ensureDailyReport} from '@/lib/server/daily-report';
export const runtime = "nodejs";
export const maxDuration = 180;
export async function GET(request: Request) {
  try {
    if (process.env.VERCEL) throw new ApiError(409, "Vercel에서는 수집기를 실행하지 않습니다.");
    if (!workerAuthorized(request))
      throw new ApiError(401, "스케줄러 인증 실패");
    const actor: Actor = {
      id: "scheduler",
      email: "scheduler",
      role: "admin",
      local: localAllowed(request),
    };
    await mutateState(actor.local, (s) => {
      s.lastSchedulerAt = new Date().toISOString();
    });
    const results = await collectDue(actor);
    const companies = await monitorDue(actor);
    await mutateState(actor.local, (s) => {
      for (const r of s.records) {
        if (!r.saved || !r.deadline) continue;
        const remaining = Date.parse(r.deadline) - Date.now();
        const id = `deadline:${r.id}:${r.deadline}:${s.settings.deadlineDays}`;
        if (
          remaining > 0 &&
          remaining < s.settings.deadlineDays * 86400000 &&
          !s.notifications.some((n) => n.id === id)
        )
          s.notifications.unshift({
            id,
            title: `마감 예정: ${r.title}`,
            createdAt: new Date().toISOString(),
            read: false,
            recordId: r.id,
          });
      }
      const hour=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Asia/Seoul'}).format(new Date()));
      if(hour>=9)ensureDailyReport(s);
    });
    return Response.json({ results, companies });
  } catch (e) {
    return errorResponse(e);
  }
}
