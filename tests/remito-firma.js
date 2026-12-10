// EYR v3.2 · Firma opcional, pantalla, integridad de datos y PDF original/duplicado.
const fs=require('node:fs'),assert=require('node:assert/strict');
const handlers={};let screen='',saved=0,toastMsg='';
const ctx={
 setTransform(){},clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
 measureText:v=>({width:String(v).length*4.3}),
};
const canvas={
 getBoundingClientRect:()=>({left:0,top:0,width:420,height:180}),
 getContext:()=>ctx,
 addEventListener:(event,fn)=>{handlers[event]=fn},
 setPointerCapture(){},clientWidth:420
};
const form={
 'eyr-sign-canvas':canvas,
 'eyr-sign-name':{value:'Juan Pérez'},
 'eyr-sign-condition':{value:'observaciones'},
 'eyr-sign-notes':{value:'Queda pendiente comprobar el control remoto.'},
 'eyr-sign-consent':{checked:true}
};
const document={getElementById:id=>form[id]||null,createElement:name=>name==='canvas'?{getContext:()=>ctx}:null};
const window={devicePixelRatio:1,EYR_LOGO_JPEG_BASE64:'/9j/2Q=='};
new Function('window','document',fs.readFileSync('remito-firma.js','utf8'))(window,document);
const origin={
 id:'r1',number:5,date:'2026-12-10',client:'Juan Pérez',clientId:'c1',address:'Lanús Este',
 items:[{qty:1,description:'Instalación y prueba de aire acondicionado',unit:250000}]
};
const db={remitos:[origin]};
const signature=window.EYRRemitoSignature;
const prints=[];
const hooks={
 getDB:()=>db,saveDB:()=>{saved++},printRemito:(r,action)=>prints.push(action),
 modal:(heading,content)=>{screen=content},closeModal:()=>{screen=''},
 toast:msg=>{toastMsg=msg},confirm:()=>true
};
signature.init(hooks);
signature.open('r1');
assert(screen.includes('Firma de recepción')===false || screen.includes('Remito N.º'),'Debe mostrar el remito');
assert(screen.includes('Instalación y prueba de aire acondicionado'),'El cliente debe ver el trabajo detallado');
assert(screen.includes('Recibido con observaciones'),'Se debe poder elegir recibir con observaciones');
assert(screen.includes('Firma del cliente'));
assert(!signature.signed(origin));
signature.handle('signature-confirm');
assert(!signature.signed(origin),'No se firma sin trazo manuscrito');
assert(toastMsg.includes('firme'));
const touch=(name,x,y)=>handlers[name]?.({pointerId:1,clientX:x,clientY:y,preventDefault(){}});
touch('pointerdown',15,45);
for(const [x,y] of [[30,50],[45,63],[70,45],[85,75],[115,48],[145,66],[177,55]])touch('pointermove',x,y);
touch('pointerup',177,55);
signature.handle('signature-confirm');
assert(signature.signed(origin));
assert.equal(saved,1);
assert.equal(origin.signature.signerName,'Juan Pérez');
assert.equal(origin.signature.condition,'observaciones');
assert.equal(origin.signature.observations,'Queda pendiente comprobar el control remoto.');
assert.equal(origin.signature.strokes.length,1);
assert.equal(origin.signature.snapshot.items[0].unit,250000);
assert(!signature.canEdit(origin));
assert(screen.includes('Remito firmado'));
const localStamp={signedAt:'2026-12-10T22:05:00.000Z',timeZone:'America/Argentina/Buenos_Aires'};
assert.match(signature.formatSignedTime(localStamp),/19:05$/,'Formato de 24 horas: 19:05');
assert(!/07:05|\bPM\b|\bAM\b/i.test(signature.formatSignedTime(localStamp)));
assert.match(signature.formatSignedTime({signedAt:'2026-12-10T10:05:00.000Z',timeZone:'America/Argentina/Buenos_Aires'}),/07:05$/,'Conservar horas de la mañana sin AM/PM');
assert.match(signature.formatSignedTime({signedAt:'2026-12-10T22:05:00.000Z',timeZone:'Zona/Invalida'}),/\d{2}:\d{2}$/,'Zona antigua o inválida no rompe el informe');
origin.signature.signedAt=localStamp.signedAt;
origin.signature.timeZone=localStamp.timeZone;
signature.open('r1');
assert(screen.includes('19:05'),'La pantalla de firma debe decir 19:05');
assert(screen.includes('data-action="signature-view"'));
assert(screen.includes('data-action="signature-share"'));
signature.handle('signature-view');signature.handle('signature-share');
assert.deepEqual(prints,['view','share']);
const signatureBlob=JSON.stringify(origin.signature);
assert(signatureBlob.length<8000,'Los trazos deben ser compactos para sincronización');
const before=JSON.parse(JSON.stringify(origin.signature.snapshot));
origin.items[0].unit=999000;
origin.client='CLIENTE CAMBIADO';
assert.deepEqual(origin.signature.snapshot,before,'Cambios externos no deben alterar los datos históricos firmados');
// PDF original y duplicado muestran el documento acordado, no el dato posterior.
new Function('window','document','atob','Blob',fs.readFileSync('remitos-pdf.js','utf8'))(window,document,atob,Blob);
(async()=>{
 const pdf=window.EYRcreateRemitoPDF(origin,{business:'EYR Refrigeración',cuit:'20-31933677-0',phone:'123',address:'Lanús'});
 const data=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
 assert(data.startsWith('%PDF-1.4'));
 assert.equal((data.match(/firma electr[oó]nica/gi)||[]).length,2,'Firma en ambas copias');
 assert.equal((data.match(/Juan P[eé]rez/g)||[]).length>=2,true,'Nombre del firmante en ambas');
 assert.equal((data.match(/Recibido con observaciones/g)||[]).length,2);
 assert.equal((data.match(/Firma capturada en EYR/g)||[]).length,2);
assert.equal((data.match(/19:05/g)||[]).length,2,'PDF Original y Duplicado deben mostrar hora 24 h');
assert(!data.includes('07:05'),'No mostrar hora de tarde como mañana en el PDF');
 assert(data.includes('250.000'),'El PDF firmado mantiene el valor original');
 assert(!data.includes('999.000'),'No se puede regenerar un PDF firmado con importe cambiado');
 assert(!data.includes('CLIENTE CAMBIADO'),'No se puede regenerar con un destinatario cambiado');
 assert((data.match(/\sm\n/g)||[]).length>=2,'Los trazos vectoriales están dibujados en las dos copias');
 const unsigned=window.EYRcreateRemitoPDF({...origin,signature:null}, {business:'EYR Refrigeración'});
 const raw=Buffer.from(await unsigned.arrayBuffer()).toString('latin1');
 assert(!raw.includes('Firma capturada en EYR'),'Los remitos sin firma siguen iguales');
 console.log('OK: remito opcional, consentimiento, trazo, bloqueo, PDF firmado doble y copia original');
})().catch(e=>{console.error(e);process.exitCode=1});
