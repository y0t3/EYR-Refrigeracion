// EYR v3.5 · integraciones IA sin llamadas reales ni gasto de API.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const {pathToFileURL}=require('node:url'),path=require('node:path');
const kv=()=>{const data=new Map();return {
 getItem:key=>data.get(key)||null,setItem:(key,val)=>data.set(key,String(val)),
 removeItem:key=>data.delete(key),get size(){return data.size}
}};
const localStorage=kv(),sessionStorage=kv();
const window={localStorage,sessionStorage,EYR_LOGO_JPEG_BASE64:'/9j/2Q=='};
const document={
 createElement:()=>({getContext:()=>({font:'',measureText:t=>({width:String(t).length*5})})}),
 getElementById:()=>null
};
const navigator={onLine:true};
(async()=>{
 const {default:worker}=await import(pathToFileURL(path.resolve('worker/eyr-ai/src/index.mjs')));
 const env={GEMINI_API_KEY:'TEST_KEY_NEVER_REAL',EYR_ACCESS_CODE:'DEMO_EYR_Secret_24_characters',GEMINI_MODEL:'gemini-3.5-flash-lite',
  EYR_RATE_LIMITER:{limit:async()=>({success:true})}};
 let geminiCalls=0,lastProviderText='',failProvider=false;
 const nativeFetch=globalThis.fetch;
 globalThis.fetch=async(url,opts)=>{
  const u=String(url);
  if(!u.startsWith('https://generativelanguage.googleapis.com/'))throw Error('Outbound unexpected host');
  geminiCalls++;
  assert.equal(opts.headers['x-goog-api-key'],env.GEMINI_API_KEY);
  const body=JSON.parse(opts.body);
  lastProviderText=JSON.stringify(body);
  assert.equal(body.generationConfig.responseMimeType,'application/json');
  assert(body.generationConfig.responseSchema);
  if(failProvider)return new Response('{}',{status:429});
  const payload=JSON.parse(body.contents[0].parts[0].text.split('\n').slice(1).join('\n'));
  const content=payload.baseline?payload.baseline:{title:'Reemplazo de burletes en heladeras comerciales',
   scope:['Retiro de burletes existentes.','Colocación de repuestos indicados.','Comprobación del cierre de las cuatro puertas.']};
  return new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(content)}]}}]}),{
   status:200,headers:{'Content-Type':'application/json'}
  });
 };
 const token=env.EYR_ACCESS_CODE;
 async function relay(url,opts){
  return worker.fetch(new Request(url,opts),env);
 }
 let shown='',toastMsg='';
 const code=fs.readFileSync('eyr-ai.js','utf8');
 new Function('window','document','navigator','fetch','URL',code)(window,document,navigator,relay,URL);
 const ai=window.EYRAI;
 ai.setup({modal:(heading,html)=>{shown=html;},toast:t=>{toastMsg=t;},closeModal:()=>{}});
 assert.equal(ai.configured(),false);
 assert.throws(()=>ai.parseEndpoint('http://example.com/api/draft'),/HTTPS/);
 assert.throws(()=>ai.parseEndpoint('https://example.com/redirect'),/HTTPS/);
 assert.equal(ai.parseEndpoint('https://eyr-test.workers.dev/'),'https://eyr-test.workers.dev/api/draft');
 ai.connectModal();
 assert(shown.includes('clave de Gemini'),'No solicitar clave de proveedor en la app');
 localStorage.setItem('eyr.ai.endpoint.v1','https://eyr-test.workers.dev/api/draft');
 sessionStorage.setItem('eyr.ai.session.v1',token);
 assert(ai.configured());
 const pre=geminiCalls;
 const status=await ai.request('status',{});
 assert(status.ready);
 assert.equal(pre,geminiCalls,'Status no consume tokens de Gemini');
 const q={mode:'formal',client:'EL PORTEÑO APARTMENTS LLC',cuit:'30707003061',address:'Domicilio privado',date:'2026-12-10',
  title:'',tasks:[],quoteAssistant:{notes:'Cambiar burletes de las cuatro puertas'},
  globalPrice:1500000,formalPriceMode:'global',items:[{description:'Instalación',qty:2,unit:750000}]};
 const outgoing=ai.quoteInput(q);
 assert(!JSON.stringify(outgoing).includes(q.client));
 assert(!JSON.stringify(outgoing).includes(q.cuit));
 assert(!JSON.stringify(outgoing).includes(q.address));
 assert(!JSON.stringify(outgoing).includes('1500000'));
 const origTotal=q.globalPrice;
 const quoteDraft=await ai.generateQuote(q);
 assert.equal(quoteDraft.title,'Reemplazo de burletes en heladeras comerciales');
 assert(quoteDraft.scope.length===3);
 q.title=quoteDraft.title;q.tasks=quoteDraft.scope;
 assert.equal(q.globalPrice,origTotal,'La IA no puede tocar precio global');
 assert(!lastProviderText.includes(q.client),'No enviar nombre ni datos del cliente al modelo');
 assert(!lastProviderText.includes(q.cuit),'No enviar CUIT');
 assert(!lastProviderText.includes('1500000'),'No enviar precio');
 new Function('window','document','atob','Blob',fs.readFileSync('pdf.js','utf8'))(window,document,atob,Blob);
 const company={business:'EYR Refrigeración',cuit:'20-31933677-0',tax:'Monotributista',address:'Lanús',phone:'123456'};
 const b=window.EYRcreatePDF(q,company,q.globalPrice);
 const pdf=Buffer.from(await b.arrayBuffer()).toString('latin1');
 assert(pdf.includes('Reemplazo de burletes'));
 assert(pdf.includes('1.500.000'));
 assert(!pdf.includes('Detalle económico'),'El formal con global no desglosa precios');
 assert(pdf.includes('PRESUPUESTO DE SERVICIO'));
 const report={
  notes:'Motor forzador quemado, plaqueta dañada',clientName:'Juan Pérez',clientDoc:'30707000000',clientAddress:'Domicilio',
  serial:'SERIE_PRIVADA',brand:'Surrey',model:'619AEQ1208'
 };
 const baseline={observations:'Se verificó motor forzador quemado.',diagnosis:'Falla de motor forzador.',
  reparability:'No se verificó disponibilidad de repuestos.',conclusion:'Se recomienda evaluación técnica adicional.',
  recommendations:'Completar diagnóstico.'};
 const out=ai.reportInput(report,baseline);
 const payload=JSON.stringify(out);
 for(const secret of ['Juan Pérez','30707000000','Domicilio','SERIE_PRIVADA'])assert(!payload.includes(secret),'No enviar PII '+secret);
 const reportDraft=await ai.generateReport(report,baseline);
 assert.equal(reportDraft.conclusion,baseline.conclusion);
 assert(!lastProviderText.includes(report.clientName));
 assert(!lastProviderText.includes(report.clientDoc));
 assert(!lastProviderText.includes(report.serial));
 assert(!reportDraft.conclusion.includes('irreparable'));
 failProvider=true;
 await assert.rejects(ai.generateQuote(q),/límite|límite de consultas|Límite/i);
 failProvider=false;
 // Auth inválida o secrets no configurados nunca deben llamar a Gemini.
 const before=geminiCalls;
 const wrong=await worker.fetch(new Request('https://eyr-test.workers.dev/api/draft',{method:'POST',
  headers:{'Content-Type':'application/json','x-eyr-access':'INVALID'},body:JSON.stringify({mode:'quote',input:{notes:'Instalar aire'}})}),env);
 assert.equal(wrong.status,401);
 assert.equal(geminiCalls,before);
 const missing=await worker.fetch(new Request('https://eyr-test.workers.dev/api/draft',{method:'POST',
  headers:{'Content-Type':'application/json','x-eyr-access':token},body:JSON.stringify({mode:'quote',input:{notes:'Instalar aire'}})}),
  {...env,GEMINI_API_KEY:''});
 assert.equal(missing.status,503);
 const throttled=await worker.fetch(new Request('https://eyr-test.workers.dev/api/draft',{method:'POST',
  headers:{'Content-Type':'application/json','x-eyr-access':token},body:JSON.stringify({mode:'quote',input:{notes:'Instalar aire'}})}),
  {...env,EYR_RATE_LIMITER:{limit:async()=>({success:false})}});
 assert.equal(throttled.status,429);
 sessionStorage.removeItem('eyr.ai.session.v1');
 assert.equal(ai.configured(),false);
 // Android: migración del código de la sesión y reapertura simulada.
 let secured='';
 window.EYRAndroid={getAiAccess:()=>secured,saveAiAccess:(endpoint,value)=>{secured=value;return true},clearAiAccess:()=>{secured=''}};
 sessionStorage.setItem('eyr.ai.session.v1',token);
 assert(ai.configured());
 assert.equal(sessionStorage.getItem('eyr.ai.session.v1'),null);
 assert.equal(secured,token);
 new Function('window','document','navigator','fetch','URL',code)(window,document,navigator,relay,URL);
 assert(window.EYRAI.configured(),'La reapertura recupera el código cifrado del puente Android');
 // El antiguo asistente y los documentos siguen activos desconectados.
 new Function('window','document',fs.readFileSync('quote-assist.js','utf8'))(window,document);
 const local=window.EYRQuoteAssist.suggest({quoteAssistant:{notes:'Instalar un aire acondicionado'},items:[]});
 assert.equal(local.title,'Instalación de aire acondicionado');
 assert(geminiCalls>=3);
 console.log('OK: IA con intermediario, JSON, PDFs EYR, privacidad, 401/429/503 y alternativa local');
 globalThis.fetch=nativeFetch;
})().catch(e=>{console.error(e);process.exitCode=1});
