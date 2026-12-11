/* EYR · Planificación visual y medición geométrica local. Las fotos viven en memoria. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>String(s??'').trim();
const priorities={balance:'Un poco de todo',cost:'Menos cañería',looks:'Mejor estética',air:'Circulación de aire'};
let hooks=null,session=null,pending=null;
function init(h){hooks=h;}
function close(){session=null;}
function open(id,mode='plan'){
 if(!hooks)return;
 const visit=hooks.getDB().visits.find(v=>v.id===id);
 const eq=visit&&hooks.getDB().equipment.find(e=>e.id===visit.equipmentId);
 session={id:visit?.id||'',mode:mode==='measure'?'measure':'plan',priority:'balance',notes:'',equipment:eq?[eq.brand,eq.model].filter(Boolean).join(' '):'',photos:{},view:'interior',result:null,selected:0,busy:false,reference:[],route:[],free:[],ar:[],cm:'',refReady:false,markMode:'ref',measureKind:'free'};
 if(visit?.installationPlan){const old=visit.installationPlan;session.notes=clean(old.notes);session.equipment=clean(old.equipment)||session.equipment;session.saved=old;}
 render();
}
function capture(){
 if(!session)return;
 for(const [id,key] of [['plan-notes','notes'],['plan-equipment','equipment'],['plan-cm','cm']]){const el=document.getElementById(id);if(el)session[key]=el.value;}
}
function distance(a,b,w,h){return Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h);}
function scale(ref,cm,w,h){
 if(ref.length!==2||!Number.isFinite(cm)||cm<=0||cm>10000||!(w>0&&h>0))return null;
 const px=distance(ref[0],ref[1],w,h);return px>=12?cm/100/px:null;
}
function segments(points,w,h,k){return points.slice(1).map((p,i)=>distance(points[i],p,w,h)*k);}
function freeDistances(points,w,h,k){const out=[];for(let i=1;i<points.length;i+=2)out.push(distance(points[i-1],points[i],w,h)*k);return out;}
const meters=n=>Number(n).toLocaleString('es-AR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m';
function totalRoute(s){const p=s.photos.measure;if(!p||!s.refReady)return null;const k=scale(s.reference,Number(String(s.cm).replace(',','.')),p.w,p.h);if(k===null||s.route.length<2)return null;return segments(s.route,p.w,p.h,k).reduce((a,b)=>a+b,0);}
function photoCard(slot,label){
 const p=session.photos[slot];
 return '<div class="eyr-plan-photo"><strong>'+esc(label)+'</strong>'+
 (p?'<img src="'+p.url+'" alt="'+esc(label)+'">':'<div class="eyr-plan-empty">📷 Sin foto</div>')+
 '<div class="eyr-plan-buttons"><button class="btn btn-blue btn-small" data-action="plan-photo" data-slot="'+slot+'" data-source="camera">📷 '+(p?'Cambiar':'Sacar foto')+'</button><button class="btn btn-small" data-action="plan-photo" data-slot="'+slot+'" data-source="gallery">Galería</button>'+(p?'<button class="btn btn-small btn-danger" data-action="plan-remove" data-slot="'+slot+'">Quitar</button>':'')+'</div></div>';
}
function imgMarkup(p,overlay,id=''){return '<div class="eyr-plan-image"><img src="'+p.url+'" alt="Fotografía de trabajo"><svg '+(id?'id="'+id+'"':'')+' viewBox="0 0 '+p.w+' '+p.h+'" xmlns="http://www.w3.org/2000/svg" aria-label="Marcas orientativas">'+overlay+'</svg></div>';}
function pointOK(p){return Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=1000);}
function aiPoint(p,w,h){return [p[1]/1000*w,p[0]/1000*h];}
function path(points,color,w,h){
 if(!Array.isArray(points)||points.length<2||!points.every(pointOK))return '';
 return '<polyline points="'+points.map(p=>aiPoint(p,w,h).join(',')).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="4" vector-effect="non-scaling-stroke" stroke-dasharray="7 4" stroke-linecap="round"/>';
}
function overlay(o,p,side){
 const interior=side==='interior',point=interior?o.insidePoint:o.outsidePoint,route=interior?o.insideRoute:o.outsideRoute;
 let svg=path(route,'#ffb938',p.w,p.h);
 if(pointOK(point)){
  const [x,y]=aiPoint(point,p.w,p.h),w=p.w*(interior?.17:.12),h=w*(interior?.34:.72),cx=Math.min(p.w-w/2,Math.max(w/2,x)),cy=Math.min(p.h-h/2,Math.max(h/2,y));
  svg+='<rect x="'+(cx-w/2)+'" y="'+(cy-h/2)+'" width="'+w+'" height="'+h+'" rx="'+(w*.05)+'" fill="#f3f7fa" fill-opacity=".9" stroke="#37b6ff" stroke-width="3" vector-effect="non-scaling-stroke"/>';
  if(interior)svg+='<path d="M'+(cx-w*.39)+' '+(cy+h*.28)+' h'+w*.78+'" stroke="#72849a" stroke-width="3" vector-effect="non-scaling-stroke"/>';
  else svg+='<circle cx="'+(cx-w*.12)+'" cy="'+cy+'" r="'+h*.33+'" fill="#94a5b5" stroke="#53677b" stroke-width="2" vector-effect="non-scaling-stroke"/>';
 }
 return svg;
}
function results(){
 const s=session,r=s.result;if(!r)return '';
 if(!r.options.length)return '<section class="eyr-plan-box"><h3>Faltan datos</h3><p>'+esc(r.summary)+'</p><p>Agregá otra foto o aclaración y volvé a consultar.</p></section>';
 const o=r.options[s.selected]||r.options[0],p=s.photos[s.view];
 return '<section class="eyr-plan-box"><h3>Alternativas sugeridas</h3><p>'+esc(r.summary)+'</p>'+
 '<div class="eyr-plan-buttons">'+r.options.map((v,i)=>'<button class="btn '+(i===s.selected?'btn-blue':'')+'" data-action="plan-option" data-index="'+i+'">'+String.fromCharCode(65+i)+'</button>').join('')+'</div>'+
 '<h4>'+esc(o.title)+'</h4><div class="eyr-plan-buttons"><button class="btn '+(s.view==='interior'?'btn-blue':'')+'" data-action="plan-view" data-slot="interior">Interior</button>'+(s.photos.exterior?'<button class="btn '+(s.view==='exterior'?'btn-blue':'')+'" data-action="plan-view" data-slot="exterior">Exterior</button>':'')+'</div>'+
 (p?imgMarkup(p,overlay(o,p,s.view)):'')+'<small>Marca y recorrido aproximados; el dibujo no está a escala.</small>'+
 '<p><b>Interior:</b> '+esc(o.interior)+'</p><p><b>Exterior:</b> '+esc(o.exterior||'Pendiente de comprobar.')+'</p><p><b>Ventaja:</b> '+esc(o.benefit)+'</p><p><b>Revisar en obra:</b> '+esc(o.checks)+'</p>'+
 '<div class="eyr-plan-buttons"><button class="btn btn-primary" data-action="plan-quote">📄 Presupuestar opción '+String.fromCharCode(65+s.selected)+'</button>'+(s.id?'<button class="btn btn-blue" data-action="plan-save">Guardar en visita</button>':'')+'</div></section>';
}
function measureSVG(s,p){
 const k=s.refReady?scale(s.reference,Number(String(s.cm).replace(',','.')),p.w,p.h):null;
 const draw=(list,color,isRoute)=>list.map((v,i)=>{
  const x=v[0]*p.w,y=v[1]*p.h,prev=list[i-1],r=Math.max(p.w,p.h)*.009;
  let line='';if(prev){const x1=prev[0]*p.w,y1=prev[1]*p.h;line='<line x1="'+x1+'" y1="'+y1+'" x2="'+x+'" y2="'+y+'" stroke="'+color+'" stroke-width="3" vector-effect="non-scaling-stroke"/>';
   if(isRoute&&k!==null){const value=meters(distance(prev,v,p.w,p.h)*k);line+='<text x="'+((x1+x)/2)+'" y="'+((y1+y)/2-r*1.2)+'" fill="white" stroke="#132a40" paint-order="stroke" stroke-width="'+r*.35+'" font-size="'+r*2.7+'" text-anchor="middle" font-weight="bold">'+esc(value)+'</text>';}}
  return line+'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'" stroke="white" stroke-width="2" vector-effect="non-scaling-stroke"/>';
 }).join('');
 return draw(s.reference,'#55c6ff',false)+(s.measureKind==='free'?Array.from({length:Math.ceil(s.free.length/2)},(_,i)=>draw(s.free.slice(i*2,i*2+2),'#73e5b7',true)).join(''):draw(s.route,'#ffb938',true));
}
function savedMeasureText(m){
 if(!m)return '';
 if(Array.isArray(m.distances))return (m.method==='arcore'?'Cámara en vivo: ':'Medidas independientes: ')+m.distances.map(meters).join(' · ');
 return 'Recorrido: '+meters(m.meters);
}
function measureBody(){
 const s=session,p=s.photos.measure,sum=totalRoute(s);
 const k=p&&s.refReady?scale(s.reference,Number(String(s.cm).replace(',','.')),p.w,p.h):null;
 const free=k!==null&&p?freeDistances(s.free,p.w,p.h,k):[];
 let arSupport='no';try{arSupport=window.EYRAndroid?.arMeasureAvailability?.()||'no';}catch(e){}
 const tabs='<div class="eyr-plan-buttons">'+[['free','Medición libre'],['route','Medir recorrido'],['ar','Cámara en vivo']].map(([id,label])=>'<button class="btn '+(s.measureKind===id?'btn-blue':'')+'" data-action="plan-measure-kind" data-kind="'+id+'">'+label+'</button>').join('')+'</div>';
 if(s.measureKind==='ar')return '<section class="eyr-plan-box"><h3>Medidor EYR</h3>'+tabs+
 '<p>Medí entre dos puntos sin referencia. Mové el celular suavemente hasta que detecte una superficie; apuntá y marcá cada extremo.</p>'+
 (arSupport==='no'?'<p class="eyr-plan-warning">La cámara en vivo no está disponible en este dispositivo. Usá la medición por foto.</p>':'<button class="btn btn-primary" data-action="plan-ar-open">📷 '+(arSupport==='checking'?'Comprobar compatibilidad y abrir':'Abrir medidor con cámara')+'</button>')+
 (s.ar.length?'<div class="eyr-plan-total"><small>Medidas independientes · estimadas</small>'+s.ar.map((n,i)=>'<strong>Medida '+(i+1)+': '+esc(meters(n))+'</strong>').join('')+'</div>'+(s.id?'<button class="btn btn-blue" data-action="plan-save-measure">Guardar medidas en visita</button>':''):'')+
 '<p class="eyr-plan-warning">La realidad aumentada es orientativa. Confirmá las medidas con cinta antes de cortar o comprar materiales.</p></section>';
 return '<section class="eyr-plan-box"><h3>Medidor EYR</h3>'+tabs+'<h3>1. Foto de frente</h3><p>Elegí una pared y una referencia de medida real en el mismo plano (por ejemplo, el ancho de una puerta medido con cinta). No sirve para distancias en profundidad ni entre paredes.</p>'+
 photoCard('measure','Pared')+(p?'<h3>2. Marcá los dos extremos de la referencia</h3>'+
 '<div class="eyr-plan-buttons"><button class="btn '+(s.markMode==='ref'?'btn-blue':'')+'" data-action="plan-ref">Marcar referencia</button><button class="btn '+(s.markMode==='route'?'btn-blue':'')+'" data-action="plan-route" '+(!s.refReady?'disabled':'')+'>'+ (s.measureKind==='free'?'Marcar medidas':'Marcar recorrido')+'</button></div>'+
 imgMarkup(p,measureSVG(s,p),'plan-measure-map')+
 '<div class="field"><label>Medida real de la referencia (cm)</label><input id="plan-cm" type="text" inputmode="decimal" maxlength="12" placeholder="Ej.: 80" value="'+esc(s.cm)+'"></div><button class="btn btn-blue" data-action="plan-calibrate">Confirmar referencia</button>'+
 '<p>'+(!s.refReady?'Marcá dos puntos azules y completá los centímetros.':s.measureKind==='free'?'3. Marcá dos puntos verdes por medida. El tercer punto empieza otra medida independiente.':'3. Tocá los puntos del recorrido, en orden. Amarillo: tramos a medir.')+'</p>'+
 '<div class="eyr-plan-buttons"><button class="btn btn-small" data-action="plan-undo">Deshacer punto</button><button class="btn btn-small" data-action="plan-clear-route">Limpiar '+(s.measureKind==='free'?'medidas':'recorrido')+'</button></div>'+
 (s.measureKind==='free'&&free.length?'<div class="eyr-plan-total"><small>Medidas independientes · estimadas</small>'+free.map((n,i)=>'<strong>Medida '+(i+1)+': '+esc(meters(n))+'</strong>').join('')+'</div>':'')+
 (s.measureKind==='route'&&sum!==null?'<div class="eyr-plan-total"><small>Recorrido estimado · '+(s.route.length-1)+' tramo(s)</small><strong>'+esc(meters(sum))+'</strong></div>':'')+
 ((s.measureKind==='free'?free.length>0:sum!==null)&&s.id?'<button class="btn btn-blue" data-action="plan-save-measure">Guardar en visita</button>':''):'')+
 '<p class="eyr-plan-warning">Estimación proporcional, sin corrección de perspectiva. Confirmá con cinta antes de cortar o comprar caños. No mide en 3D.</p></section>';
}
function render(){
 if(!session)return;
 const s=session;
 hooks.modal('📐 Herramientas de instalación','<div id="eyr-plan" class="eyr-plan">'+
 '<div class="eyr-plan-buttons"><button class="btn '+(s.mode==='plan'?'btn-blue':'')+'" data-action="plan-mode" data-mode="plan">✨ Planificar instalación</button><button class="btn '+(s.mode==='measure'?'btn-blue':'')+'" data-action="plan-mode" data-mode="measure">📏 Tomar medidas</button></div>'+
 (s.mode==='measure'?measureBody():'<section class="eyr-plan-box"><h3>1. Mostranos el lugar</h3><div class="eyr-plan-grid">'+photoCard('interior','Interior')+photoCard('exterior','Exterior (opcional)')+'</div>'+
 '<h3>2. ¿Qué queremos priorizar?</h3><div class="eyr-plan-grid">'+Object.entries(priorities).map(([id,label])=>'<button class="btn '+(s.priority===id?'btn-blue':'')+'" data-action="plan-priority" data-value="'+id+'">'+label+'</button>').join('')+'</div>'+
 '<div class="field"><label>Equipo (opcional: marca y modelo)</label><input id="plan-equipment" maxlength="140" value="'+esc(s.equipment)+'" placeholder="Ej.: Surrey 619…"></div>'+
 '<div class="field"><label>3. Algo más que debamos saber</label><textarea id="plan-notes" maxlength="1000" rows="3" placeholder="Ej.: detrás de la pared está el patio.">'+esc(s.notes)+'</textarea></div><button class="btn btn-small" data-action="document-voice" data-target="plan-notes">🎙 Dictar</button>'+
 '<p class="eyr-plan-warning">Al consultar se envían las fotos comprimidas a Gemini mediante el servicio EyR. Evitá personas, documentos y datos personales. Las fotos no se guardan ni sincronizan en EyR.</p>'+
 '<button class="btn btn-primary eyr-plan-main" data-action="plan-analyze" '+(s.busy?'disabled':'')+'>'+(s.busy?'Analizando…':'✨ Sugerir ubicaciones')+'</button></section>'+results())+
 (s.saved?'<details class="eyr-plan-box"><summary>Última planificación guardada</summary><p>'+esc(s.saved.title||'')+'</p><p>'+esc(s.saved.description||'')+'</p><p>'+esc(s.saved.checks||'')+'</p></details>':'')+
 (s.id&&hooks.getDB().visits.find(v=>v.id===s.id)?.installationMeasure?'<p>Última medida guardada: '+esc(savedMeasureText(hooks.getDB().visits.find(v=>v.id===s.id).installationMeasure))+' (estimada)</p>':'')+
 '<input id="plan-file" type="file" accept="image/*" hidden><button class="btn" data-action="close-modal">Cerrar</button></div>',true);
 const map=document.getElementById('plan-measure-map');
 if(map)map.addEventListener('click',e=>{
  if(!session||session.mode!=='measure')return;capture();
  const r=map.getBoundingClientRect();if(!r.width||!r.height)return;
  const point=[Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];
  if(s.markMode==='ref'){if(s.reference.length===2)s.reference=[];s.reference.push(point);s.refReady=false;s.route=[];s.free=[];}
  else if(s.measureKind==='free'){if(s.free.length<30)s.free.push(point);}else if(s.route.length<30)s.route.push(point);
  render();
 });
}
async function decodePhoto(url){
 const img=await new Promise((ok,fail)=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>fail(Error('No se pudo leer la imagen.'));m.src=url;});
 const factor=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
 const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
 let jpeg=canvas.toDataURL('image/jpeg',.78);
 for(let q=.65;jpeg.length>450000&&q>=.25;q-=.1)jpeg=canvas.toDataURL('image/jpeg',q);
 if(!jpeg.startsWith('data:image/jpeg;base64,/9j/')||jpeg.length>450000)throw Error('Foto demasiado grande. Probá otra.');
 return {url:jpeg,w:canvas.width,h:canvas.height};
}
async function acceptPhoto(target,url){
 try{const photo=await decodePhoto(url);if(session!==target.s)return;
  capture();session.photos[target.slot]=photo;session.result=null;
  if(target.slot==='measure'){session.reference=[];session.route=[];session.free=[];session.refReady=false;session.markMode='ref';}
  render();
 }catch(e){if(session===target.s)hooks.toast(e.message);}
}
function onNativePhoto(value){
 if(!pending||pending.source!=='native')return false;
 const target=pending;pending=null;
 if(session!==target.s)return true;
 if(value?.error){hooks.toast(value.error);return true;}
 if(!value?.cancelled&&value?.image)acceptPhoto(target,value.image);
 return true;
}
function fileChange(el){
 if(el.id!=='plan-file')return false;
 const target=pending;pending=null;const file=el.files?.[0];if(!target||!file||session!==target.s)return true;
 if(file.size>25*1024*1024){hooks.toast('La foto es demasiado grande.');return true;}
 const reader=new FileReader();reader.onload=()=>acceptPhoto(target,reader.result);reader.onerror=()=>hooks.toast('No se pudo leer la foto.');reader.readAsDataURL(file);return true;
}
async function analyze(){
 const s=session;if(!s||s.busy)return;capture();
 if(!s.photos.interior){hooks.toast('Cargá una foto del interior.');return;}
 if(!window.EYRAI?.configured()){hooks.toast('Configurá la conexión de IA desde Más.');return;}
 s.busy=true;s.result=null;render();
 try{
  const status=await window.EYRAI.request('status',{});
  if(!status.planning)throw Error('Falta actualizar el servicio de IA de EyR (Cloudflare).');
  if(session!==s)return;
  const input={interior:s.photos.interior.url.split(',')[1],exterior:s.photos.exterior?.url.split(',')[1]||'',priority:s.priority,notes:s.notes,equipment:s.equipment};
  const r=await window.EYRAI.request('plan',input);
  if(session===s){capture();s.result=r;s.selected=0;s.view='interior';}
 }catch(e){if(session===s)hooks.toast(e.message||'No se pudo analizar.');}
 finally{if(session===s){capture();s.busy=false;render();}}
}
function handle(a,b){
 if(!a?.startsWith('plan-'))return false;
 if(a==='plan-open'){open(b.dataset.id,b.dataset.mode);return true;}
 if(!session)return true;
 capture();const s=session,slot=b.dataset.slot;
 if(s.busy&&!['plan-view','plan-option'].includes(a)){hooks.toast('Hay un análisis en curso.');return true;}
 if(a==='plan-mode'){s.mode=b.dataset.mode;render();return true;}
 if(a==='plan-measure-kind'){if(['free','route','ar'].includes(b.dataset.kind)){s.measureKind=b.dataset.kind;s.markMode=s.refReady?'route':'ref';render();}return true;}
 if(a==='plan-ar-open'){try{window.EYRAndroid?.openArMeasure?.();}catch(e){hooks.toast('No se pudo abrir el medidor.');}return true;}
 if(a==='plan-priority'){s.priority=b.dataset.value;s.result=null;render();return true;}
 if(a==='plan-photo'){
  if(!['interior','exterior','measure'].includes(slot))return true;
  if(pending?.source==='native'){hooks.toast('Esperá a que termine la foto anterior.');return true;}
  if(window.EYRAndroid?.captureWorkPhoto){pending={s,slot,source:'native'};try{window.EYRAndroid.captureWorkPhoto(b.dataset.source);}catch(e){pending=null;hooks.toast('No se pudo abrir la cámara.');}}
  else{const input=document.getElementById('plan-file');pending={s,slot,source:'file'};if(b.dataset.source==='camera')input.setAttribute('capture','environment');else input.removeAttribute('capture');input.click();}
  return true;
 }
 if(a==='plan-remove'){delete s.photos[slot];s.result=null;if(slot==='measure'){s.reference=[];s.route=[];s.free=[];s.refReady=false;s.markMode='ref';}if(slot==='exterior')s.view='interior';render();return true;}
 if(a==='plan-analyze'){analyze();return true;}
 if(a==='plan-view'){s.view=slot;render();return true;}
 if(a==='plan-option'){s.selected=Number(b.dataset.index)||0;render();return true;}
 if(a==='plan-ref'){s.markMode='ref';render();return true;}
 if(a==='plan-route'){if(s.refReady)s.markMode='route';render();return true;}
 if(a==='plan-calibrate'){
  const p=s.photos.measure;if(!p||scale(s.reference,Number(String(s.cm).replace(',','.')),p.w,p.h)===null){hooks.toast('Marcá dos puntos separados y una medida real válida.');return true;}
  s.refReady=true;s.markMode='route';render();return true;
 }
 if(a==='plan-undo'){if(s.markMode==='ref'){s.reference.pop();s.refReady=false;s.route=[];s.free=[];}else if(s.measureKind==='free')s.free.pop();else s.route.pop();render();return true;}
 if(a==='plan-clear-route'){if(s.measureKind==='free')s.free=[];else s.route=[];render();return true;}
 const v=hooks.getDB().visits.find(v=>v.id===s.id);
 if(a==='plan-save-measure'){const sum=totalRoute(s),p=s.photos.measure,k=p&&s.refReady?scale(s.reference,Number(String(s.cm).replace(',','.')),p.w,p.h):null;const vals=s.measureKind==='ar'?s.ar:s.measureKind==='free'&&k!==null&&p?freeDistances(s.free,p.w,p.h,k):[];const round=n=>Math.round(n*100)/100;const data=s.measureKind==='route'&&sum!==null?{meters:round(sum),method:'photo-reference'}:vals.length?{distances:vals.map(round),method:s.measureKind==='ar'?'arcore':'photo-free'}:null;if(v&&data){v.installationMeasure={...data,updatedAt:new Date().toISOString()};hooks.saveDB();hooks.toast('Medida estimada guardada.');render();}return true;}
 const o=s.result?.options[s.selected];
 if((a==='plan-save'||a==='plan-quote')&&o){
  const description=[o.title,o.interior,o.exterior].filter(Boolean).join('. ');
  if(a==='plan-save'&&v){v.installationPlan={title:o.title,description,checks:o.checks,notes:s.notes,equipment:s.equipment,updatedAt:new Date().toISOString()};s.saved=v.installationPlan;hooks.saveDB();hooks.toast('Planificación guardada sin fotos.');render();}
  if(a==='plan-quote'&&hooks.confirm('¿Usar esta alternativa como borrador del presupuesto? Confirmá primero que sea viable en obra.')){hooks.quote(v,description);}
  return true;
 }
 return true;
}
function onArResult(value){if(!session||session.mode!=='measure'||session.measureKind!=='ar')return;if(value?.error){hooks.toast(value.error);return;}if(value?.cancelled)return;session.ar=Array.isArray(value?.distances)?value.distances.filter(n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=100).slice(0,15):[];render();}
window.EYRPlanner={init,open,close,handle,onNativePhoto,onArResult,fileChange,distance,scale,segments,freeDistances,totalRoute,pointOK};
})();
