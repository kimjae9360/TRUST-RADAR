import {it,expect} from 'vitest';
import {documentKind,uniqueOpportunityRecords,opportunityStatus,relevantOpportunity} from '../src/lib/intelligence-index';
import type {Intelligence} from '../src/lib/domain';
const row=(patch:Partial<Intelligence>={}):Intelligence=>({id:'one',title:'KDB NextONE 14기',summary:'',url:'https://example.com/one',sourceId:'bank-programs',agency:'테스트',country:'KR',category:'opportunity',publishedAt:null,deadline:'2026-12-18',collectedAt:'2026-12-04T00:00:00Z',lastSeenAt:'2026-12-04T00:00:00Z',hash:'x',versions:[],saved:false,stage:'inbox',owner:'',notes:'',participation:'unknown',...patch});
it('counts the same KDB cohort once across sources while keeping separate regional cohorts',()=>{
 const curated=row({id:'curated',sourceIds:['manual-research'],summary:'공식 PDF 세부 확인',schedule:[{date:'2026-12-18',time:'18:00',kind:'deadline',label:'신청 마감',certainty:'confirmed',sourceUrl:'https://example.com/one'}]});
 const other=row({id:'other',url:'https://example.com/two',title:'2027년 상반기 KDB NextONE 14기 스타트업 모집'});
 const busan=row({id:'busan',url:'https://example.com/three',title:'KDB NextONE 부산 6기'});
 const separate=row({id:'next',title:'KDB NextONE 15기',url:'https://example.com/next'});
 expect(uniqueOpportunityRecords([other,curated,busan,separate]).map(r=>r.id)).toEqual(['curated','busan','next']);
 expect(other.title).toBe('2027년 상반기 KDB NextONE 14기 스타트업 모집');
});
it('recognizes underscored IR filenames before creating readable titles',()=>{
 expect(documentKind('2026_Genians_IR_Book_KR.pdf','https://example.com/2026_Genians_IR_Book_KR.pdf')).toBe('ir');
});
it('uses an explicitly verified deadline time instead of assuming end of day',()=>{
 const r=row({schedule:[{date:'2026-12-18',time:'18:00',kind:'deadline',label:'마감',certainty:'confirmed',sourceUrl:'https://example.com/one'}]});
 expect(opportunityStatus(r,Date.parse('2026-12-18T09:01:00Z'))).toBe('closed');
});
it('includes named startup incubators while excluding provider recruitment and unrelated sectors',()=>{
 expect(relevantOpportunity(row({title:'서울창업센터 입주기업 모집'}))).toBe(true);
 expect(relevantOpportunity(row({title:'디캠프 배치 참여기업 모집'}))).toBe(true);
 expect(relevantOpportunity(row({title:'서울창업허브 스케일업센터 파트너스 모집'}))).toBe(false);
 expect(relevantOpportunity(row({title:'서울창업허브 바이오 입주기업 모집'}))).toBe(false);
});
