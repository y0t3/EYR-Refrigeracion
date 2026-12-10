/* EYR v3.4.1 · Del lenguaje cotidiano al presupuesto formal, sin nube ni inventar tareas. */
(function(){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const clean=v=>String(v??'').replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,1000);
const words=v=>clean(v).replace(/[.!?]+$/,'').trim();
const ucfirst=v=>v?v.charAt(0).toLocaleUpperCase('es-AR')+v.slice(1):'';
const simplify=v=>v.toLocaleLowerCase('es-AR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function form(q){
 const existing=q.quoteAssistant||{};
 const detail=existing.notes??existing.detail??'';
 return '<div class="eyr-q-assistant"><div class="eyr-q-assistant-title"><strong>✨ Te ayudamos a escribirlo</strong>'+
 '<p>Contá el trabajo con tus palabras, como se lo explicarías a un compañero. No hace falta usar términos técnicos.</p></div>'+
 '<div class="field full"><label for="assist-notes">¿Qué trabajo hay que hacer?</label>'+
 '<textarea id="assist-notes" name="assistNotes" rows="4" maxlength="1000" placeholder="Ej.: Hay que cambiar los burletes de las 4 puertas de la heladera, sacar los viejos, poner nuevos y revisar que cierren bien.">'+esc(detail)+'</textarea>'+
 '<small>Podés escribir algo tan sencillo como “instalar un aire acondicionado”.</small></div>'+
 '<button type="button" class="btn btn-primary eyr-q-assist-generate" data-action="quote-assist-generate">✨ Mejorar la redacción</button>'+
 '<p class="eyr-q-assist-note">Vas a poder revisar y corregir el resultado. Los precios se cargan por separado y no se agregan tareas que no hayas indicado.</p></div>';
}
function capture(form,q){
 if(!form||!q||q.mode!=='formal')return;
 const old=q.quoteAssistant||{};
 const raw=form.elements?.namedItem('assistNotes')?.value;
 if(raw===undefined)return;
 q.quoteAssistant={...old,notes:String(raw||'').slice(0,1000)};
}
function clauses(text){
 // Separar tareas expresamente mencionadas, sin dividir "motor y plaqueta" por error.
 return clean(text).split(/(?:\n+|[;,]+|[.!?]+\s+|\s+y\s+(?=(?:sacar|retirar|poner|colocar|instalar|revisar|verificar|controlar|probar|limpiar|lavar|cambiar|reemplazar|arreglar|reparar|cargar|hacer)\b))/i)
 .map(v=>v.trim()).filter(Boolean).slice(0,9);
}
function stripFiller(text){
 let s=words(text);
 for(let i=0;i<3;i++){
 const next=s.replace(/^(?:hay que|tenemos que|tengo que|vamos a|se va a|se tiene que|se debe|necesitamos|hace falta|realizar\s+(?:el|la|una|un)?\s*|hacer(?:le)?\s+(?:una|un|el|la)?\s*)\s*/i,'');
 if(next===s||!next)break;s=next;
 }
 return s;
}
const RULES=[
 [/^(?:instalar|instalación)\b/i,'Instalación de '],
 [/^(?:cambiar|reemplazar|reemplazo|cambio)\b/i,'Reemplazo de '],
 [/^(?:arreglar|reparar|reparación)\b/i,'Reparación de '],
 [/^(?:limpiar|limpieza)\b/i,'Limpieza de '],
 [/^(?:lavar|lavado)\b/i,'Lavado de '],
 [/^(?:revisar|chequear|revisión|controlar|verificar|verificación)\b/i,'Revisión de '],
 [/^(?:poner|colocar|colocación)\b/i,'Colocación de '],
 [/^(?:sacar|retirar|retiro)\b/i,'Retiro de '],
 [/^(?:probar|pruebas?)\b/i,'Pruebas de '],
 [/^(?:cargar|recargar|carga)\s+(?:el\s+)?gas\b/i,'Carga de refrigerante '],
 [/^(?:desinstalar|desinstalación)\b/i,'Desinstalación de '],
 [/^(?:mover|trasladar|reubicar|reubicación)\b/i,'Reubicación de '],
 [/^(?:mantener|mantenimiento)\b/i,'Mantenimiento de ']
];
function technical(text){
 let s=stripFiller(text);
 // Sólo transformaciones lingüísticas; no se atribuye ninguna causa ni comprobación técnica.
 s=s.replace(/\bplaquetas?\b/gi,x=>x.toLowerCase().endsWith('s')?'placas electrónicas':'placa electrónica')
    .replace(/\baires? acondicionados?\b/gi,'aire acondicionado')
    .replace(/\bsplits?\b/gi,'equipos split');
 const first=RULES.find(([re])=>re.test(s));
 if(first){
  const [rule,prefix]=first;
  s=prefix+s.replace(rule,'').trim().replace(/^(?:de\s+)?(?:los\s+|las\s+|un\s+|una\s+|el\s+|la\s+)?/i,'');
  s=s.replace(/\bde\s+de\b/gi,'de').replace(/^Instalación de equipo split\b/i,'Instalación de equipo split');
 }else s=ucfirst(s);
 return words(s);
}
function subject(note){
 const s=simplify(note);
 if(/\bburletes?\b/.test(s))return 'burletes';
 if(/\bmotor(?:es)?\s+forzador/.test(s))return 'motor forzador';
 if(/\bplaqueta|placa electronica\b/.test(s))return 'placa electrónica';
 if(/\bcompresor/.test(s))return 'compresor';
 if(/\bcamara frigorifica\b/.test(s))return 'cámara frigorífica';
 if(/\bheladera/.test(s))return 'heladera';
 if(/\bsplit/.test(s))return 'aire acondicionado tipo split';
 if(/\baire acondicionado|\baire\b/.test(s))return 'aire acondicionado';
 if(/\bfreezer/.test(s))return 'freezer';
 return 'equipo';
}
function titleFrom(text){
 const first=clauses(text)[0]||'';
 const c=stripFiller(first);
 let candidate=technical(c);
 if(!candidate)return '';
 const s=simplify(c);
 const target=subject(text);
 const full=simplify(text);
 // Un síntoma informado no certifica la causa ni obliga a reemplazar componentes.
 if(/^(?:no enfria|no funciona|no arranca|pierde agua|hace ruido|no prende)\b/.test(s)&&
    /\b(?:revisar|verificar|chequear|diagnosticar|ver si)\b/.test(full))
   return 'Revisión técnica de '+(target==='equipo'?'equipo de refrigeración':target);
 let action='';
 if(/\b(?:ver si|si hace falta|si es necesario|evaluar|posible|posibilidad)\b/.test(s)&&/\b(?:cambiar|reemplazar|reparar)\b/.test(s))action='Revisión técnica';
 else if(/\b(?:cambiar|reemplazar|reemplazo|cambio)\b/.test(s))action='Reemplazo';
 else if(/\b(?:instalar|instalacion)\b/.test(s))action='Instalación';
 else if(/\b(?:reparar|arreglar)\b/.test(s))action='Reparación';
 else if(/\b(?:limpiar|limpieza|lavar|lavado)\b/.test(s))action='Limpieza';
 else if(/\b(?:revisar|chequear|controlar|verificar|diagnosticar)\b/.test(s))action='Revisión técnica';
 else if(/\b(?:sacar|retirar|retiro)\b/.test(s))action='Retiro';
 else if(/\b(?:colocar|poner)\b/.test(s))action='Colocación';
 else if(/\b(?:desinstalar)\b/.test(s))action='Desinstalación';
 else if(/\b(?:mover|reubicar|trasladar)\b/.test(s))action='Reubicación';
 else if(/\b(?:cargar|recargar)\s+(?:el\s+)?gas/.test(s))action='Carga de refrigerante';
 else if(/\b(?:mantenimiento|service)\b/.test(s))action='Mantenimiento';
 if(action){
  if(target==='equipo'&&candidate.length<85&&candidate.split(' ').length>=3&&
    !/^(?:No enfría|No funciona|No arranca|No prende)/i.test(candidate))
   return candidate;
  if(action==='Carga de refrigerante')return action+(target!=='equipo'?' en '+target:'');
  let suffix=action==='Reemplazo'&&target==='burletes'?'de burletes':
    action==='Revisión técnica'&&target==='equipo'?'del equipo':
    ['Instalación','Limpieza','Reparación','Mantenimiento','Reubicación','Retiro','Colocación','Desinstalación'].includes(action)&&target==='equipo'?'de equipo':
    (action==='Revisión técnica'?'de ':'de ')+target;
  if(target==='burletes'&&/\bheladera/.test(simplify(text)))suffix+=' de heladera';
  if(target==='motor forzador'&&/\bplaqueta|placa electronica/.test(simplify(text)))suffix+=' y placa electrónica';
  return action+' '+suffix;
 }
 return candidate.length<=100?candidate:ucfirst(candidate.slice(0,98).replace(/\s+\S*$/,''));
}
function rewritePart(raw,context){
 let s=stripFiller(raw);
 if(!s)return '';
 const simple=simplify(s);
 const part=subject(context);
 if(/^sacar\s+los\s+viejos\b/i.test(s)&&part==='burletes')return 'Retiro de los burletes existentes.';
 if(/^(?:poner|colocar)\s+(?:los\s+)?nuevos\b/i.test(s)&&part==='burletes')return 'Colocación de los nuevos burletes.';
 if(/^revisar\s+que\s+cierran|^revisar\s+que\s+cierren|^verificar\s+que\s+cierren/i.test(s))
  return /\bpuert/.test(simplify(context))?'Verificación del cierre de las puertas.':'Verificación del cierre.';
 if(/^revisar\s+(?:el\s+)?cierre\b/i.test(s))
  return /\bpuert/.test(simplify(context))?'Revisión del cierre de las puertas.':'Revisión del cierre.';
 if(/^revisarlo\s+y\s+ver\s+si\s+hay\s+que\s+cambiar\s+el\s+compresor/i.test(s))
  return 'Revisión del equipo y evaluación de la necesidad de reemplazar el compresor.';
 if(/^revisarlo\b/i.test(s))s=s.replace(/^revisarlo\b/i,'Revisar el equipo');
 if(/^carga\s+de\s+gas\s+si\s+hace\s+falta/i.test(s))return 'Carga de refrigerante, en caso de ser necesaria.';
 if(/^hacer\s+(?:una\s+)?prueba/i.test(s))s=s.replace(/^hacer\s+(?:una\s+)?prueba/i,'Probar');
 if(/^(?:no enfría|no funciona|no arranca|pierde agua|hace ruido|no prende)\b/i.test(s))
  return 'Evaluación del síntoma informado: '+words(s).toLocaleLowerCase('es-AR')+'.';
 const r=technical(s);
 return r?ucfirst(r)+'.':'';
}
function isDuplicate(title,task){
 const a=simplify(title),b=simplify(task);
 if(a===b)return true;
 const normalized=s=>s.replace(/\b(un|una|el|la|los|las|de|del|en|por|para|equipo|equipos)\b/g,'').replace(/\s+/g,' ').trim();
 return normalized(a)===normalized(b);
}
function suggest(q){
 const input=q?.quoteAssistant||{};
 const note=clean(input.notes??input.detail??'');
 if(note.length<6)return {ok:false,error:'Contá brevemente qué trabajo hay que hacer. Por ejemplo: “Instalar un aire acondicionado”.'};
 const title=titleFrom(note);
 if(!title)return {ok:false,error:'Describí qué hay que hacer para preparar el presupuesto.'};
 const portions=clauses(note);
 const tasks=[];
 // Una frase elemental no necesita repetir lo mismo debajo del título.
 const extra=/\b(?:\d+|puertas?|metros?|cañer[ií]a|materiales|filtros?|cableado|conectar|desmontar|desag[uü]e|tendido|hasta)\b/i.test(note);
 for(const [i,portion] of portions.entries()){
  const step=rewritePart(portion,note);
  if(!step||isDuplicate(title,step))continue;
  if(i===0&&!extra&&portions.length===1)continue;
  if(!tasks.some(t=>simplify(t)===simplify(step)))tasks.push(step);
 }
 const existing=(q.items||[]).some(row=>words(row.description)||Number(row.unit)>0);
 return {ok:true,title,tasks,items:existing?null:[{description:'Mano de obra del servicio presupuestado',category:'manoobra',qty:1,unit:0}],existingValues:existing};
}
window.EYRQuoteAssist={form,capture,suggest,clauses,titleFrom,rewritePart};
})();
