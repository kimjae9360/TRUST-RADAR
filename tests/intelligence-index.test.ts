import { describe, expect, it } from 'vitest';
import { companies } from '../src/lib/catalog';
import { relatedCompanies, publicDocumentIndex, opportunityKind, opportunityStatus } from '../src/lib/intelligence-index';
import { emptyState, type Intelligence } from '../src/lib/domain';
import {applicationDeadline} from '../src/lib/server/opportunity-boards';
const record = (patch: Partial<Intelligence> = {}): Intelligence => ({ id:'a',title:'공식 자료',url:'https://www.genians.co.kr/investment/ir',summary:'',sourceId:'genians-ir',category:'competitor',country:'KR',agency:'Genians',publishedAt:null,deadline:null,collectedAt:'2026-12-01T00:00:00Z',lastSeenAt:'2026-12-01T00:00:00Z',hash:'x',versions:[],saved:false,stage:'inbox',owner:'',participation:'unknown',notes:'',...patch });
describe('connected intelligence', () => {
 it('preserves distinct attachments that share a landing-page source',()=>{
  const state=emptyState();const base={hash:'x',size:10,kind:'pdf',classification:'White Paper',visibility:'team' as const,ownerId:'x',text:'',storagePath:'',version:1,createdAt:'2026-12-01T00:00:00Z',originUrl:'https://www.kisa.or.kr/guide'};
  state.documents=[{...base,id:'full',name:'full-guide.pdf'},{...base,id:'summary',name:'summary-guide.pdf'}];
  expect(publicDocumentIndex(state)).toHaveLength(2);
 });
 it('only parses the application period and safely handles omitted years and invalid dates',()=>{
  expect(applicationDeadline('신청기간 2026.12.01 ~ 12.10')).toBe('2026-12-10');
  expect(applicationDeadline('신청: 2026.10.21.(수)~10.28.(수) 23:59')).toBe('2026-10-28');
  expect(applicationDeadline('신청기간 상시 접수 지원기간 2027.01.01 ~ 2027.12.31')).toBeNull();
  expect(applicationDeadline('신청기간 2026.12.01 ~ 별도 공지 지원기간 2027.01.01 ~ 2027.12.31')).toBeNull();
  expect(applicationDeadline('신청기간 2026.12.01 ~ 2026.13.10')).toBeNull();
 });
 it('keeps the newest registered copy for the same public source URL',()=>{
   const state=emptyState();state.records=[];state.companies=companies;
   const base={name:'test.pdf',hash:'x',size:5,kind:'pdf',classification:'Datasheet',visibility:'team' as const,ownerId:'x',text:'',storagePath:'',version:1,originUrl:'https://www.genians.co.kr/file.pdf',companyId:'genians'};
   state.documents=[{...base,id:'new',createdAt:'2026-12-01T00:00:00Z'},{...base,id:'old',createdAt:'2026-11-01T00:00:00Z'}];
   expect(publicDocumentIndex(state)[0].downloadUrl).toContain('id=new');
 });
 it('links Korean company aliases and exact official hosts without substring false positives', () => {
   expect(relatedCompanies(record({title:'지니언스 제로트러스트 신제품',url:'https://example.com/story'}),companies).map(c=>c.id)).toEqual(['genians']);
   expect(relatedCompanies(record({title:'Cisco systems announcement',url:'https://example.com/story',agency:'신문'}),companies).map(c=>c.id)).toEqual(['cisco']);
   expect(relatedCompanies(record({title:'discovery platform',url:'https://notgenians.co.kr.evil.example/story',agency:'신문'}),companies)).toEqual([]);
 });
 it('keeps reports distinct from company-authored IR and excludes media from documents', () => {
   const state=emptyState();state.companies=companies;
   state.records=[record({companyId:'genians',documents:[{title:'20261116_EUJUN.pdf',url:'https://www.genians.co.kr/20261116_EUJUN.pdf'},{title:'2026_Genians_IR_Book_KR.pdf',url:'https://www.genians.co.kr/ir.pdf'},{title:'Annual Meeting.mp4',url:'https://www.genians.co.kr/video.mp4'}]})];
   const docs=publicDocumentIndex(state);
   expect(docs).toHaveLength(2);expect(docs[0].kind).toBe('ir');
   expect(docs.find(d=>d.rawTitle.includes('EUJUN'))?.kind).toBe('analyst');
   expect(docs.find(d=>d.rawTitle.includes('EUJUN'))?.publishedAt).toBeNull();
 });
 it('deduplicates canonical document links while retaining source evidence', () => {
   const state=emptyState();state.companies=companies;state.records=[record({companyId:'genians',documents:[{title:'Data sheet',url:'https://www.genians.co.kr/product.pdf?utm_source=a'},{title:'Genian ZTNA Data sheet',url:'https://www.genians.co.kr/product.pdf'}]})];
   const docs=publicDocumentIndex(state);expect(docs).toHaveLength(1);expect(docs[0].title).toContain('ZTNA');expect(docs[0].sourceUrl).toContain('/investment/ir');
 });
 it('separates closed and unverified application periods; does not treat support term as deadline', () => {
   const now=Date.parse('2026-12-01T00:00:00Z');
   expect(opportunityStatus(record({deadline:'2026-09-14T14:59:59Z'}),now)).toBe('closed');
   expect(opportunityStatus(record({title:'핀테크 큐브 수시모집',deadline:null}),now)).toBe('unknown');
   expect(opportunityStatus(record({title:'2026 AI캠퍼스 참여기업 모집 (~11.15)',deadline:null}),now)).toBe('closed');
   expect(opportunityKind(record({title:'핀테크 보안지원 사업'}))).toBe('fintech');
 });
});
