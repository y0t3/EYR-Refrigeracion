/* EYR v3.4 · Redactor de presupuestos formales local, sin IA ni servidor. */
(function(){
'use strict';
const types={instalacion:'Instalación',mantenimiento:'Mantenimiento',reparacion:'Reparación',reemplazo:'Reemplazo',diagnostico:'Diagnóstico técnico',limpieza:'Limpieza técnica',otro:'Servicio técnico'};
const equipment={aire:'aire acondicionado',heladera:'heladera comercial',camara:'cámara frigorífica',refrigeracion:'sistema de refrigeración',otro:'equipo indicado'};
const steps={
 inspeccion:'Relevamiento inicial y verificación de las condiciones de intervención.',
 retiro:'Retiro de los elementos existentes indicados para la tarea.',
 materiales:'Provisión de los materiales e insumos especificados para el servicio.',
 ejecucion:'Ejecución de la intervención indicada sobre el equipo.',
 ajuste:'Colocación, regulación y ajustes de los componentes intervenidos.',
 prueba:'Pruebas de funcionamiento y control final de la intervención.'
};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=v=>String(v??'').trim().replace(/\s+/g,' ').slice(0,320);
function options(data,current){return '<option value="">Seleccionar</option>'+Object.entries(data).map(([key,label])=>
 '<option value="'+key+'" '+(key===current?'selected':'')+'>'+esc(label)+'</option>').join('');}
function form(q){
 const v={type:'',equipment:'',detail:'',stages:[],...(q.quoteAssistant||{})};
 const checkboxes=Object.entries(steps).map(([key,label])=>
 '<label><input type="checkbox" data-assist-stage="'+key+'" '+((v.stages||[]).includes(key)?'checked':'')+'><span>'+esc(label)+'</span></label>').join('');
 return '<div class="eyr-q-assistant"><div class="eyr-q-assistant-title"><strong>✨ Asistente de redacción</strong>'+
 '<p>Indicá qué se va a hacer y EYR redacta el servicio y su alcance para que después los revises.</p></div>'+
 '<div class="form-grid"><div class="field"><label for="assist-type">Tipo de trabajo</label>'+
 '<select id="assist-type" name="assistType">'+options(types,v.type)+'</select></div>'+
 '<div class="field"><label for="assist-equipment">Equipo o sector</label>'+
 '<select id="assist-equipment" name="assistEquipment">'+options(equipment,v.equipment)+'</select></div>'+
 '<div class="field full"><label for="assist-detail">¿Qué se va a hacer?</label>'+
 '<textarea id="assist-detail" name="assistDetail" rows="2" maxlength="320" placeholder="Ej.: Reemplazar los burletes deteriorados de las puertas">'+esc(v.detail)+'</textarea></div></div>'+
 '<div class="eyr-q-assistant-stages"><b>¿Qué incluye el trabajo? Marcá solo lo previsto.</b>'+checkboxes+'</div>'+
 '<button type="button" class="btn btn-primary eyr-q-assist-generate" data-action="quote-assist-generate">✨ Redactar automáticamente</button>'+
 '<p class="eyr-q-assist-note">El texto se puede editar. No agregamos materiales, tareas, cantidades ni precios que no hayas indicado.</p></div>';
}
function capture(f,q){
 if(!f||!q||q.mode!=='formal')return;
 const type=f.elements?.namedItem('assistType'),sector=f.elements?.namedItem('assistEquipment'),detail=f.elements?.namedItem('assistDetail');
 q.quoteAssistant={type:type?.value||'',equipment:sector?.value||'',detail:(detail?.value||'').slice(0,320),
  stages:[...f.querySelectorAll('[data-assist-stage]')].filter(el=>el.checked).map(el=>el.dataset.assistStage)};
}
function suggest(q){
 const input=q.quoteAssistant||{};
 if(!types[input.type]||!equipment[input.equipment]||!clean(input.detail))
  return {ok:false,error:'Elegí el tipo de trabajo y el equipo, y escribí brevemente qué se va a realizar.'};
 const detail=clean(input.detail).replace(/[.!?]+$/,'');
 const title=types[input.type]+' en '+equipment[input.equipment]+': '+detail.charAt(0).toLocaleLowerCase('es-AR')+detail.slice(1);
 const selected=[...new Set((input.stages||[]).filter(x=>steps[x]))];
 const scope=selected.map(x=>steps[x]);
 if(!scope.length)scope.push('Realización del servicio indicado: '+detail+'.');
 const active=(q.items||[]).filter(row=>clean(row.description)||Number(row.unit)>0);
 const items=[];
 if(selected.includes('materiales'))items.push({description:'Provisión de materiales e insumos especificados',category:'materiales',qty:1,unit:0});
 items.push({description:'Mano de obra especializada del servicio indicado',category:'manoobra',qty:1,unit:0});
 return {ok:true,title,tasks:scope,items:active.length?null:items,existingValues:active.length>0};
}
window.EYRQuoteAssist={types,equipment,steps,form,capture,suggest};
})();