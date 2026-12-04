"use client";
import {useState, type ReactNode} from 'react';
import {FileText,Download,Printer,RefreshCw,Trash2,ExternalLink} from 'lucide-react';
import type {Workspace} from '@/lib/domain';
import {formatDate,safePublicUrl} from '@/lib/domain';
import {useLocale} from './context';
import {Button} from './ui/button';
import {downloadText} from './management';
function Inline({text}:{text:string}){
 const nodes:ReactNode[]=[];const token=/\[([^\]]+)\]\((?:<([^>]+)>|([^\s)]+))\)|\*\*([^*]+)\*\*/g;let end=0;
 for(const m of text.matchAll(token)){nodes.push(text.slice(end,m.index));if(m[4])nodes.push(<strong key={m.index}>{m[4]}</strong>);else{const url=m[2]??m[3];nodes.push(safePublicUrl(url)||/^\/api\/documents\?id=[a-f0-9-]+(?:&inline=1)?(?:#page=\d+)?$/i.test(url)?<a key={m.index} href={url} target="_blank" rel="noopener noreferrer">{m[1]}<ExternalLink size={10}/></a>:m[1])}end=m.index!+m[0].length;}nodes.push(text.slice(end));return <>{nodes}</>;
}
export function ReportBody({body}:{body:string}){
 const lines=body.split('\n');const blocks:ReactNode[]=[];
 for(let i=0;i<lines.length;i++){const line=lines[i].trim();if(!line)continue;
  const heading=line.match(/^(#{1,3})\s+(.+)/);if(heading){const content=<Inline text={heading[2]}/>;blocks.push(heading[1].length===1?<h2 key={i}>{content}</h2>:heading[1].length===2?<h3 key={i}>{content}</h3>:<h4 key={i}>{content}</h4>);continue;}
  if(line.startsWith('|')){const rows:string[][]=[];const key=i;while(i<lines.length&&lines[i].trim().startsWith('|')){const cells=lines[i].trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());if(!cells.every(c=>/^:?-+:?$/.test(c)))rows.push(cells);i++}i--;blocks.push(<div className="report-table-scroll" key={key}><table><thead><tr>{rows[0]?.map((c,n)=><th key={n}><Inline text={c}/></th>)}</tr></thead><tbody>{rows.slice(1).map((r,n)=><tr key={n}>{r.map((c,k)=><td key={k}><Inline text={c}/></td>)}</tr>)}</tbody></table></div>);continue;}
  if(/^[-*] /.test(line)){const list:string[]=[];const key=i;while(i<lines.length&&/^[-*] /.test(lines[i].trim()))list.push(lines[i++].trim().slice(2));i--;blocks.push(<ul key={key}>{list.map((s,n)=><li key={n}><Inline text={s}/></li>)}</ul>);continue;}
  blocks.push(<p key={i}><Inline text={line}/></p>);
 }return <div className="report-document-body">{blocks}</div>;
}
export function ReportsWorkspace({state,action,canWrite}:{state:Workspace;action:(v:Record<string,unknown>)=>void;canWrite:boolean}){
 const {t,lang}=useLocale();const [selected,setSelected]=useState<string|null>(null);const report=state.reports.find(r=>r.id===selected)??state.reports[0];
 return <div className="reports-workspace"><div className="reports-toolbar"><span>{t('매일 오전 9시 · 국내 제로트러스트·핀테크와 경쟁사 분석','Daily 09:00 KST · Korean programs and company analysis')}</span><Button disabled={!canWrite} onClick={()=>action({action:'daily-report'})}><RefreshCw size={14}/>{t('오늘 근거집계 초안','Generate today’s draft')}</Button></div><div className="reports-layout"><aside className="report-archive"><h2>{t('동향 보고서','Intelligence reports')}</h2>{state.reports.map(r=><button key={r.id} className={r.id===report?.id?'selected':''} onClick={()=>setSelected(r.id)}><span><FileText size={14}/>{r.kind==='daily'?t('일간 보고서','Daily report'):t('검토 보고서','Review report')}</span><strong>{r.title}</strong><small>{formatDate(r.createdAt,lang)} · {r.status==='reviewed'?t('분석 보고서','Analysis'):t('집계 초안','Evidence draft')}</small></button>)}</aside>{report?<section className="report-reading-area"><div className="report-actions"><span>v{report.version??1} · {report.status==='reviewed'?t('분석 보고서','Analysis'):t('자동 근거집계 초안','Automatic evidence draft')}</span><Button size="sm" onClick={()=>downloadText(report.body,`${report.title}.md`)}><Download size={13}/>Markdown</Button><Button size="sm" onClick={()=>window.print()}><Printer size={13}/>{t('인쇄·PDF 저장','Print / save PDF')}</Button><Button variant="ghost" size="icon" disabled={!canWrite} aria-label={t('보고서 삭제','Delete report')} onClick={()=>action({action:'report-delete',id:report.id})}><Trash2 size={14}/></Button></div><article className="report-paper"><header><span>SYINNOVATION</span><span>{report.date??report.createdAt.slice(0,10)}</span></header><div className="report-cover"><small>{t('사업·제품·경쟁 환경 분석','Business, product & competitive intelligence')}</small><h2>{report.title}</h2><p>Trust Gateway · {t('국내 제로트러스트·핀테크 사업과 국내·해외 경쟁사','Korean zero-trust and fintech programs; Korean and global companies')}</p></div><ReportBody body={report.body}/></article></section>:<section className="empty-state"><FileText size={25}/><h3>{t('동향 보고서 작성','Create an intelligence report')}</h3><Button disabled={!canWrite} onClick={()=>action({action:'daily-report'})}>{t('오늘 초안 생성','Generate today’s draft')}</Button></section>}</div></div>;
}
