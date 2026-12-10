/* EYR v3.3 · Presupuestos sin duplicación.
  Simple: trabajos con importe único en la misma lista.
  Formal: servicio y alcance por un lado, conceptos económicos descriptivos por otro.
  Los tres formatos anteriores siguen disponibles para documentos existentes. */
(function(){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isModern=q=>['simple','formal'].includes(q?.mode);
const numberValue=x=>typeof x==='number'&&Number.isFinite(x)?x:Number(String(x??'0').replace(/\./g,'').replace(',','.'))||0;
const money=x=>new Intl.NumberFormat('es-AR',{maximumFractionDigits:2}).format(numberValue(x));
const amount=(row)=>Math.max(0,Number(row.qty)||0)*Math.max(0,numberValue(row.unit));
const total=q=>(q.items||[]).reduce((s,row)=>s+amount(row),0);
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
function render(q,env){
 const clients=env.clients||[],visits=env.visits||[];
 const services=env.serviceOptions||'<option value="">Elegir trabajo frecuente</option>';
 const fmtTotal=env.fmt||fmt;
 const customerChoice=clients.map(c=>'<option value="'+esc(c.id)+'" '+(q.clientId===c.id?'selected':'')+'>'+esc(c.name)+'</option>').join('');
 const visitChoices=visits.filter(v=>(!q.clientId&&!q.client)||(v.clientId&&v.clientId===q.clientId)||(String(v.client||'').toLowerCase()===String(q.client||'').toLowerCase())).map(v=>
  '<option value="'+esc(v.id)+'" '+(q.visitId===v.id?'selected':'')+'>'+esc((v.date||'')+' · '+(v.client||'')+' · '+(v.description||'').slice(0,45))+'</option>').join('');
 const simple=q.mode==='simple';
 const economic='<div id="item-rows" class="eyr-q-items">'+(q.items||[]).map((x,i)=>row(x,i,!simple)).join('')+'</div>'+
 '<button type="button" class="btn btn-small" data-action="add-item">+ '+(simple?'Agregar otro trabajo':'Agregar concepto económico')+'</button>';
 const info='<details class="eyr-q-optional"><summary>Datos adicionales del cliente y del equipo <small>Opcional</small></summary>'+
 '<div class="form-grid">'+env.field('cuit','CUIT / DNI',q.cuit)+env.field('phone','Teléfono',q.phone)+env.field('address','Domicilio del servicio',q.address,'full')+
 '<div class="field full"><label>Visita vinculada</label><select name="visitId"><option value="">Sin visita relacionada</option>'+visitChoices+'</select></div>'+
 '</div>'+env.equipment(q)+'</details>';
 const advanced='<details class="eyr-q-optional" '+(q.showQuoteExtras?'open':'')+'><summary>Condiciones, observaciones y anticipo <small>Opcional</small></summary>'+
 '<div class="form-grid">'+env.field('validity','Validez (días)',q.validity,'','number','min="0"')+
 env.field('advance','Anticipo (%)',q.advance,'','number','min="0" max="100"')+
 env.area('conditions','Condiciones comerciales',q.conditions,'full')+
 env.area('exclusions','No incluye / exclusiones',q.exclusions,'full',3)+
 env.area('observations','Observaciones adicionales',q.observations,'full',3)+
 '<div class="field full"><label>Estado</label><select id="f-status" name="status">'+
 ['borrador','enviado','aceptado','rechazado'].map(s=>'<option value="'+s+'" '+(q.status===s?'selected':'')+'>'+({'borrador':'Borrador','enviado':'Enviado','aceptado':'Aceptado','rechazado':'Rechazado'}[s])+'</option>').join('')+'</select></div></div></details>';
 return env.headings(q.id?'Editar presupuesto':'Nuevo presupuesto','Elegí el formato, anotá los trabajos y prepará el PDF.')+
 '<div class="quote-layout eyr-quote-modern"><form class="panel" id="quote-form">'+
 '<div class="eyr-q-mode"><span>Presentación del presupuesto</span><div class="eyr-q-switch">'+
 [['simple','Simple · Hogar'],['formal','Formal · Empresa']].map(([id,label])=>'<button type="button" data-action="set-mode" data-mode="'+id+'" class="'+(q.mode===id?'active':'')+'" aria-pressed="'+(q.mode===id)+'">'+label+'</button>').join('')+
 '</div><p>'+(simple?'Una lista de trabajos con sus precios. Sin repetir la descripción.':'Alcance detallado y resumen económico independiente, ideal para hoteles y empresas.')+'</p></div>'+
 '<div class="eyr-q-section"><h3>1. Cliente</h3><div class="form-grid">'+
 env.field('date','Fecha',q.date,'','date','required')+
 '<div class="field"><label>N.º presupuesto</label><strong class="eyr-q-number">'+esc(String(q.number||0).padStart(4,'0'))+'</strong></div>'+
 '<div class="field full"><label for="f-clientId">Cliente guardado (opcional)</label><select name="clientId" id="f-clientId"><option value="">Escribir nombre</option>'+customerChoice+'</select></div>'+
 env.field('client','Cliente / razón social',q.client,'full','text','required')+'</div>'+info+'</div>'+
 '<div class="eyr-q-section">'+(simple?'<h3>2. Trabajos y precios</h3><p class="eyr-q-help">Cada trabajo se escribe una sola vez y aparece junto a su precio en el PDF.</p>':
 '<h3>2. Servicio y alcance</h3>'+env.field('title','Nombre del servicio',q.title||'','full','text','placeholder="Ej.: Reemplazo de burletes en heladeras comerciales"')+
 '<p class="eyr-q-help">Detallá qué se realizará, sin repetir precios.</p>'+tasks(q)+
 '<h3 class="eyr-q-subheading">3. Resumen económico</h3><p class="eyr-q-help">Usá nombres claros para los conceptos: materiales, mano de obra, ajustes, etc.</p>')+
 economic+
 '<div class="eyr-q-template"><select id="template-quote">'+services+'</select><button type="button" class="btn btn-small btn-blue" data-action="use-template-quote">+ Trabajo frecuente</button></div>'+
 '<div class="total-box eyr-q-total"><span><b>Total del presupuesto</b></span><strong id="current-total">'+fmtTotal(total(q))+'</strong></div></div>'+
 '<div class="eyr-q-section">'+advanced+'</div>'+
 '<div class="form-actions eyr-q-actions"><button class="btn" type="button" data-page="presupuestos">Cancelar</button>'+
 '<button class="btn" type="button" data-action="preview-draft">Vista previa</button>'+
 '<button class="btn btn-blue" type="submit">Guardar presupuesto</button>'+
 '<button class="btn btn-primary" type="button" data-action="save-pdf-draft">Guardar y generar PDF</button></div></form></div>';
}
function preview(q,settings,env){
 const f=env.fmt||fmt,number=String(q.number||0).padStart(4,'0');
 const simple=q.mode==='simple';
 const rows=(q.items||[]).filter(x=>String(x.description||'').trim());
 const list=rows.map((x,i)=>'<tr><td>'+ (i+1) +'</td><td>'+esc(x.description)+ (Number(x.qty)!==1?' × '+esc(x.qty):'')+'</td><td>'+f(amount(x))+'</td></tr>').join('');
 const table='<table class="eyr-q-preview-table"><thead><tr><th>Ítem</th><th>Descripción</th><th>Importe</th></tr></thead>'+
 '<tbody>'+list+'</tbody></table>';
 const formalList=(q.tasks||[]).filter(Boolean);
 const amountRows=rows.map(x=>'<div class="detail-row"><span>'+esc(x.description)+(Number(x.qty)!==1?' × '+esc(x.qty):'')+'</span><strong>'+f(amount(x))+'</strong></div>').join('');
 const report= simple?'<h3>Descripción del trabajo</h3>'+table:
 '<h3>Descripción del trabajo</h3><p><b>Servicio:</b> '+esc(q.title||'Servicio técnico')+'</p>'+
 (formalList.length?'<p><b>Alcance de los trabajos:</b></p><ul>'+formalList.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'')+
 '<h3>Detalle económico</h3>'+amountRows;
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
 '<div class="form-actions"><button class="btn" data-action="close-modal">Cerrar</button>'+
 '<button class="btn btn-primary" data-action="pdf-preview" data-id="'+esc(q.id||'')+'">Generar PDF</button>'+
 '<button class="btn btn-blue" data-action="view-quote-preview" data-id="'+esc(q.id||'')+'">👁 Ver PDF</button>'+
 '<button class="btn btn-primary" data-action="share-quote-preview" data-id="'+esc(q.id||'')+'">↗ Enviar</button></div>';
}
function convert(from,next){
 if(!['simple','formal'].includes(next)||from.mode===next)return;
 const original=from.mode;
 if(original==='simple'){
  from.simpleItems=JSON.parse(JSON.stringify(from.items||[]));
  from.tasks=(from.items||[]).map(x=>String(x.description||'').trim()).filter(Boolean);
  from.title=from.title||'Servicio técnico';
  if(Array.isArray(from.formalItems)&&from.formalItems.length)from.items=JSON.parse(JSON.stringify(from.formalItems));
  else {
   const existing=(from.simpleItems||[]).filter(x=>x.description);
   const byCategory=new Map();
   for(const row of existing){const k=row.category||'manoobra';byCategory.set(k,(byCategory.get(k)||0)+amount(row));}
   from.items=[...byCategory.entries()].map(([k,value])=>({
    description:k==='materiales'?'Provisión de materiales e insumos necesarios':k==='otros'?'Servicios y suministros complementarios':'Mano de obra especializada, instalación y ajustes',
    category:k,qty:1,unit:value}));
   if(!from.items.length)from.items=[{description:'Mano de obra especializada, instalación y ajustes',category:'manoobra',qty:1,unit:0}];
  }
  from.mode='formal';
 }else{
  from.formalItems=JSON.parse(JSON.stringify(from.items||[]));
  const savedSimple=Array.isArray(from.simpleItems)&&from.simpleItems.length?from.simpleItems:null;
  from.items=savedSimple&&Math.abs(savedSimple.reduce((s,x)=>s+amount(x),0)-total(from))<.01?JSON.parse(JSON.stringify(savedSimple)):(from.items||[]).map(x=>({...x,category:x.category||'manoobra'}));
  if(!from.items.length)from.items=[{description:'',category:'manoobra',qty:1,unit:total(from)}];
  from.mode='simple';
 }
}
window.EYRQuoteModern={isModern,render,preview,total,convert};
})();