const documents=[
 ['pribit','PRIBIT PacketGo·Connect 제품소개서 (ISEC 공개 자료)','https://www.isecconference.org/data_file/exhibitor/385171704_1347.pdf'],
 ['pribit','PRIBIT Connect 2.0 인증보고서 CR-23-14','https://itscc.kr/file/download.do?file=KPR100000002103'],
 ['sga솔루션즈','SGA솔루션즈 2025 IR Book (한국거래소)','https://kind.krx.co.kr/external/dst/irReference/17754/2025_SGA%EC%86%94%EB%A3%A8%EC%85%98%EC%A6%88_IRBook_251121_.pdf.pdf'],
 ['소프트캠프','SHIELD AI Gateway 제품소개서·브로슈어','https://www.softcamp.co.kr/files/brochures/shieldaigateway-brochure.pdf'],
 ['모니터랩','모니터랩 2025년 3분기 IR 발표자료 (한국거래소)','https://kind.krx.co.kr/external/dst/irReference/17764/%28%2725.3Q%29%EB%AA%A8%EB%8B%88%ED%84%B0%EB%9E%A9_IR.PDF'],
 ['피앤피시큐어','피앤피시큐어 통합 제품소개서·브로슈어 (전시사 공개 자료)','https://oemfile.informamarkets-info.com/FileUpload/2025SEC_39523/20241004092816167.pdf'],
 ['휴네시온','휴네시온 IR Book (한국거래소 2025.11)','https://kind.krx.co.kr/external/dst/irReference/17763/%ED%9C%B4%EB%84%A4%EC%8B%9C%EC%98%A8_IR%20BOOK_%EC%9C%A0%EC%95%88%ED%83%80%EC%A6%9D%EA%B6%8C1124.pdf'],
];
for(const [companyId,title,url]of documents){const r=await fetch('http://127.0.0.1:3000/api/workspace',{method:'POST',headers:{Origin:'http://127.0.0.1:3000','Content-Type':'application/json'},body:JSON.stringify({action:'public-document-link',companyId,title,url})});if(!r.ok)throw new Error(await r.text());console.log('Registered',title);}
