/* EYR v3.2 · Firma electrónica presencial y voluntaria en remitos.
   Trazos compactos, sin servicios externos. No equivale a firma digital certificada.
   Se almacena una copia de los datos firmados para que el PDF represente lo aceptado. */
(function(){
'use strict';
let api=null,current=null,strokes=[],activeStroke=null,canvas=null,ctx=null,locked=false;
const statements={
  recibido:'Recibido, sin verificar el funcionamiento técnico',
  conforme:'Recibido conforme con lo detallado',
  observaciones:'Recibido con observaciones'
};
const legal='Declaro haber recibido el servicio detallado en este remito, en la fecha indicada, con el estado de recepción seleccionado y las observaciones consignadas. Mi firma acredita esta recepción, sin renunciar a garantías ni otros derechos que correspondan.';
function formatSignedTime(signature){
 const stamp=new Date(signature?.signedAt||'');
 if(!Number.isFinite(stamp.getTime()))return 'Fecha no disponible';
 // Conservar la zona horaria donde se firmó, aunque el remito se abra en otro celular.
 const options={day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'};
 if(signature?.timeZone&&signature.timeZone!=='local')options.timeZone=signature.timeZone;
 try{return new Intl.DateTimeFormat('es-AR',options).format(stamp);}
 catch(e){delete options.timeZone;return new Intl.DateTimeFormat('es-AR',options).format(stamp);}
}

const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function content(r){return {id:r.id,number:r.number,date:r.date,clientId:r.clientId||'',client:r.client||'',cuit:r.cuit||'',address:r.address||'',iva:r.iva||'',
 sourceQuoteId:r.sourceQuoteId||'',visitId:r.visitId||'',items:(r.items||[]).map(x=>({description:x.description||'',qty:Number(x.qty)||0,unit:Number(x.unit)||0}))};}
function equal(x,y){return JSON.stringify(x)===JSON.stringify(y);}
function signed(r){return !!r?.signature?.signedAt&&!!r?.signature?.strokes?.length;}
function canEdit(r){return !signed(r);}
function read(){return api?.getDB()?.remitos?.find(x=>x.id===current);}
function stateOptions(){return '<option value="">Elegir estado de recepción</option>'+Object.entries(statements).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('');}
function render(){
 if(!api||!current)return;
 const r=read();if(!r){api.toast('No se encontró este remito.');return;}
 const s=signed(r)?r.signature:null;
 const items=(r.items||[]).map(i=>'<div class="eyr-sign-item">'+esc(i.description)+' · '+esc(i.qty)+' × $'+Number(i.unit).toLocaleString('es-AR')+'</div>').join('');
 const body='<div class="eyr-sign"><div class="eyr-sign-head"><strong>Remito N.º '+String(r.number||0).padStart(4,'0')+'</strong><small>'+esc(r.client||'Cliente')+' · '+esc(r.date||'')+'</small></div>'+
 '<p class="eyr-sign-intro">Mostrale al cliente el trabajo entregado. Puede firmar como recibido, dejar observaciones o no firmar.</p>'+
 '<div class="eyr-sign-items">'+items+'</div>'+
 (s?'<div class="eyr-sign-verified"><strong>✓ Remito firmado</strong><div>'+esc(statements[s.condition]||'Recepción registrada')+'</div><div>Firmante: '+esc(s.signerName||'')+'</div><div>Fecha y hora: '+esc(formatSignedTime(s))+'</div>'+
 (s.observations?'<div>Observaciones: '+esc(s.observations)+'</div>':'')+
 '<p>El contenido firmado quedó asentado. Para modificar los trabajos corresponde emitir otro remito.</p></div>':
 '<div class="field"><label>Nombre de quien recibe y firma</label><input id="eyr-sign-name" maxlength="100" autocomplete="name" placeholder="Nombre y apellido del cliente"></div>'+
 '<div class="field"><label>Estado de recepción (a elección del cliente)</label><select id="eyr-sign-condition">'+stateOptions()+'</select></div>'+
 '<div class="field"><label>Observaciones del cliente (si las hay)</label><textarea id="eyr-sign-notes" rows="3" maxlength="700" placeholder="Ej.: Queda pendiente verificar el control remoto"></textarea></div>')+
 '<div class="eyr-sign-pad"><div class="eyr-sign-label">Firma del cliente con el dedo</div>'+
 '<canvas id="eyr-sign-canvas" aria-label="Área para firmar con el dedo o lápiz" role="img"></canvas>'+
 (!s?'<button type="button" class="btn btn-small" data-action="signature-clear">↶ Borrar firma</button>':'')+'</div>'+
 (s?'':'<label class="eyr-sign-agreement"><input type="checkbox" id="eyr-sign-consent"><span>'+esc(legal)+'</span></label>')+
 '<div class="eyr-sign-note">Firma electrónica manuscrita en pantalla. No es una firma digital certificada. La fecha y hora corresponden al dispositivo. La constancia no reemplaza una factura ni certifica técnicamente el funcionamiento del equipo.</div>'+
 '<div class="form-actions">'+(s?'<button type="button" class="btn btn-blue" data-action="signature-view">👁 Ver PDF</button><button type="button" class="btn btn-primary" data-action="signature-share">↗ Enviar copia</button>':'<button type="button" class="btn btn-primary" data-action="signature-confirm">✓ Confirmar y firmar remito</button>')+
 '<button type="button" class="btn" data-action="signature-close">Cerrar</button></div></div>';
 api.modal('✍️ Firma de recepción · EYR',body,true);
 attach(s?.strokes||[]);
}
function attach(existing){
 canvas=document.getElementById('eyr-sign-canvas');if(!canvas)return;
 locked=!!existing.length;
 const box=canvas.getBoundingClientRect();
 const w=Math.max(320,Math.round(box.width||350)),h=Math.max(170,Math.round(box.height||180));
 const ratio=Math.min(2,window.devicePixelRatio||1);
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
 ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);
 const draw=(p)=>({x:p[0]*w,y:p[1]*h});
 function paint(all){
  ctx.clearRect(0,0,w,h);ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#dbe7ee';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(20,h-30);ctx.lineTo(w-20,h-30);ctx.stroke();
  ctx.strokeStyle='#142a46';ctx.lineWidth=2.5;ctx.lineCap='round';ctx.lineJoin='round';
  for(const stroke of all){
   if(stroke.length<2)continue;
   ctx.beginPath();const f=draw(stroke[0]);ctx.moveTo(f.x,f.y);
   for(const p of stroke.slice(1)){const v=draw(p);ctx.lineTo(v.x,v.y);}ctx.stroke();
  }
 }
 paint(existing.length?existing:strokes);
 if(locked)return;
 const point=e=>{
  const r=canvas.getBoundingClientRect();
  return [Math.round(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*1000)/1000,
   Math.round(Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*1000)/1000];
 };
 canvas.addEventListener('pointerdown',e=>{
  if(locked)return;e.preventDefault();
  activeStroke=[point(e)];canvas.setPointerCapture?.(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  if(!activeStroke)return;e.preventDefault();
  const p=point(e),last=activeStroke[activeStroke.length-1];
  if(Math.abs(p[0]-last[0])+Math.abs(p[1]-last[1])>.003&&activeStroke.length<400)activeStroke.push(p);
  paint([...strokes,activeStroke]);
 });
 const finish=e=>{
  if(!activeStroke)return;e.preventDefault();
  if(activeStroke.length>=2&&strokes.length<12)strokes.push(activeStroke);
  activeStroke=null;paint(strokes);
 };
 canvas.addEventListener('pointerup',finish);
 canvas.addEventListener('pointercancel',finish);
}
function open(id){
 if(!api)return;
 const r=api.getDB().remitos.find(x=>x.id===id);
 if(!r){api.toast('Guardá primero el remito para solicitar la firma.');return;}
 current=id;strokes=[];activeStroke=null;render();
}
function clear(){strokes=[];activeStroke=null;if(current)render();}
function save(){
 const r=read();if(!r||signed(r))return;
 const name=(document.getElementById('eyr-sign-name')?.value||'').trim().slice(0,100);
 const condition=document.getElementById('eyr-sign-condition')?.value;
 const observations=(document.getElementById('eyr-sign-notes')?.value||'').trim().slice(0,700);
 const consent=document.getElementById('eyr-sign-consent')?.checked===true;
 if(name.length<4){api.toast('Completá el nombre y apellido de quien firma.');return;}
 if(!Object.hasOwn(statements,condition)){api.toast('Elegí el estado de recepción indicado por el cliente.');return;}
 if(condition==='observaciones'&&!observations){api.toast('Anotá las observaciones del cliente antes de firmar.');return;}
 if(!consent){api.toast('La persona debe leer y aceptar la constancia de recepción.');return;}
 const totalPts=strokes.reduce((a,x)=>a+x.length,0);
 if(totalPts<5){api.toast('Pedile al cliente que firme en el recuadro.');return;}
 const sealed={
  version:1,signerName:name,condition,observations,agreement:legal,
  signedAt:new Date().toISOString(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone||'local',
  strokes:JSON.parse(JSON.stringify(strokes)),snapshot:content(r)
 };
 if(!api.confirm('¿Confirmás que el cliente revisó el remito y firmó por voluntad propia? El documento quedará cerrado para su edición.'))return;
 r.signature=sealed;r.updatedAt=new Date().toISOString();
 api.saveDB();
 strokes=[];activeStroke=null;render();
 api.toast('Firma registrada. Ya podés compartir el PDF original y duplicado.');
}
function handle(action,el){
 if(action==='signature-open'){open(el?.dataset?.id);return true;}
 if(action==='signature-clear'){clear();return true;}
 if(action==='signature-confirm'){save();return true;}
 if(action==='signature-view'||action==='signature-share'){
  const r=read();if(r&&signed(r))api.printRemito?.(r,action==='signature-view'?'view':'share');
  return true;
 }
 if(action==='signature-close'){current=null;strokes=[];api.closeModal();return true;}
 return false;
}
function init(hooks){api=hooks;}
window.EYRRemitoSignature={init,open,handle,signed,canEdit,content,equal,statements,legal,formatSignedTime};
})();