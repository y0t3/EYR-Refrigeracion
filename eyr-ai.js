/* EYR v3.5 · Redacción con IA opcional. Solo texto técnico; PDF y datos quedan locales.
   La clave de Gemini NUNCA se guarda en el teléfono: la guarda el servidor propio.
   El código de acceso al intermediario vive únicamente en sessionStorage. */
(function(){
'use strict';
const URL_KEY='eyr.ai.endpoint.v1',TOKEN_KEY='eyr.ai.session.v1';
let hooks=null,requesting=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(store,key)=>{try{return store?.getItem(key)||'';}catch(e){return '';}};
const write=(store,key,value)=>{try{if(value)store?.setItem(key,value);else store?.removeItem(key);}catch(e){}};
const DEFAULT_ENDPOINT='https://eyr-ia.y0t3-me.workers.dev/api/draft';
const getEndpoint=()=>read(window.localStorage,URL_KEY)||DEFAULT_ENDPOINT;
const native=()=>window.EYRAndroid;
const getCode=()=>{
 const transient=read(window.sessionStorage,TOKEN_KEY);
 try{
  const saved=native()?.getAiAccess(getEndpoint())||'';
  if(saved)return saved;
  if(transient&&native()?.saveAiAccess(getEndpoint(),transient)){write(window.sessionStorage,TOKEN_KEY,'');return transient;}
 }catch(e){}
 return transient;
};
const configured=()=>!!getEndpoint()&&!!getCode();
const parseEndpoint=raw=>{
 try{
  const u=new URL(String(raw||'').trim());
  if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('bad URL');
  if(!/^[a-z0-9.-]+$/i.test(u.hostname))throw Error('bad hostname');
  const path=u.pathname.replace(/\/+$/,'');
  if(path&&path!=='/api/draft')throw Error('bad path');
  return u.origin+'/api/draft';
 }catch(e){throw Error('Ingresá la dirección HTTPS del servicio EYR IA (termina en /api/draft).');}
};
function setup(h){hooks=h;}
function connectModal(){
 if(!hooks)return;
 hooks.modal('✨ Conectar IA para documentos',
 '<div class="eyr-ai-config">'+
 '<p>Una vez configurado, los técnicos solo tocan <b>Generar presupuesto con IA</b> o <b>Preparar informe con IA</b>.</p>'+
 '<div class="field"><label for="eyr-ai-url">Dirección del servicio privado</label><input id="eyr-ai-url" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://eyr-ia.tucuenta.workers.dev/api/draft" value="'+esc(getEndpoint())+'"></div>'+
 '<div class="field"><label for="eyr-ai-code">Código de acceso al servicio</label><input id="eyr-ai-code" type="password" maxlength="150" autocomplete="off" placeholder="'+(getCode()?'Código guardado':'Código entregado al configurar el servicio')+'"></div>'+
 '<p class="eyr-ai-info">No ingreses una clave de Gemini ni de OpenAI acá. Esta pantalla usa solamente el código de acceso de tu intermediario privado. En Android se guarda cifrado en este teléfono; no se incluye en respaldos ni se sincroniza. Solo se configura una vez por equipo.</p>'+
 '<div class="eyr-ai-actions"><button type="button" class="btn btn-primary" data-action="ai-save">Guardar conexión</button>'+
 '<button type="button" class="btn btn-blue" data-action="ai-test">Probar conexión</button>'+
 '<button type="button" class="btn" data-action="ai-disconnect">Desconectar</button>'+
 '<button type="button" class="btn" data-action="close-modal">Cerrar</button></div></div>',true);
}
function credentialsFromModal(){
 const url=document.getElementById('eyr-ai-url')?.value||getEndpoint();
 const endpoint=parseEndpoint(url);
 const code=document.getElementById('eyr-ai-code')?.value?.trim()||(endpoint===getEndpoint()?getCode():'');
 if(!code||code.length<12)throw Error('Falta un código de acceso de al menos 12 caracteres.');
 return {endpoint,code};
}
function saveCredentials(){
 const {endpoint,code}=credentialsFromModal();
 write(window.localStorage,URL_KEY,endpoint);
 let persistent=false;
 try{persistent=!!native()?.saveAiAccess(endpoint,code);}catch(e){}
 if(!persistent){try{native()?.clearAiAccess();}catch(e){}}
 write(window.sessionStorage,TOKEN_KEY,persistent?'':code);
 hooks?.toast(persistent?'Conexión guardada en este teléfono.':'Conexión guardada para esta sesión.');
 return true;
}
async function request(mode,input){
 if(requesting)throw Error('Ya hay una solicitud de IA en curso.');
 if(!configured()){const e=new Error('Conectá la IA primero desde la pantalla de configuración.');e.code='NOT_CONFIGURED';throw e;}
 if(!navigator.onLine)throw Error('No hay internet. Podés usar el asistente local y generar el PDF normalmente.');
 requesting=true;
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),45000);
 try{
  const response=await fetch(getEndpoint(),{
   method:'POST',mode:'cors',cache:'no-store',redirect:'error',
   headers:{'Content-Type':'application/json','X-EYR-Access':getCode()},
   body:JSON.stringify({mode,input}),signal:ctl.signal
  });
  let out;
  try{out=await response.json();}catch(e){throw Error('El servicio devolvió una respuesta no válida.');}
  if(!response.ok||out?.ok!==true){
   const known={
    401:'Código de acceso incorrecto. Revisá la conexión.',
    403:'Acceso al servicio de IA no autorizado.',
    413:'El contenido es demasiado grande para enviarlo.',
    429:'Se alcanzó el límite de consultas. Probá más adelante.',
    502:'El proveedor de IA no respondió correctamente.',
    503:'El servicio de IA todavía no está preparado o no está disponible.'
   };
   throw Error(known[response.status]||String(out?.message||'La IA no pudo preparar el documento.'));
  }
  if(mode==='status')return out;
  if(mode==='plan'){if(!Array.isArray(out.data?.options)||typeof out.data.summary!=='string')throw Error('La planificación llegó incompleta.');return out.data;}
  if(mode==='quote'){
   const title=typeof out.data?.title==='string'?out.data.title.trim().slice(0,160):'';
   const scope=Array.isArray(out.data?.scope)?out.data.scope.filter(x=>typeof x==='string').slice(0,12).map(x=>x.trim().slice(0,350)).filter(Boolean):[];
   if(!title)throw Error('El resultado de la IA no contiene un título válido.');
   return {title,scope};
  }
  if(mode==='report'){
   const fields=['observations','diagnosis','reparability','conclusion','recommendations'];
   const sections={};
   for(const key of fields){
    const val=out.data?.[key];
    if(typeof val!=='string')throw Error('El informe de la IA llegó incompleto.');
    sections[key]=val.trim().slice(0,4000);
   }
   if(!sections.observations||!sections.conclusion)throw Error('El informe llegó sin observaciones o sin conclusión.');
   return sections;
  }
  throw Error('Tipo de consulta no admitido.');
 }catch(e){
  if(e?.name==='AbortError')throw Error('La IA tardó demasiado. Revisá la conexión o usá la redacción local.');
  if(e instanceof TypeError)throw Error('No se pudo conectar al servicio. Revisá la dirección HTTPS y la conexión a internet.');
  throw e;
 }finally{clearTimeout(timeout);requesting=false;}
}
function quoteInput(q){
 // Nunca enviar nombre, domicilio, CUIT, precios, datos de facturación ni archivos.
 const notes=String(q.quoteAssistant?.notes||q.quoteAssistant?.detail||q.title||'').slice(0,1200).trim();
 const scope=(q.tasks||[]).filter(x=>typeof x==='string').slice(0,12).map(x=>x.slice(0,280));
 const concepts=(q.items||[]).filter(x=>typeof x.description==='string').slice(0,12).map(x=>x.description.slice(0,150));
 return {notes,scope,concepts};
}
function reportInput(f,baseline){
 // La IA reformula SOLO conclusiones/fallas asentadas y confirmadas por técnico.
 // Jamás enviar cliente, teléfono, domicilio, DNI/CUIT, serie ni fotos.
 const allowed={};
 for(const key of ['observations','diagnosis','reparability','conclusion','recommendations'])
  allowed[key]=String(baseline[key]||'').slice(0,2400);
 return {baseline:allowed,technicalNotes:String(f.notes||'').slice(0,1000),
  equipment:{type:String(f.type||'').slice(0,45),brand:String(f.brand||'').slice(0,75),model:String(f.model||'').slice(0,90)}};
}
async function generateQuote(q){return await request('quote',quoteInput(q));}
async function generateReport(f,baseline){return await request('report',reportInput(f,baseline));}
async function testConnection(){
 try{saveCredentials();const out=await request('status',{});hooks?.toast(out?.ready?'IA conectada y lista para usar.':'Conexión encontrada, pero falta configurar la clave del proveedor.');}
 catch(e){hooks?.toast(e.message||'No se pudo probar la conexión.');}
}
function handle(action){
 if(action==='ai-open'){connectModal();return true;}
 if(action==='ai-save'){try{saveCredentials();hooks?.closeModal?.();}catch(e){hooks?.toast(e.message);}return true;}
 if(action==='ai-test'){testConnection();return true;}
 if(action==='ai-disconnect'){
  try{native()?.clearAiAccess();}catch(e){}
  write(window.sessionStorage,TOKEN_KEY,'');
  hooks?.toast('Desconectado. La IA no se utilizará hasta introducir el código de nuevo.');
  connectModal();return true;
 }
 return false;
}
window.EYRAI={setup,handle,configured,connectModal,generateQuote,generateReport,quoteInput,reportInput,parseEndpoint,request};
})();