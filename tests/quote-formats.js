// EYR v3.4 · formatos global / por ítem / formal con ayuda y banner íntegro.
const assert=require('node:assert/strict'),fs=require('node:fs');
const window={EYR_LOGO_JPEG_BASE64:'/9j/2Q=='},document={createElement(){return {getContext(){return {font:'',measureText:t=>({width:String(t).length*5})}}}}};
new Function('window','document',fs.readFileSync('quote-assist.js','utf8'))(window,document);
new Function('window','document',fs.readFileSync('quote-modern.js','utf8'))(window,document);
new Function('window','document','atob','Blob',fs.readFileSync('pdf.js','utf8'))(window,document,atob,Blob);
const m=window.EYRQuoteModern,a=window.EYRQuoteAssist;
const base={number:4,date:'2026-12-10',client:'Cliente prueba',validity:15,advance:0,conditions:'Coordinación previa.',exclusions:'',observations:''};
const global={...base,mode:'simple',simplePriceMode:'global',globalPrice:'850.000',tasks:['Instalación de aire acondicionado','Prueba y puesta en marcha'],
 items:[{description:'sin precio visible',qty:1,unit:0}]};
assert.equal(m.total(global),850000);
assert.equal(m.globalMode(global),true);
const e={headings:t=>'<h1>'+t+'</h1>',field:(key,label,value)=>'<input name="'+key+'" value="'+value+'">',
 area:(key,label,value)=>'<textarea name="'+key+'">'+String(value||'')+'</textarea>',equipment:()=>'',clients:[],visits:[],
 serviceOptions:'<option>Frecuentes</option>',fmt:value=>'$ '+Number(value).toLocaleString('es-AR')};
const ghtml=m.render(global,e);
assert(ghtml.includes('Simple · Global'));
assert(ghtml.includes('data-task="0"'));
assert(ghtml.includes('name="globalPrice"'));
assert(!ghtml.includes('id="item-rows"'),'El global no debe pedir precios individuales');
assert(!ghtml.includes('Por rubros'));
const prev=m.preview(global,{business:'EYR Refrigeración'},{
 fmt:e.fmt,dateLong:()=> '10/12/2026',dateText:()=> '25/12/2026',plusDays:()=> '2026-12-25'});
assert(prev.includes('Instalación de aire acondicionado'));
assert(prev.includes('850.000'));
assert(!prev.includes('Detalle económico'));
assert(!prev.includes('eyr-q-preview-table'));
const company={business:'EYR Refrigeración',cuit:'20-31933677-0',address:'Lanús',phone:'11 3296 0453',tax:'Monotributista'};
const pdf=async(q,val)=>Buffer.from(await window.EYRcreatePDF(q,company,val).arrayBuffer()).toString('latin1');
(async()=>{
 const pdfGlobal=await pdf(global,850000);
 assert(pdfGlobal.includes('Instalación de aire acondicionado'));
 assert(pdfGlobal.includes('850.000'));
 assert(!pdfGlobal.includes('Importe'),'No deben aparecer importes individuales en global');
 assert(!pdfGlobal.includes('Detalle económico'),'No debe repetirse la sección económica en global');
 const q=structuredClone(global);
 m.changePriceMode(q,'items');
 assert.equal(m.total(q),850000,'Al pasar a ítem conserva total');
 assert.equal(q.simplePriceMode,'items');
 assert(q.items.length>=2);
 assert(m.render(q,e).includes('id="item-rows"'));
 const pdfItems=await pdf(q,m.total(q));
 assert(pdfItems.includes('Importe'));
 assert(pdfItems.includes('850.000'));
 m.changePriceMode(q,'global');
 assert.equal(m.total(q),850000,'Al volver a global se conserva total');
 assert.deepEqual(q.tasks,global.tasks,'Se conservan las tareas sin precios');
 m.convert(q,'formal');
 assert.equal(m.total(q),850000,'Global a formal conserva total');
 m.convert(q,'simple');
 assert.equal(m.total(q),850000,'Formal a global conserva total');
 assert.equal(q.simplePriceMode,'global');
 const f={...base,mode:'formal',title:'',tasks:[],items:[{description:'',qty:1,unit:0}],
 quoteAssistant:{type:'reemplazo',equipment:'heladera',detail:'Reemplazar burletes deteriorados',stages:['inspeccion','retiro','materiales','ejecucion','ajuste','prueba']}};
 assert(m.render(f,e).includes('quote-assist-generate'));
 const proposal=a.suggest(f);
 assert(proposal.ok);
 assert(proposal.title.includes('Reemplazo'));
 assert.equal(proposal.tasks.length,6);
 assert(proposal.items.some(x=>x.category==='materiales'));
 assert(proposal.items.every(x=>Number(x.unit)===0),'El asistente no inventa importes');
 f.title=proposal.title;f.tasks=proposal.tasks;f.items=proposal.items;
 f.items[0].unit=120000;f.items[1].unit=450000;
 const existing=a.suggest(f);
 assert.equal(existing.items,null,'No sobrescribir importes ya ingresados');
 assert.equal(m.total(f),570000);
 const pdfFormal=await pdf(f,570000);
 assert(pdfFormal.includes('Alcance de los trabajos'));
 assert(pdfFormal.includes('Detalle económico'));
 assert(pdfFormal.includes('570.000'));
 const missing=a.suggest({...f,quoteAssistant:{type:'reemplazo',equipment:'heladera',detail:'',stages:[]}});
 assert(!missing.ok,'No redactar sin indicaciones');
 assert(!a.suggest({...f,quoteAssistant:{...f.quoteAssistant,stages:[]}}).tasks.some(x=>x.includes('Provisión de los materiales')),
   'Sin marcar materiales no se deben inventar');
 const legacy={...base,mode:'global',globalPrice:350000,tasks:['Trabajo de instalación'],items:[]};
 const pdfLegacy=await pdf(legacy,350000);
 assert(pdfLegacy.includes('Detalle económico'),'Presupuesto histórico intacto');
 assert(pdfLegacy.includes('350.000'));
 const css=fs.readFileSync('eyr-ux.css','utf8');
 assert(css.includes('max-height:none!important'),'Banner sin límite de alto');
 assert(css.includes('object-fit:contain!important'),'Banner sin recorte de objetos');
 const html=fs.readFileSync('index.html','utf8');
 assert(html.indexOf('quote-assist.js')<html.indexOf('quote-modern.js'));
 console.log('OK: banner, global, ítems, formal asistido, PDFs y presupuestos anteriores');
})().catch(e=>{console.error(e);process.exitCode=1});
