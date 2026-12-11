/* EYR v3.3 · Presupuestos sin duplicación.
  Simple: trabajos con importe único en la misma lista.
  Formal: servicio y alcance por un lado, conceptos económicos descriptivos por otro.
  Los tres formatos anteriores siguen disponibles para documentos existentes. */
(function(){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isModern=q=>['simple','formal'].includes(q?.mode);
const globalMode=q=>(q?.mode==='simple'&&q?.simplePriceMode==='global')||
 (q?.mode==='formal'&&q?.formalPriceMode==='global');
const numberValue=x=>typeof x==='number'&&Number.isFinite(x)?x:Number(String(x??'0').replace(/\./g,'').replace(',','.'))||0;
const money=x=>new Intl.NumberFormat('es-AR',{maximumFractionDigits:2}).format(numberValue(x));
const amount=(row)=>Math.max(0,Number(row.qty)||0)*Math.max(0,numberValue(row.unit));
const total=q=>globalMode(q)?Math.max(0,numberValue(q.globalPrice)):(q.items||[]).reduce((s,row)=>s+amount(row),0);
const fmt=x=>'$ '+money(x);
function row(x,i,formal=false){
 const label=formal?'Concepto económico':'Trabajo o servicio';
 const text=formal?'Ej.: Provisión de materiales e insumos':'Ej.: Instalación de aire acondicionado';
 return '<div class="eyr-q-row" data-quote-row="'+i+'">'+
 '<div class="eyr-q-description"><label>'+label+'</label><input aria-label="'+label+' '+(i+1)+'" data-item="'+i+'" data-key="description" placeholder="'+text+'" value="'+esc(x.description||'')+'"></div>'+
 '<div class="eyr-q-count"><label>Cantidad</label><input aria-label="Cantidad '+(i+1)+'" type="number" min="0.01" step="0.01" data-item="'+i+'" data-key="qty" value="'+esc(x.qty??1)+'"></div>'+
 '<div class="eyr-q-price"><label>'+ (formal?'Importe unitario':'Precio unitario') +'</label><input aria-label="Precio unitario '+(i+1)+'" type="text" inputmode="decimal" autocomplete="off" data-money="1" data-item="'+i+'" data-key="unit" value="'+esc(money(x.unit||0))+'"></div>'+
 '<button type="button" class="btn btn-small btn-danger eyr-q-remove" data-action="remove-item" data-index="'+i+'" aria-label="Quitar fila '+(i+1)+'">×</button></div>';
}
function tasks(q){
 const rows=Array.isArray(q.tasks)?q.tasks:[];
 return '<div id="task-rows" class="eyr-q-scope-list">'+(rows.length?rows:['']).map((t,i)=>
 '<div class="task-row"><input type="text" data-task="'+i+'" aria-label="Tarea '+(i+1)+'" value="'+esc(t)+'" placeholder="Ej.: Relevamiento y verificación de burletes"><button class="btn btn-danger btn-small" type="button" data-action="remove-task" data-index="'+i+'" aria-label="Quitar tarea">×</button></div>').join('')+
 '</div><button type="button" class="btn btn-small" data-action="add-task">+ Agregar tarea</button>';
}
function aiMode(q){return q.mode==='formal'&&(q.quoteEntry==='ai'||(!q.id&&q.quoteEntry!=='manual'));}
function syncConcepts(q){
 const clean=s=>String(s||'').trim();
 const norm=s=>clean(s).toLocaleLowerCase('es-AR').replace(/[.!]+$/,'');
 const names=[...new Set((q.tasks||[]).map(clean).filter(Boolean))];
 if(!names.length&&clean(q.title))names.push(clean(q.title));
 if(!names.length)return;
 const old=(q.items||[]).filter(x=>clean(x.description)&&(!['Servicio técnico presupuestado','Servicio técnico'].includes(clean(x.description))||Number(x.unit)>0&&numberValue(x.unit)!==numberValue(q.globalPrice)));
 const existing=new Map(old.map(x=>[norm(x.description),x]));
 q.items=names.map(description=>existing.get(norm(description))||{description,category:'manoobra',qty:1,unit:'',aiAuto:true});
 for(const x of old)if(!q.items.includes(x)&&(!x.aiAuto||x.unit!==''&&x.unit!=null))q.items.push(x);
}
function render(q,env){
 const clients=env.clients||[],visits=env.visits||[];
 const services=env.serviceOptions||'<option value="">Elegir trabajo frecuente</option>';
 const fmtTotal=env.fmt||fmt;
 const customerChoice=clients.map(c=>'<option value="'+esc(c.id)+'" '+(q.clientId===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('');
 const visitChoices=visits.filter(v=>(!q.clientId&&!q.client)||(v.clientId&&v.clientId===q.clientId)||(String(v.client||'').toLowerCase()===String(q.client||'').toLowerCase())).map(v=>
  '<option value="'+esc(v.id)+'" '+(q.visitId===v.id?'selected':'')+'>'+esc((v.date||'')+' · '+(v.client||'')+' · '+(v.description||'').slice(0,45))+'</option>').join('');
 const simple=q.mode==='simple',global=globalMode(q);
 const economic='<div id="item-rows" class="eyr-q-items">'+(q.items||[]).map((x,i)=>row(x,i,!simple)).join('')+'</div>'+
 '<button type="button" class="btn btn-small" data-action="add-item">+ '+(simple?'Agregar otro trabajo':'Agregar concepto económico')+'</button>';
 const info='<details class="eyr-q-optional"><summary>Datos adicionales del cliente y del equipo <small>Opcional</small></summary>'+
 '<div class="form-grid">'+env.field('cuit','CUIT / DNI',q.cuit)+env.field('phone','Teléfono',q.phone)+env.field('address','Domicilio del servicio',q.address,'full')+
 '<div class="field full"><label>Visita vinculada</label><select name="visitId"><option value="">Sin visita relacionada</option>'+visitChoices+'</select></div>'+
 '</div>'+env.equipment(q)+'</details>';
 const entrySwitch='<div class="eyr-q-price-choice"><button type="button" data-action="quote-entry" data-mode="ai" class="'+(aiMode(q)?'active':'')+'">✨ Asistente IA</button><button type="button" data-action="quote-entry" data-mode="manual" class="'+(!aiMode(q)?'active':'')+'">Carga manual</button></div>';
 if(aiMode(q)){
  const notes=q.quoteAssistant?.notes??q.quoteAssistant?.detail??'';
  const prepared=!!q.aiPreparedNotes&&q.aiPreparedNotes===notes;
  const compactRows='<div id="item-rows">'+(q.items||[]).map((x,i)=>'<div class="eyr-ai-economic"><div class="field"><label>Trabajo '+(i+1)+'</label><input data-item="'+i+'" data-key="description" value="'+esc(x.description||'')+'"></div><input type="hidden" data-item="'+i+'" data-key="qty" value="'+esc(x.qty??1)+'"><div class="field"><label>Precio ($)'+(Number(x.qty||1)!==1?' por unidad × '+esc(x.qty):'')+'</label><input data-item="'+i+'" data-key="unit" data-money="1" inputmode="decimal" placeholder="Ingresar precio" value="'+esc(x.unit===''||x.unit==null?'':money(x.unit))+'"></div><button type="button" class="btn btn-small" data-action="remove-item" data-index="'+i+'">Quitar</button></div>').join('')+'</div>';
  return env.headings(q.id?'Editar presupuesto':'Nuevo presupuesto formal','Tres pasos y listo.')+
  '<div class="quote-layout eyr-quote-modern"><form class="panel" id="quote-form">'+entrySwitch+
  '<div class="eyr-q-section"><h3>1. Cliente</h3><div class="form-grid"><div class="field full"><label>Cliente guardado</label><select name="clientId" id="f-clientId"><option value="">Escribir nombre</option>'+customerChoice+'</select></div>'+env.field('client','Cliente / razón social',q.client,'full','text','required')+'</div>'+info+'</div>'+
  '<div class="eyr-q-section"><h3>2. ¿Qué trabajo hay que hacer?</h3><p class="eyr-q-help">Contalo con tus palabras. No hace falta redactarlo formalmente.</p><textarea id="assist-notes" name="assistNotes" rows="4" maxlength="1000" placeholder="Ej.: sacar aire viejo, instalar uno nuevo, cambiar caños y hacer vacío.">'+esc(notes)+'</textarea><button type="button" class="btn btn-small eyr-document-voice" data-action="document-voice" data-target="assist-notes">🎙 Dictar trabajo</button></div>'+
  '<div class="eyr-q-section"><h3>3. Precio del trabajo</h3><div class="eyr-q-price-choice"><button type="button" data-action="formal-price-mode" data-mode="global" class="'+(global?'active':'')+'">Precio global</button><button type="button" data-action="formal-price-mode" data-mode="items" class="'+(!global?'active':'')+'">Por trabajo / ítem</button></div>'+
  (global?env.field('globalPrice','Precio total ($)',money(q.globalPrice||0),'full','text','inputmode="decimal" data-money="1"'):('<p class="eyr-q-help">Prepará los trabajos y completá sus precios.</p><button type="button" class="btn btn-blue" data-action="ai-prepare-concepts">✨ Preparar conceptos</button>'+((prepared||(q.items||[]).some(x=>x.description))?compactRows+'<button type="button" class="btn btn-small" data-action="add-item">+ Agregar concepto</button>':'')+(numberValue(q.globalPrice)>0?'<p class="eyr-q-help">Precio global de referencia: '+fmtTotal(numberValue(q.globalPrice))+'</p>':'')))+
  '<div class="total-box eyr-q-total"><span>Total del presupuesto</span><strong id="current-total">'+fmtTotal(total(q))+'</strong></div></div>'+
  '<button type="button" class="btn btn-primary eyr-ai-main" data-action="ai-generate-quote">✨ Generar presupuesto con IA</button><p class="eyr-q-help">Revisá el resultado antes de generar el PDF.</p><div class="form-actions"><button type="button" class="btn" data-page="presupuestos">Cancelar</button></div></form></div>';
 }
 const advanced='<details class="eyr-q-optional" '+(q.showQuoteExtras?'open':'')+'><summary>Condiciones, observaciones y anticipo <small>Opcional</small></summary>'+
 '<div class="form-grid">'+env.field('validity','Validez (días)',q.validity,'','number','min="0"')+
 env.field('advance','Anticipo (%)',q.advance,'','number','min="0" max="100"')+
 env.area('conditions','Condiciones comerciales',q.conditions,'full')+
 env.area('exclusions','No incluye / exclusiones',q.exclusions,'full',3)+
 env.area('observations','Observaciones adicionales',q.observations,'full',3)+
 '<div class="field full"><label>Estado</label><select id="f-status" name="status">'+
 ['borrador','enviado','aceptado','rechazado'].map(s=>'<option value="'+s+'" '+(q.status===s?'selected':'')+'>'+({'borrador':'Borrador','enviado':'Enviado','aceptado':'Aceptado','rechazado':'Rechazado'}[s])+'</option>').join('')+'</select></div></div></details>';
 return env.headings(q.id?'Editar presupuesto':'Nuevo presupuesto','Elegí el formato, anotá los trabajos y prepará el PDF.')+
 '<div class="quote-layout eyr-quote-modern"><form class="panel" id="quote-form">'+(q.mode==='formal'?entrySwitch:'')+
 '<div class="eyr-q-mode"><span>Presentación del presupuesto</span><div class="eyr-q-switch">'+
 [['simple-global','Simple · Global'],['simple-items','Simple · Por ítem'],['formal','Formal · Empresa']].map(([id,label])=>{
 const active=id==='formal'?q.mode==='formal':q.mode==='simple'&&(id==='simple-global'?global:!global);
 return '<button type="button" data-action="set-mode" data-mode="'+id+'" class="'+(active?'active':'')+'" aria-pressed="'+active+'">'+label+'</button>';
 }).join('')+
 '</div><p>'+(global?'Trabajos detallados sin precios individuales. Solo se muestra el total.':simple?'Cada trabajo tiene su precio en una sola lista.':'Alcance técnico y resumen económico, para hoteles y empresas.')+'</p></div>'+
 '<div class="eyr-q-section"><h3>1. Cliente</h3><div class="form-grid">'+
 env.field('date','Fecha',q.date,'','date','required')+
 '<div class="field"><label>N.º presupuesto</label><strong class="eyr-q-number">'+esc(String(q.number||0).padStart(4,'0'))+'</strong></div>'+
 '<div class="field full"><label for="f-clientId">Cliente guardado (opcional)</label><select name="clientId" id="f-clientId"><option value="">Escribir nombre</option>'+customerChoice+'</select></div>'+
 env.field('client','Cliente / razón social',q.client,'full','text','required')+'</div>'+info+'</div>'+
 '<div class="eyr-q-section">'+(simple?
    (global?'<h3>2. Trabajos incluidos</h3><p class="eyr-q-help">Describí cada trabajo sin ponerle un importe individual.</p>'+tasks(q)+
    '<div class="eyr-q-global-price">'+env.field('globalPrice','Precio global ($)',money(q.globalPrice||0),'full','text','inputmode="decimal" data-money="1" autocomplete="off"')+'</div>':
    '<h3>2. Trabajos y precios</h3><p class="eyr-q-help">Cada trabajo aparece una sola vez junto a su importe.</p>'+economic):
  '<h3>2. Descripción del servicio</h3>'+(window.EYRQuoteAssist?.form(q)||'')+
  '<div class="eyr-q-generated"><h4>Texto para el presupuesto</h4><p>Así aparecerá en el documento. Si querés, podés corregirlo.</p>'+
  env.field('title','Nombre del servicio',q.title||'','full','text','placeholder="Ej.: Reemplazo de burletes en heladeras comerciales"')+
  '<p class="eyr-q-help">Alcance de los trabajos</p>'+tasks(q)+'</div>'+
  '<h3 class="eyr-q-subheading">3. Precio del trabajo</h3><p class="eyr-q-help">Elegí cómo mostrar el precio en el PDF. Los importes nunca los decide la IA.</p>'+
  '<div class="eyr-q-price-choice"><button type="button" data-action="formal-price-mode" data-mode="global" class="'+(global?'active':'')+'">Precio global</button>'+
  '<button type="button" data-action="formal-price-mode" data-mode="items" class="'+(!global?'active':'')+'">Por trabajo / concepto</button></div>'+
  (global?'<div class="eyr-q-global-price">'+env.field('globalPrice','Precio total ($)',money(q.globalPrice||0),'full','text','inputmode="decimal" data-money="1" autocomplete="off"')+'</div>':economic))+

 '<div class="eyr-q-template"><select id="template-quote">'+services+'</select><button type="button" class="btn btn-small btn-blue" data-action="use-template-quote">+ Trabajo frecuente</button></div>'+
 '<div class="total-box eyr-q-total"><span><b>Total del presupuesto</b></span><strong id="current-total">'+fmtTotal(total(q))+'</strong></div></div>'+
 '<div class="eyr-q-section">'+advanced+'</div>'+
 (q.mode==='formal'?'<div class="eyr-q-ai-submit"><button class="btn btn-primary" type="button" data-action="ai-generate-quote">✨ Generar presupuesto con IA</button>'+
 '<p>EYR prepara el texto y abre la vista previa. Revisá antes de guardar o enviar. Solo se comparte el texto técnico, sin datos del cliente ni precios.</p>'+
 '<button type="button" class="btn btn-small" data-action="ai-open">⚙️ Conectar IA</button></div>':'')+
 '<div class="form-actions eyr-q-actions"><button class="btn" type="button" data-page="presupuestos">Cancelar</button>'+
 '<button class="btn" type="button" data-action="preview-draft">Vista previa</button>'+
 '<button class="btn btn-blue" type="submit">Guardar presupuesto</button>'+
 '<button class="btn btn-primary" type="button" data-action="save-pdf-draft">Guardar y generar PDF</button></div></form></div>';
}
function globalWorkLines(q){
 const clean=v=>String(v??'').trim();
 const key=v=>clean(v).toLocaleLowerCase('es-AR').replace(/[.!]+$/,'');
 const tasks=(Array.isArray(q.tasks)?q.tasks:[]).map(clean).filter(Boolean);
 if(q.mode!=='formal')return tasks;
 const title=clean(q.title),notes=clean(q.quoteAssistant?.notes||q.quoteAssistant?.detail);
 const generic=/^(?:servicio|trabajo|presupuesto)(?:\s+t[eé]cnico)?(?:\s+(?:presupuestado|general))?\.?$/i.test(title);
 const lines=title&&!generic?[title,...tasks]:tasks.length?tasks:notes?[notes]:title?[title]:[];
 const seen=new Set();
 return lines.filter(v=>{const k=key(v);if(seen.has(k))return false;seen.add(k);return true;});
}
function preview(q,settings,env){
 const f=env.fmt||fmt,number=String(q.number||0).padStart(4,'0');
 const simple=q.mode==='simple',global=globalMode(q);
 const rows=(q.items||[]).filter(x=>String(x.description||'').trim());
 const list=rows.map((x,i)=>'<tr><td>'+ (i+1) +'</td><td>'+esc(x.description)+ (Number(x.qty)!==1?' × '+esc(x.qty):'')+'</td><td>'+f(amount(x))+'</td></tr>').join('');
 const table='<table class="eyr-q-preview-table"><thead><tr><th>Ítem</th><th>Descripción</th><th>Importe</th></tr></thead>'+
 '<tbody>'+list+'</tbody></table>';
 const formalList=(q.tasks||[]).filter(Boolean);
 const amountRows=rows.map(x=>'<div class="detail-row"><span>'+esc(x.description)+(Number(x.qty)!==1?' × '+esc(x.qty):'')+'</span><strong>'+f(amount(x))+'</strong></div>').join('');
 const report=global?'<h3>Descripción del trabajo</h3><ul>'+globalWorkLines(q).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':
 simple?'<h3>Descripción del trabajo</h3>'+table:
 '<h3>Descripción del trabajo</h3><p><b>Servicio:</b> '+esc(q.title||'Servicio técnico')+'</p>'+
 (formalList.length?'<p><b>Alcance de los trabajos:</b></p><ul>'+formalList.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+
 (q.formalPriceMode==='global'?'':'<h3>Detalle económico</h3>'+amountRows);
 const adv=Number(q.advance)||0,sum=total(q);
 return '<div class="preview-sheet eyr-q-preview"><div class="preview-header"><img src="assets/logo-pdf.jpg" alt="Logo EYR">'+
 '<div><strong>'+esc(settings.business)+'</strong><br>CUIT: '+esc(settings.cuit)+'<br>'+esc(settings.tax)+'<br>'+esc(settings.address)+'<br>'+esc(settings.phone)+'</div></div>'+
 '<div style="margin-top:21px">Fecha: <strong>'+esc(env.dateLong(q.date))+'</strong><br>Cliente: <strong>'+esc(q.client)+'</strong>'+
 (q.cuit?'<br>CUIT / DNI: '+esc(q.cuit):'')+(q.address?'<br>Domicilio: '+esc(q.address):'')+'</div>'+
 '<h2>PRESUPUESTO DE SERVICIO TÉCNICO</h2>'+report+
 '<div class="preview-total"><span>TOTAL GENERAL</span><span>'+f(sum)+'</span></div>'+
 '<h3>Condiciones comerciales</h3><div>Presupuesto válido por '+(Number(q.validity)||0)+' días corridos (hasta el '+esc(env.dateText(env.plusDays(q.date,q.validity)))+').</div>'+
 (adv?'<div>Anticipo del '+adv+'%: '+f(sum*adv/100)+'. Saldo: '+f(sum*(100-adv)/100)+'.</div>':'')+
 (q.conditions?'<div style="white-space:pre-wrap">'+esc(q.conditions)+'</div>':'')+
 (q.exclusions?'<h3>Exclusiones</h3><div style="white-space:pre-wrap">'+esc(q.exclusions)+'</div>':'')+
 (q.observations?'<h3>Observaciones</h3><div style="white-space:pre-wrap">'+esc(q.observations)+'</div>':'')+'</div>'+
 '<div class="form-actions"><button class="btn" data-action="close-modal">Cerrar</button>'+(!q.id&&aiMode(q)?'<button class="btn" data-action="quote-edit-text">Editar texto</button>':'')+
 '<button class="btn btn-primary" data-action="pdf-preview" data-id="'+esc(q.id||'')+'">Generar PDF</button>'+
 '<button class="btn btn-blue" data-action="view-quote-preview" data-id="'+esc(q.id||'')+'">👁 Ver PDF</button>'+
 '<button class="btn btn-primary" data-action="share-quote-preview" data-id="'+esc(q.id||'')+'">↗ Enviar</button></div>';
}

function changePriceMode(q,next){
 if(q.mode!=='simple'||!['global','items'].includes(next))return;
 const old=q.simplePriceMode||'items';
 if(old===next)return;
 if(next==='global'){
  q.simpleItems=JSON.parse(JSON.stringify(q.items||[]));
  const value=(q.items||[]).reduce((sum,row)=>sum+amount(row),0);
  if(!(q.tasks||[]).some(t=>String(t||'').trim()))
   q.tasks=(q.items||[]).map(x=>String(x.description||'').trim()).filter(Boolean);
  q.globalPrice=value;
  q.simplePriceMode='global';
 }else{
  const saved=Array.isArray(q.simpleItems)?q.simpleItems:null;
  const budget=total(q);
  const oldTotal=saved?saved.reduce((sum,row)=>sum+amount(row),0):0;
  if(saved?.length&&Math.abs(oldTotal-budget)<.01)q.items=JSON.parse(JSON.stringify(saved));
  else {
   const descriptions=(q.tasks||[]).map(t=>String(t||'').trim()).filter(Boolean);
   q.items=(descriptions.length?descriptions:['Trabajo presupuestado']).map((description,i)=>({
    description,category:'manoobra',qty:1,unit:i===0?budget:0
   }));
  }
  q.simplePriceMode='items';
 }
}
function convert(from,next){
 if(!['simple','formal'].includes(next)||from.mode===next)return;
 const previous=total(from);
 if(from.mode==='simple'){
  const global=globalMode(from);
  from.simpleItems=JSON.parse(JSON.stringify(from.items||[]));
  from.simpleTasks=JSON.parse(JSON.stringify(from.tasks||[]));
  from.tasks=global?(from.tasks||[]):(from.items||[]).map(x=>String(x.description||'').trim()).filter(Boolean);
  from.title=from.title||'Servicio técnico';
  const existing=Array.isArray(from.formalItems)?from.formalItems:null;
  const existingTotal=existing?existing.reduce((a,x)=>a+amount(x),0):0;
  if(existing?.length&&Math.abs(existingTotal-previous)<.01)from.items=JSON.parse(JSON.stringify(existing));
  else if(global)from.items=[{description:'Servicio técnico presupuestado',category:'manoobra',qty:1,unit:previous}];
  else {
   const byCategory=new Map();
   for(const row of from.simpleItems){if(!row.description)continue;const cat=row.category||'manoobra';byCategory.set(cat,(byCategory.get(cat)||0)+amount(row));}
   from.items=[...byCategory.entries()].map(([cat,val])=>({
    description:cat==='materiales'?'Materiales e insumos del servicio':cat==='otros'?'Servicios complementarios':'Mano de obra del servicio',
    category:cat,qty:1,unit:val
   }));
   if(!from.items.length)from.items=[{description:'Servicio presupuestado',category:'manoobra',qty:1,unit:previous}];
  }
  from.formalPriceMode=global?'global':'items';
  if(global)from.globalPrice=previous;
  from.mode='formal';
 }else{
  from.formalItems=JSON.parse(JSON.stringify(from.items||[]));
  if(from.simplePriceMode==='global'){
   from.globalPrice=previous;
   from.tasks=Array.isArray(from.simpleTasks)&&from.simpleTasks.length?
    JSON.parse(JSON.stringify(from.simpleTasks)):(from.tasks||[]).filter(Boolean);
  }else{
   const saved=Array.isArray(from.simpleItems)&&from.simpleItems.length?from.simpleItems:null;
   from.items=saved&&Math.abs(saved.reduce((sum,row)=>sum+amount(row),0)-previous)<.01?JSON.parse(JSON.stringify(saved)):
     (from.items||[]).map(x=>({...x,category:x.category||'manoobra'}));
   if(!from.items.length)from.items=[{description:'Trabajo presupuestado',category:'manoobra',qty:1,unit:previous}];
   from.simplePriceMode='items';
  }
  from.mode='simple';
 }
}
window.EYRQuoteModern={isModern,render,preview,total,convert,changePriceMode,globalMode,aiMode,syncConcepts,globalWorkLines};
})();