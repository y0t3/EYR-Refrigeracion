/* EYR · Informe formal según diseño de informes técnicos del 16/11/2026.
   Reproduce franja azul, tabla de equipo, recuadro de conclusión, firmas y anexo. */
(function(){
'use strict';
const W=1060,H=1498,L=117,R=955,INK='#172936',NAVY='#18394f',CYAN='#117e9e',
  MUTED='#526575',LIGHT='#e7f0f4',BORDER='#c6d5df',MAX=1370;
const clean=x=>String(x??'').replace(/\r/g,'');
function canvasPage(){const c=document.createElement('canvas');c.width=W;c.height=H;
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);return {c,g};}
const font=(g,size=18,bold=false)=>{g.font=(bold?'bold ':'')+size+'px Arial,sans-serif';g.textBaseline='alphabetic';};
function text(g,s,x,y,size=18,bold=false,color=INK){font(g,size,bold);g.fillStyle=color;g.fillText(String(s??''),x,y);}
function hline(g,y,from=L,to=R){g.strokeStyle=BORDER;g.lineWidth=1;g.beginPath();g.moveTo(from,y);g.lineTo(to,y);g.stroke();}
function date(v){const m=String(v||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(v||'');}
function wrapLines(g,value,maxWidth,size=18,bold=false){
 font(g,size,bold);
 const out=[];
 for(const block of clean(value).split('\n')){
  if(!block.trim()){out.push('');continue;}
  let current='';
  for(const word of block.trim().split(/\s+/)){
   if(g.measureText(word).width>maxWidth){
    if(current){out.push(current);current='';}
    let segment='';
    for(const ch of word){
     if(segment&&g.measureText(segment+ch).width>maxWidth){out.push(segment);segment='';}
     segment+=ch;
    }
    current=segment;continue;
   }
   const candidate=current?current+' '+word:word;
   if(current&&g.measureText(candidate).width>maxWidth){out.push(current);current=word;}
   else current=candidate;
  }
  if(current)out.push(current);
 }
 return out;
}
function header(g,title,subtitle,dateLabel){
 g.fillStyle=CYAN;g.fillRect(0,0,222,35);g.fillStyle=NAVY;g.fillRect(222,0,W-222,35);
 text(g,title,L,173,32,true,NAVY);
 const dateX=736;
 const maxSubtitle=dateLabel?dateX-L-28:R-L;
 const subtitleLines=wrapLines(g,subtitle,maxSubtitle,16);
 subtitleLines.slice(0,2).forEach((line,i)=>text(g,line,L-10,210+i*20,16,false,MUTED));
 if(dateLabel){
  text(g,'Fecha:',dateX,210,15,true,INK);
  text(g,dateLabel,dateX+62,210,15,false,INK);
 }
}
function make(){const p=canvasPage();pages.push(p);return p;}
let pages=[],pg=null,g=null,y=0,visitDate='',firstSubtitle='';
function nextPage(continuation=false){
 pg=make();g=pg.g;
 header(g,'INFORME TÉCNICO'+(continuation?' · Continuación':''),continuation?'Evaluación técnica de equipo de refrigeración':firstSubtitle,date(visitDate));
 y=248;
}
function ensure(height=40){if(y+height>MAX)nextPage(true);}
// y es siempre el borde superior libre; ninguna línea se dibuja sobre la anterior.
function paragraph(value,{size=16.8,line=24,bold=false,color=INK,left=L,width=R-L,space=7}={}){
 const lines=wrapLines(g,value,width,size,bold);
 for(const ln of lines){
  if(!ln){ensure(9);y+=9;continue;}
  ensure(line);text(g,ln,left,y+size,size,bold,color);y+=line;
 }
 y+=space;
}
function section(title){
 const lines=wrapLines(g,title,R-L,19.2,true);
 ensure(12+lines.length*24+27);y+=12;
 for(const ln of lines){text(g,ln,L,y+19.2,19.2,true,NAVY);y+=24;}
 y+=5;
}
function block(name,value){
 section(name);paragraph(value,{size:16.8,line:24,space:3});
}
function equipmentRow(label,value){
 if(!clean(value).trim())return;
 const strong=label==='Marca y modelo'||label==='Número de serie';
 const lines=wrapLines(g,value,R-L-188,15.4,strong);
 // Filas cortas, alineadas como en el informe Surrey de referencia.
 const height=Math.max(39,lines.length*22+15);
 ensure(height);
 g.fillStyle=LIGHT;g.fillRect(L,y,161,height);
 text(g,label,L+14,y+25,15,false,INK);
 let yy=y+25;
 for(const line of lines){text(g,line,L+178,yy,15.4,strong,INK);yy+=22;}
 hline(g,y+height);y+=height;
}
function conclusion(value){
 if(!String(value||'').trim())return;
 const size=17.8,line=25,lines=wrapLines(g,value,R-L-35,size,true);
 let index=0;
 while(index<lines.length){
  const title=index?'Conclusión técnica · Continuación':'Conclusión técnica';
  // No separar el título del recuadro, aunque el texto ocupe varias páginas.
  ensure(45+Math.min(lines.length-index,3)*line+26);
  section(title);
  const count=Math.min(lines.length-index,Math.max(1,Math.floor((MAX-y-27)/line)));
  const height=count*line+27;
  g.fillStyle=LIGHT;g.fillRect(L-10,y,R-L+10,height);
  g.fillStyle=CYAN;g.fillRect(L-11,y,5,height);
  for(let i=0;i<count;i++)text(g,lines[index+i],L+10,y+22+i*line,size,true,NAVY);
  y+=height+5;index+=count;
  if(index<lines.length)nextPage(true);
 }
}
function recommendation(textValue){
 if(!String(textValue||'').trim())return;
 section('Recomendaciones');
 const list=clean(textValue).split(/\n+/).map(x=>x.trim().replace(/^\d+[.)]\s+/,'')).filter(Boolean);
 let n=0;
 for(const item of list){
  const itemLines=wrapLines(g,item,R-L-25,16.5);
  ensure(24);text(g,String(++n)+'.',L,y+16.5,16.5,true,NAVY);
  for(const ln of itemLines){ensure(24);text(g,ln,L+23,y+16.5,16.5,false,INK);y+=24;}
  y+=5;
 }
}
function signatures(){
 ensure(91);
 y+=47;
 g.strokeStyle=MUTED;g.lineWidth=1;
 g.beginPath();g.moveTo(L-10,y);g.lineTo(357,y);g.moveTo(530,y);g.lineTo(782,y);g.stroke();
 text(g,'Firma y aclaración del técnico responsable',L-10,y+22,13.5,false,MUTED);
 text(g,'Sello / datos profesionales, si corresponde',530,y+22,13.5,false,MUTED);
 y+=35;
}
function footer(g,pageNum,total,company,dateLabel){
 hline(g,1415,L,R);
 text(g,(company.business||'EYR Refrigeración')+' | Informe técnico | '+dateLabel,L,1441,13.5,false,MUTED);
 font(g,13.5);g.fillStyle=MUTED;const label='Página '+pageNum+' de '+total;
 g.fillText(label,R-g.measureText(label).width,1441);
}
function imgLoad(url){return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Fotografía inválida'));image.src=url;});}
function drawImageFit(g,img,x,top,w,h){
 const scale=Math.min(w/img.width,h/img.height),iw=img.width*scale,ih=img.height*scale;
 const rect={x:x+(w-iw)/2,y:top+(h-ih)/2,w:iw,h:ih};
 g.drawImage(img,rect.x,rect.y,rect.w,rect.h);return rect;
}
function arrows(g,r,list){
 for(const a of list||[]){
  if(!a||!Number.isFinite(a.x1+a.y1+a.x2+a.y2))continue;
  const x=r.x+a.x1*r.w,y=r.y+a.y1*r.h,xx=r.x+a.x2*r.w,yy=r.y+a.y2*r.h;
  const angle=Math.atan2(yy-y,xx-x),head=14;
  g.save();g.strokeStyle='#f55a17';g.fillStyle='#f55a17';g.lineWidth=5;g.lineCap='round';
  g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
  g.beginPath();g.moveTo(xx,yy);g.lineTo(xx-head*Math.cos(angle-.55),yy-head*Math.sin(angle-.55));
  g.lineTo(xx-head*Math.cos(angle+.55),yy-head*Math.sin(angle+.55));g.closePath();g.fill();g.restore();
 }
}
async function photoAnnex(photos){
 const valid=(photos||[]).filter(x=>x?.dataUrl?.startsWith('data:image/jpeg;base64,')).slice(0,8);
 let index=0;
 for(let i=0;i<valid.length;i+=2){
  const pp=make(),ctx=pp.g;
  header(ctx,'ANEXO FOTOGRÁFICO','Registro fotográfico asociado a la evaluación técnica',null);
  let yy=244;
  for(const p of valid.slice(i,i+2)){
   const h=454;
   try{
    const img=await imgLoad(p.dataUrl);
    const rect=drawImageFit(ctx,img,L+60,yy,R-L-120,h);
    arrows(ctx,rect,p.arrows);
   }catch(e){text(ctx,'Imagen no disponible',L+55,yy+200,19,false,MUTED);}
   const caption='Fotografía '+(++index)+'. '+String(p.caption||'Registro del equipo').slice(0,125);
   const lines=wrapLines(ctx,caption,R-L,15.5,false);
   let start=yy+482;
   for(const line of lines.slice(0,2)){text(ctx,line,L,start,15.5,false,MUTED);start+=22;}
   yy+=550;
  }
  paragraphOnPage(ctx,'Las imágenes documentan los elementos registrados en esta intervención; la evaluación y las conclusiones técnicas constan en el informe.',L,1375,R-L,12.5);
 }
}
function paragraphOnPage(ctx,s,x,yPos,width,size){
 const lines=wrapLines(ctx,s,width,size);for(let i=0;i<lines.length;i++)text(ctx,lines[i],x,yPos+i*(size+3),size,false,MUTED);
}
async function report(form,visit,company,photos){
 if(!window.EYRWorkshopPDF?.createPDF)throw Error('Motor PDF EYR no disponible');
 pages=[];pg=null;g=null;y=0;visitDate=visit.date||new Date().toISOString().slice(0,10);
 firstSubtitle=['aire','split'].includes(form.type)?'Evaluación técnica de equipo de aire acondicionado':'Evaluación técnica del equipo de refrigeración';
 nextPage();
 section('Datos del técnico responsable');
 paragraph((company.business||'EYR Refrigeración')+' | CUIT '+(company.cuit||'No informado')+' | '+(company.tax||''),{size:16.8,line:25,space:1});
 paragraph((company.address||'')+' | Tel.: '+(company.phone||''),{size:15,line:23,space:4});
 section('Datos del cliente');
 paragraph((form.clientName||visit.client||'Sin identificar')+(form.clientDoc?' | DNI / CUIT '+form.clientDoc:''),{size:16.8,line:25,bold:true,space:1});
 if(form.clientAddress)paragraph(form.clientAddress,{size:15,line:23,space:4});
 section('Equipo evaluado');
 const types={aire:'Aire acondicionado',split:'Aire acondicionado tipo split',heladera:'Heladera / refrigerador',comercial:'Equipo de refrigeración comercial',otro:'Otro equipo'};
 equipmentRow('Tipo de equipo',types[form.type]||types.aire);
 equipmentRow('Marca y modelo',[form.brand,form.model].filter(Boolean).join(' - '));
 equipmentRow('Número de serie',form.serial||'No informado');
 if(form.plate)equipmentRow('Datos de placa',form.plate);
 y+=8;
 const sections=form.sections||{};
 block('Observaciones de la inspección',sections.observations||'Sin observaciones asentadas.');
 block('Diagnóstico técnico',sections.diagnosis||'Sin diagnóstico consignado.');
 if(sections.reparability?.trim())block('Disponibilidad de repuestos y posibilidad de reparación',sections.reparability);
 conclusion(sections.conclusion||'La evaluación no permite determinar la condición del equipo.');
 recommendation(sections.recommendations);
 const closing=form.purpose==='seguro'
  ?'Se extiende el presente informe para su presentación y evaluación ante la compañía aseguradora correspondiente.'
  :'Se emite el presente informe para dejar constancia de la evaluación técnica realizada.';
 y+=5;paragraph(closing,{size:15,line:22,space:3});
 signatures();
 await photoAnnex(form.includePhotos?photos:[]);
 for(let i=0;i<pages.length;i++)footer(pages[i].g,i+1,pages.length,company,date(visitDate));
 return window.EYRWorkshopPDF.createPDF(pages.map(x=>x.c));
}
window.EYRFormalPDF={report};
})();
