// Self-paced HEAT certificate: generated locally from a passing assessment.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function certificateName(value){return typeof value==='string'?value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/gu,' ').trim():''}
export function restoreCertificate(raw){
 if(!raw||typeof raw!=='object')return null;
 const name=certificateName(raw.name);
 if(!name||[...name].length>80||!/^HEAT-\d{8}-[A-F0-9]{12}$/.test(raw.id)||!/^\d{4}-\d{2}-\d{2}$/.test(raw.date)||Number.isNaN(Date.parse(raw.date+'T12:00:00Z')))return null;
 return {name,id:raw.id,date:raw.date};
}
export function certificateForm(lang){const z=lang==='zh';return '<section class="heat-certificate-info heat-certificate-generator"><h2>'+(z?'生成你的 HEAT 课程证书':'Create your HEAT course certificate')+'</h2><p>'+(z?'你已通过最终综合测评。填写希望印在证书上的姓名，即可自动生成并下载证书。':'You have passed the final assessment. Enter the name you would like on your certificate to generate and download it.')+'</p><form id="heat-certificate-form" novalidate><label for="heat-certificate-name">'+(z?'证书姓名':'Name on certificate')+'</label><input id="heat-certificate-name" name="certificate-name" type="text" autocomplete="name" maxlength="160" required aria-describedby="heat-certificate-help heat-certificate-status"><p id="heat-certificate-help">'+(z?'支持中文或英文姓名，最多80个字符。姓名只保存在当前浏览器。':'Chinese and English names are supported, up to 80 characters. Your name is stored only in this browser.')+'</p><button class="btn red" type="submit">'+(z?'生成证书':'Generate certificate')+'</button></form><p id="heat-certificate-status" role="status" aria-live="polite"></p><div id="heat-certificate-output" hidden></div></section>'}
export function certificateSvg(record,result,version){
 const weight=[...record.name].reduce((sum,c)=>sum+(/[^\u0000-\u024f]/.test(c)?1:.57),0),nameSize=Math.min(76,1540/Math.max(weight,1));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1697" viewBox="0 0 2400 1697" role="img" aria-labelledby="certificate-title certificate-desc">
 <title id="certificate-title">HEAT course certificate — ${esc(record.name)}</title><desc id="certificate-desc">${esc(record.name)} passed the HEAT final knowledge assessment with ${result.percent}%. Date: ${esc(record.date)}. Certificate: ${esc(record.id)}. Signed Raven Long.</desc>
 <rect width="2400" height="1697" fill="#faf8f2"/><path d="M0 0H2400V35H0Z" fill="#17252a"/><path d="M0 0H35V1697H0Z" fill="#17252a"/><rect x="85" y="85" width="2230" height="1527" fill="none" stroke="#ad8b53" stroke-width="3"/><rect x="105" y="105" width="2190" height="1487" fill="none" stroke="#d5c9b5"/>
 <g font-family="Arial, Helvetica, 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif" text-anchor="middle" fill="#17252a">
 <text x="1200" y="232" font-size="62" font-weight="700" letter-spacing="16">RAVEN</text><text x="1200" y="286" font-size="20" letter-spacing="5">PREPARED FOR THE UNPREDICTABLE</text>
 <path d="M1050 334H1350" stroke="#ad8b53" stroke-width="3"/>
 <text x="1200" y="449" font-family="Georgia, 'Times New Roman', serif" font-size="84">Certificate of Achievement</text>
 <text x="1200" y="527" font-size="26" letter-spacing="5" fill="#6e7778">THIS CERTIFICATE IS AWARDED TO</text>
 <text x="1200" y="668" font-size="${nameSize}" font-weight="600">${esc(record.name)}</text><path d="M420 720H1980" stroke="#d5c9b5" stroke-width="2"/>
 <text x="1200" y="807" font-size="31">For successfully passing the final knowledge assessment in</text>
 <text x="1200" y="915" font-size="76" font-weight="700" letter-spacing="10">HEAT</text>
 <text x="1200" y="975" font-size="35">Hostile Environment Awareness Training</text>
 <text x="1200" y="1042" font-size="24" letter-spacing="3" fill="#6e7778">AWARENESS · EXPERIENCE · SKILLS</text>
 <text x="1200" y="1130" font-size="27">Assessment result: ${result.percent}% · ${result.correct} / ${result.total}</text>
 <g text-anchor="start"><text x="260" y="1320" font-size="32">${esc(record.date)}</text><path d="M260 1350H740" stroke="#ad8b53"/><text x="260" y="1395" font-size="22" fill="#6e7778">DATE OF ISSUE</text></g>
 <g><text x="1850" y="1315" font-family="'Brush Script MT', 'Segoe Script', 'URW Chancery L', Georgia, serif" font-style="italic" font-size="65">Raven Long</text><path d="M1645 1334Q1800 1320 2050 1335M1610 1350H2090" fill="none" stroke="#ad8b53" stroke-width="2"/><text x="1850" y="1395" font-size="22" fill="#6e7778">COURSE AUTHOR</text></g>
 <text x="1200" y="1497" font-size="20" fill="#6e7778">${esc(record.id)} · Course version ${esc(version)}</text><text x="1200" y="1541" font-size="20" fill="#6e7778">www.ravenlong.com</text></g></svg>`;
}
// One A4 landscape page; embed the browser-rendered JPEG to preserve all name glyphs.
export function certificatePdf(jpeg,width=2400,height=1697){
 const encoder=new TextEncoder(),chunks=[],offsets=[0];let length=0;
 const add=value=>{const bytes=typeof value==='string'?encoder.encode(value):value;chunks.push(bytes);length+=bytes.length};
 const object=(id,body)=>{offsets[id]=length;add(id+' 0 obj\n');add(body);add('\nendobj\n')};
 add('%PDF-1.4\n');
 object(1,'<< /Type /Catalog /Pages 2 0 R >>');object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.28] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>');
 const content='q\n841.89 0 0 595.28 0 0 cm\n/Im0 Do\nQ\n';object(4,'<< /Length '+encoder.encode(content).length+' >>\nstream\n'+content+'endstream');
 offsets[5]=length;add('5 0 obj\n<< /Type /XObject /Subtype /Image /Width '+width+' /Height '+height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n');add(jpeg);add('\nendstream\nendobj\n');
 const xref=length;add('xref\n0 6\n0000000000 65535 f \n');for(let n=1;n<=5;n++)add(String(offsets[n]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
 const bytes=new Uint8Array(length);let at=0;for(const chunk of chunks){bytes.set(chunk,at);at+=chunk.length}return bytes;
}
export function initCertificate({host,lang,result,version,record,onSave}){
 const form=host.querySelector('#heat-certificate-form');if(!form)return ()=>{};
 const z=lang==='zh',input=form.querySelector('input'),status=host.querySelector('#heat-certificate-status'),output=host.querySelector('#heat-certificate-output');
 let current=restoreCertificate(record),generation=0,urls=[];
 const revoke=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[]};
 const cleanup=()=>{generation++;revoke();window.removeEventListener('pagehide',cleanup)};
 window.addEventListener('pagehide',cleanup);
 async function show(cert){
  const ticket=++generation;revoke();output.hidden=false;output.innerHTML='';status.textContent=z?'正在生成证书…':'Generating your certificate…';
  const svg=certificateSvg(cert,result,version),image=document.createElement('img');image.alt=(z?'HEAT课程证书：':'HEAT certificate: ')+cert.name;image.width=2400;image.height=1697;image.className='heat-certificate-preview';
  output.append(image);
  try{
   await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
   if(ticket!==generation||!form.isConnected)return;
   const canvas=document.createElement('canvas');canvas.width=2400;canvas.height=1697;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable');ctx.drawImage(image,0,0);
   const jpeg=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.96).split(',')[1]),c=>c.charCodeAt(0));
   const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Image export failed')),'image/png'));
   if(ticket!==generation||!form.isConnected)return;
   const pdf=new Blob([certificatePdf(jpeg)],{type:'application/pdf'}),actions=document.createElement('div');actions.className='heat-certificate-downloads';
   for(const [blob,ext,label] of [[pdf,'pdf',z?'下载 PDF 证书':'Download PDF'],[png,'png',z?'下载证书图片':'Download image']]){const a=document.createElement('a');const href=URL.createObjectURL(blob);urls.push(href);a.href=href;a.download=cert.id+'.'+ext;a.className='btn';a.dataset.certificateDownload=ext;a.textContent=label;actions.append(a)}
   output.prepend(actions);status.textContent=z?'证书已生成。可下载 PDF 或图片；修改姓名后可重新生成。':'Your certificate is ready. Download the PDF or image, or edit your name and generate it again.';
  }catch{if(ticket===generation)status.textContent=z?'证书预览已保留，下载文件生成失败。请点击“生成证书”重试。':'The preview is available, but the download could not be created. Select “Generate certificate” to try again.'}
 }
 form.addEventListener('submit',event=>{
  event.preventDefault();const name=certificateName(input.value);
  if(!name||[...name].length>80){status.textContent=z?'请填写1至80个字符的证书姓名。':'Enter a name between 1 and 80 characters.';input.setAttribute('aria-invalid','true');input.focus();return}
  input.removeAttribute('aria-invalid');input.value=name;
  if(!current){const now=new Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');current={name,date,id:'HEAT-'+date.replaceAll('-','')+'-'+crypto.randomUUID().replaceAll('-','').slice(0,12).toUpperCase()}}else current={...current,name};
  onSave(current);void show(current);
 });
 input.addEventListener('input',()=>{input.removeAttribute('aria-invalid');if(current&&input.value!==current.name){generation++;revoke();output.hidden=true;status.textContent=z?'姓名已修改，请重新生成证书。':'Name changed. Generate the certificate again.'}});
 if(current){input.value=current.name;void show(current)}
 return cleanup;
}
