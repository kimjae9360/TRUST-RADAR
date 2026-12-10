import { load } from 'cheerio';
import { companies } from '../catalog';
import type { Source, Incoming } from '../domain';
import { safePublicUrl } from '../domain';
import { boundedFetch } from './network';
export function extractPublicDocuments(html:string,base:string){
 const $=load(html);const docs=new Map<string,{title:string;url:string}>();
 $('a[href]').each((_,a)=>{const href=$(a).attr('href')??'';if(!/\.(pdf|docx?|pptx?|hwpx?)(?:[?#]|$)|\/static-files\/|\/data-sheets\/|\/white-papers\//i.test(href))return;try{const url=new URL(href,base).toString();if(!safePublicUrl(url))return;const title=($(a).attr('aria-label')||$(a).attr('title')||$(a).text()||decodeURIComponent(new URL(url).pathname.split('/').pop()??'PDF')).replace(/\s+/g,' ').trim().slice(0,180);if(/mp4|webcast|listen to/i.test(title))return;const prev=docs.get(url);if(!prev||title.length>prev.title.length)docs.set(url,{title,url});}catch{}});
 return [...docs.values()].slice(0,60);
}
// Homepages that answer with a redirect; collection starts at the page they point to.
const LANDING:Record<string,string>={'https://www.ahnlab.com':'https://www.ahnlab.com/ko','https://www.monitorapp.com':'https://www.monitorapp.com/en','https://www.akamai.com':'https://www.akamai.com/ko','https://www.microsoft.com':'https://www.microsoft.com/ko-kr'};
export async function collectCompanyPublic(source:Source):Promise<Incoming[]>{
 const company=companies.find(c=>c.id===source.companyId);if(!company)throw new Error('등록되지 않은 기업의 수집 요청');
 const base=LANDING[company.url]??company.url;let robots='';
 try{robots=(await boundedFetch(new URL('/robots.txt',base).toString(),{},200_000)).text;}catch(e){if(!(e instanceof Error)||!/HTTP 404/.test(e.message))throw new Error('robots 확인 실패 · 자동 수집 보류');}
 const blocked=(url:string)=>robots.split('\n').some(l=>{const rule=l.match(/^\s*disallow:\s*(\S+)/i)?.[1];return rule&&new URL(url).pathname.startsWith(rule)});
 if(blocked(base))throw new Error('robots 정책에서 홈페이지 수집 제한');
 const response=await boundedFetch(base,{},3_000_000);const $=load(response.text);
 const description=($('meta[name="description"]').attr('content')||$('meta[property="og:description"]').attr('content')||'').replace(/\s+/g,' ').trim();
 let documents=extractPublicDocuments(response.text,base);
 const pages=[...new Set($('a[href]').map((_,a)=>{try{const url=new URL($(a).attr('href')??'',base);return url.hostname===new URL(base).hostname&&/resource|download|brochure|datasheet|genian-ztna|product\/ztna|company\/summary|자료실|소개서/i.test(url.pathname+' '+$(a).text())&&!blocked(url.toString())?url.toString():null;}catch{return null}}).get())].slice(0,3);
 for(const url of pages){try{const page=await boundedFetch(url,{},3_000_000);documents=documents.concat(extractPublicDocuments(page.text,url));}catch{/* One resource page failure does not discard verified homepage links. */}}
 if(!description&&!documents.length)throw new Error('공개 소개·문서 링크가 없거나 동적 렌더링 필요');
 return[{title:company.name+' 공식 기업·제품 자료',summary:description||'공식 홈페이지 공개 문서 링크',url:base,sourceId:source.id,agency:company.name,country:company.country,category:'competitor',companyId:company.id,publishedAt:null,deadline:null,documents:[...new Map(documents.map(d=>[d.url,d])).values()],topic:'company-profile'}];
}
