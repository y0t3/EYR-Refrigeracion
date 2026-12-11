// EYR v3.3: regresión de navegación, formularios y PDFs simple/formal/históricos.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('index.html','utf8');
const nav=source.match(/<nav class="bottom-nav"[\s\S]*?<\/nav>/)?.[0]||'';
assert.equal((nav.match(/<button/g)||[]).length,5,'En móvil debe haber exactamente cinco botones');
assert(nav.includes('data-action="open-more"'),'Más debe estar en navegación móvil');
for(const p of ['inicio','agenda','presupuestos','remitos'])assert(nav.includes('data-page="'+p+'"'),p+' falta en barra');
assert(!nav.includes('data-page="catalogo"'),'El catálogo se abre desde Más');
assert(source.includes('quote-modern.js')&&source.includes('eyr-ux.css'));
assert(fs.readFileSync('eyr-ux.css','utf8').includes('grid-template-columns:repeat(5,minmax(0,1fr))'));
const window={EYR_LOGO_JPEG_BASE64:'/9j/2Q=='};
const document={createElement(){return {getContext(){return {font:'',measureText:t=>({width:String(t).length*5.2})}}}}};
new Function('window','document',fs.readFileSync('quote-assist.js','utf8'))(window,document);
new Function('window','document',fs.readFileSync('quote-modern.js','utf8'))(window,document);
new Function('window','document','atob','Blob',fs.readFileSync('pdf.js','utf8'))(window,document,atob,Blob);
const modern=window.EYRQuoteModern;
const base={number:15,date:'2026-12-10',client:'Prueba EYR',cuit:'',address:'',
 validity:15,advance:0,conditions:'Trabajos sujetos a coordinación.',exclusions:'',observations:'',status:'borrador'};
const simple={...base,mode:'simple',items:[
 {description:'Instalación con materiales hasta 3 metros',qty:2,unit:300000,category:'materiales'},
 {description:'Desinstalación de aire',qty:1,unit:150000,category:'manoobra'},
 {description:'Reinstalación de aire',qty:1,unit:200000,category:'manoobra'},
 {description:'Carga de gas',qty:1,unit:200000,category:'manoobra'}],tasks:[]};
assert.equal(modern.total(simple),1150000);
const helper={
 headings:(title)=>'<h1>'+title+'</h1>',
 field:(key,label,value,cl,type)=>'<input name="'+key+'" value="'+String(value??'')+'">',
 area:(key,label,value)=>'<textarea name="'+key+'">'+String(value??'')+'</textarea>',
 equipment:()=>'<button data-action="label-open">Identificar equipo</button>',
 clients:[],visits:[],serviceOptions:'<option value="">Elegir</option>',fmt:n=>'$ '+Number(n).toLocaleString('es-AR')
};
const html=modern.render(simple,helper);
assert(html.includes('Simple · Global')&&html.includes('Simple · Por ítem')&&html.includes('Formal · Empresa'));
assert.equal((html.match(/data-key="description"/g)||[]).length,4,'Cada trabajo tiene una sola descripción');
assert(!html.includes('id="task-rows"'),'El presupuesto simple no debe repetir el alcance');
assert(!html.includes('Por rubros'));
assert(html.indexOf('eyr-q-items')<html.indexOf('eyr-q-total'),'Total debajo de los trabajos');
assert(html.includes('Datos adicionales')&&html.includes('<details'),'Datos menos utilizados plegados');
const preview=modern.preview(simple,{business:'EYR Refrigeración',cuit:'20-31933677-0'},{
 fmt:n=>'$ '+Number(n).toLocaleString('es-AR'),
 dateLong:()=> '10 de diciembre de 2026',
 dateText:()=> '25/12/2026',
 plusDays:()=> '2026-12-25'
});
assert.equal((preview.match(/Descripción del trabajo/g)||[]).length,1);
assert(!preview.includes('Detalle económico'),'El PDF simple tiene una sola lista con precios');
assert(preview.includes('1.150.000'));
const converted=structuredClone(simple);
modern.convert(converted,'formal');
assert.equal(converted.mode,'formal');
assert.equal(modern.total(converted),1150000,'No perder total al cambiar presentación');
assert(converted.tasks.some(x=>x.includes('Instalación')));
converted.quoteEntry='manual';assert(modern.render(converted,helper).includes('Alcance'));
modern.convert(converted,'simple');
assert.equal(modern.total(converted),1150000,'No perder total al volver a simple');
assert.equal(converted.items.length,simple.items.length,'Volver sin perder ítems originales');
const formal={...base,mode:'formal',title:'Reemplazo de burletes en heladeras comerciales',
 tasks:['Relevamiento de puertas','Retiro de burletes','Provisión de nuevos burletes','Colocación y ajuste','Verificación de sellado'],
 items:[
 {description:'Provisión de materiales e insumos necesarios',qty:1,unit:1800000,category:'materiales'},
 {description:'Mano de obra especializada, instalación y ajustes',qty:1,unit:800000,category:'manoobra'}]};
assert.equal(modern.total(formal),2600000);
const formalPreview=modern.preview(formal,{business:'EYR'},{
 fmt:n=>'$ '+Number(n).toLocaleString('es-AR'),dateLong:()=>'',dateText:()=>'',plusDays:()=>''
});
assert(formalPreview.includes('Alcance de los trabajos'));
assert(formalPreview.includes('Provisión de materiales e insumos necesarios'));
assert(formalPreview.includes('2.600.000'));
const settings={business:'EYR Refrigeración',cuit:'20-31933677-0',tax:'Monotributista',address:'Lanús',phone:'11 3296 0453'};
async function inspectPDF(quote,expected,unexpected=[]){
 const b=window.EYRcreatePDF(quote,settings,modern.total(quote));
 assert.equal(b.type,'application/pdf');
 const pdf=Buffer.from(await b.arrayBuffer()).toString('latin1');
 assert(pdf.startsWith('%PDF-1.4'));
 for(const word of expected)assert(pdf.includes(word),'Falta texto en PDF: '+word);
 for(const word of unexpected)assert(!pdf.includes(word),'PDF contiene sección duplicada: '+word);
 return pdf;
}
(async()=>{
 const simplePDF=await inspectPDF(simple,[
  'Descripción del trabajo','Instalación con materiales','600.000','150.000','200.000','1.150.000','Condiciones del servicio'],
  ['Detalle económico']);
 assert.equal((simplePDF.match(/Instalación con materiales/g)||[]).length,1,'No duplicar la tarea principal en PDF simple');
 await inspectPDF(formal,['Reemplazo de burletes','Alcance de los trabajos','Provisión de materiales','Mano de obra especializada','1.800.000','800.000','2.600.000','Detalle económico']);
 const legacy={...base,mode:'global',globalPrice:120000,items:[{description:'Material',unit:1000,qty:1}],tasks:['Servicio general']};
 const legacyBlob=window.EYRcreatePDF(legacy,settings,120000);
 const legacyText=Buffer.from(await legacyBlob.arrayBuffer()).toString('latin1');
 assert(legacyText.includes('Detalle económico'),'No modificar PDF de presupuestos históricos');
 assert(legacyText.includes('120.000'));
 console.log('OK: móvil 5 pestañas, presupuestos sin duplicación, conversiones seguras y PDF simple/formal/histórico');
})().catch(e=>{console.error(e);process.exitCode=1});
