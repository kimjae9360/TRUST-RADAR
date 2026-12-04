import fs from 'node:fs/promises';
const report=JSON.parse(await fs.readFile('data/library-import-report.json','utf8'));
const own=report.ownDocuments.find(d=>d.file.includes('제품기술서'));
const genian=report.imported.find(d=>d.file.endsWith('ZTNA_datasheet_2026.pdf'));
if(!own||!genian)throw new Error('Source documents must be imported first');
const source=(id,page)=>`/api/documents?id=${id}&inline=1#page=${page}`;
const entries=[
 ['syinnovation','Trust Gateway','identity','기기 인증서 mTLS와 모바일 사용자 바인딩. 외부 IdP 연동 범위는 별도 확인.',source(own.id,8)],
 ['syinnovation','Trust Gateway','device','PC·휴대폰의 위치·시간대·Wi-Fi·기기 보안 상태 교차 검증.',source(own.id,12)],
 ['syinnovation','Trust Gateway','access','L4 SSH·RDP, L7 HTTP·HTTPS 업무 서비스 접근 정책. 기존 업무 앱의 인증은 유지 가능.',source(own.id,3)],
 ['syinnovation','Trust Gateway','deployment','고객사 Internal Agent가 Gateway로 먼저 연결하는 역방향 연결. 제어 평면·데이터 평면 분리.',source(own.id,5)],
 ['syinnovation','Trust Gateway','passwordless','휴대폰 생체 인증·PIN으로 서명 승인. 생체·PIN 원문은 서버로 전달하지 않음. FIDO 인증 여부는 별도 확인.',source(own.id,5)],
 ['syinnovation','Trust Gateway','audit','접근 판정·근거·관리자 작업 기록 조회. SIEM 외부 전송은 협의 후 개발 항목.',source(own.id,14)],
 ['genians','Genian ZTNA v6.0 (2026 데이터시트)','identity','Portal Login, RADIUS, AD/LDAP, SAML, OIDC, 생체인증(FIDO) 지원 표기.',source(genian.id,1)],
 ['genians','Genian ZTNA v6.0 (2026 데이터시트)','access','사용자·단말·애플리케이션 기반 세분화된 접근 정책과 ABAC 표기.',source(genian.id,1)],
 ['genians','Genian ZTNA v6.0 (2026 데이터시트)','device','백신 설치·동작, 필수 소프트웨어, OS 보안 설정 등 단말 신뢰 검증 표기.',source(genian.id,5)],
 ['genians','Genian ZTNA v6.0 (2026 데이터시트)','audit','상황별 접근 통제와 세션 로깅·감사 표기.',source(genian.id,5)],
 ['genians','Genian ZTNA v6.0 (2026 데이터시트)','deployment','온프레미스·Cloud SaaS. Controller, Access Gateway, Agent 구성과 지원 환경 표기.',source(genian.id,4)],
];
for(const [companyId,product,feature,value,ref]of entries){const r=await fetch('http://127.0.0.1:3000/api/workspace',{method:'POST',headers:{Origin:'http://127.0.0.1:3000','Content-Type':'application/json'},body:JSON.stringify({action:'product-evidence',companyId,product,feature,value,source:ref,status:'confirmed'})});if(!r.ok)throw new Error(await r.text());}
console.log('Saved document-backed product comparison entries:',entries.length);
