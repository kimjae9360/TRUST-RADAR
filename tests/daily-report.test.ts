import {describe,it,expect} from 'vitest';
import {emptyState} from '../src/lib/domain';
import {ingest} from '../src/lib/server/pipeline';
import {dailyReportDraft,ensureDailyReport,koreanDate} from '../src/lib/server/daily-report';
describe('daily intelligence reports',()=>{
 it('uses the Korean date and preserves already reviewed reports',()=>{
  const s=emptyState();const now=new Date('2026-11-30T15:00:00Z');
  expect(koreanDate(now)).toBe('2026-12-01');expect(ensureDailyReport(s,now)).toBe(true);
  s.reports[0].status='reviewed';s.reports[0].body='Reviewed evidence';
  expect(ensureDailyReport(s,now)).toBe(false);expect(s.reports).toHaveLength(1);expect(s.reports[0].body).toBe('Reviewed evidence');
 });
 it('excludes foreign grants and unrelated domestic programs; labels output as draft',()=>{
  const s=emptyState();const common={summary:'공개 원문에서 확인한 실제 지원사업 조건',agency:'테스트 전용',sourceId:'test',publishedAt:'2026-12-01T00:00:00Z',deadline:null};
  ingest(s,[{...common,title:'식품기업 홍보영상 지원',url:'https://example.com/food',country:'KR',category:'opportunity'},{...common,title:'제로트러스트 실증',url:'https://example.com/overseas',country:'GLOBAL',category:'opportunity'},{...common,title:'핀테크 입주기업 모집',url:'https://example.com/fintech',country:'KR',category:'opportunity'}]);
  const r=dailyReportDraft(s,new Date('2026-12-01T01:00:00Z'));
  expect(r.status).toBe('draft');expect(r.body).toContain('핀테크 입주기업');expect(r.body).not.toContain('식품기업');expect(r.body).not.toContain('example.com/overseas');
 });
});
