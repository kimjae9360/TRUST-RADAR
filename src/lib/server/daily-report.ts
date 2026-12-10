import type {Workspace,Intelligence} from '../domain';
import {domesticSecurityNews,relevantOpportunity,opportunityStatus,applicationReview} from '../intelligence-index';
const cell=(s:string)=>s.replace(/\|/g,' / ').replace(/\s+/g,' ').trim();
const link=(label:string,url:string)=>`[${cell(label)}](<${url}>)`;
export function koreanDate(at:Date){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul'}).format(at)}
export function dailyReportDraft(state:Workspace,at=new Date()){
 const date=koreanDate(at),now=at.getTime(),since=now-86400000;
 const recent=(r:Intelligence)=>Date.parse(r.publishedAt??r.collectedAt)>=since&&Date.parse(r.publishedAt??r.collectedAt)<=now;
 const news=state.records.filter(domesticSecurityNews).filter(recent).sort((a,b)=>(b.publishedAt??b.collectedAt).localeCompare(a.publishedAt??a.collectedAt)).slice(0,12);
 const opportunities=state.records.filter(relevantOpportunity).filter(r=>r.decision!=='skipped').filter(r=>opportunityStatus(r,now)!=='closed').sort((a,b)=>(a.deadline??'9999').localeCompare(b.deadline??'9999')).slice(0,12);
 const changes=state.records.filter(r=>r.companyId&&(r.versions?.some(v=>Date.parse(v.observedAt)>=since)||Date.parse(r.collectedAt)>=since)).slice(0,12);
 const records=[...new Map([...news,...opportunities,...changes].map(r=>[r.id,r])).values()];
 const lines=[`# 제로트러스트 사업·시장 동향 보고서`,``,`${date} · SYINNOVATION · 일간 근거집계 초안`,``, `검토 범위: 최근 24시간 국내 보안 뉴스, 국내 제로트러스트·핀테크 사업, 국내·해외 기업 공식 자료. 자료 발행일과 확인일은 구분합니다.`,``,`## 1. 핵심 요약`,``, `- 확인된 국내 보안 기사 ${news.length}건, 마감 전·기간 미확인 관련 사업 ${opportunities.length}건, 최근 기업 자료·변경 ${changes.length}건.`,`- 이 문서는 출처 기반 자동 집계 초안입니다. 기사 사실 확인과 사업 적격성 판단을 마친 분석 보고서와 구분합니다.`,``,`## 2. 국내 지원·투자 기회`,``,`| 사업 | 기관 | 마감·접수기간 | 지원 전 확인 |`,`|---|---|---|---|`];
 for(const r of opportunities)lines.push(`| ${link(r.title,r.url)} | ${cell(r.agency)} | ${r.deadline??'원문 확인 필요'} | ${cell(applicationReview(r,state.settings.businessProfile,now).join(' / '))} |`);
 if(!opportunities.length)lines.push(``,`현재 데이터에서 마감 전인 관련 공고를 확인하지 못했습니다. 수집 미연결·실패 기관이 있으므로 전국에 사업이 없다는 뜻은 아닙니다.`);
 lines.push(``,`## 3. 국내 보안사고·접근보안 동향`,``,`기사 제목과 발행 출처를 확인한 목록입니다. 피해 범위·원인·대응은 원문 교차 확인 전 확정하지 않습니다.`);
 for(const r of news)lines.push(``,`### ${cell(r.title)}`,`- 발행처: ${cell(r.agency)}`,`- 발행일: ${r.publishedAt?.slice(0,10)??'미제공'}`,`- ${link('원문',r.url)}`);
 if(!news.length)lines.push(``,`검토 기간에 해당하는 국내 보안 기사를 확인하지 못했습니다.`);
 lines.push(``,`## 4. 경쟁사·제품·문서 변화`,``,`| 기업 | 확인 자료·변화 | 확인일 |`,`|---|---|---|`);
 for(const r of changes)lines.push(`| ${cell(state.companies.find(c=>c.id===r.companyId)?.name??r.agency)} | ${link(r.title,r.url)} | ${r.collectedAt.slice(0,10)} |`);
 if(!changes.length)lines.push(``,`검토 기간에 새로 확인된 기업 자료가 없습니다.`);
 lines.push(``,`## 5. Trust Gateway 검토 과제`,``,`- 회사 조건: ${state.settings.businessProfile?`개업일 ${state.settings.businessProfile.startedAt}, ${cell(state.settings.businessProfile.region)}, ${cell(state.settings.businessProfile.officeSupport)}`:'회사 정보 확인 필요'}.`,`- 창업 업력의 기준일, 핀테크 사업 정의, 공급기업·수요기업 구분, 기존 입주 지원과의 중복 수혜 제한을 공고별로 확인합니다.`,`- 제품 비교는 버전·구성·라이선스와 문서 페이지 근거로 검토합니다. 확인되지 않은 기능을 미지원으로 단정하지 않습니다.`,`- 기기·사용자 바인딩, PC·휴대폰 교차 검증, 접근 정책과 감사 기록이 사고 시나리오에 어떻게 적용되는지 검토합니다. 제로트러스트가 사고를 반드시 막는다고 가정하지 않습니다.`,``,`## 6. 다음 행동`,``,`| 우선순위 | 검토 내용 | 근거 |`,`|---|---|---|`,`| 1 | 마감 전 지원사업의 업력·중복수혜·신청서류 확인 | 위 지원사업 원문 |`,`| 2 | 새 경쟁사 자료의 제품 버전·인증·구성 비교 | 기업 분석·제품 비교표 |`,`| 3 | 국내 사고 원인과 Trust Gateway 통제 경계 대조 | 원문·제품기술서 |`,``,`## 7. 근거 범위와 누락 가능성`,``,`수집 기준 ${at.toISOString()}. 정상 연결된 공개 소스만 반영했습니다. 로그인·양식·차단을 우회하지 않았습니다. 공개 문서의 최초 공개일과 실제 사업 시작일은 다를 수 있습니다.`);
 const failed=state.sources.filter(s=>s.enabled&&s.error);if(failed.length)lines.push(``,`확인이 필요한 소스: ${failed.map(s=>`${s.name} (${s.error})`).join('; ')}`);
 return{id:`daily:${date}`,title:`${date} 제로트러스트 동향 보고서`,createdAt:at.toISOString(),body:lines.join('\n'),recordIds:records.map(r=>r.id),kind:'daily' as const,date,status:'draft' as const,version:1};
}
export function ensureDailyReport(state:Workspace,at=new Date()){
 const date=koreanDate(at);if(state.reports.some(r=>r.kind==='daily'&&r.date===date))return false;
 state.reports.unshift(dailyReportDraft(state,at));return true;
}
