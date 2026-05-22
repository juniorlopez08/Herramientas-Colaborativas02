
/* ========== CONFIGURACIÃ“N ========== */
const LS_KEY='mision_colaborativa_v2';
const PIN='maestro2024';
const PTS_OK=10, PTS_FAIL=-3;
const MAX_FALLOS=7; /* Si fallas 7 veces, pierdes y ves tu calificaciÃ³n */

const CATS=[
  {id:'textos',name:'EdiciÃ³n de textos',icon:'ðŸ“',cls:'plat-textos',max:3},
  {id:'hojas',name:'Hojas de cÃ¡lculo',icon:'ðŸ“Š',cls:'plat-hojas',max:3},
  {id:'presentaciones',name:'Presentaciones',icon:'ðŸŽ¨',cls:'plat-pres',max:4},
  {id:'contenidos',name:'Contenidos Digitales',icon:'ðŸ“°',cls:'plat-cont',max:2},
  {id:'portafolios',name:'Portafolios Digitales',icon:'ðŸ’¼',cls:'plat-port',max:3}
];

const TOOLS=[
  {id:'gdocs',name:'Google Docs',cat:'textos',ico:'ðŸ“„'},
  {id:'word',name:'Microsoft Word Online',cat:'textos',ico:'ðŸ“'},
  {id:'notion',name:'Notion',cat:'textos',ico:'ðŸ“‹'},
  {id:'gsheets',name:'Google Sheets',cat:'hojas',ico:'ðŸ“Š'},
  {id:'excel',name:'Microsoft Excel en lÃ­nea',cat:'hojas',ico:'ðŸ“ˆ'},
  {id:'zoho',name:'Zoho Sheets',cat:'hojas',ico:'ðŸ“‰'},
  {id:'canva',name:'Canva',cat:'presentaciones',ico:'ðŸŽ¨'},
  {id:'gslides',name:'Google Slides',cat:'presentaciones',ico:'ðŸ–¼ï¸'},
  {id:'ppt',name:'PowerPoint en lÃ­nea',cat:'presentaciones',ico:'ðŸ“½ï¸'},
  {id:'prezi',name:'Prezi',cat:'presentaciones',ico:'ðŸŒ€'},
  {id:'blogger',name:'Blogger',cat:'contenidos',ico:'âœï¸'},
  {id:'ghost',name:'Ghost',cat:'contenidos',ico:'ðŸ‘»'},
  {id:'framer',name:'Framer',cat:'portafolios',ico:'ðŸ–¥ï¸'},
  {id:'gsites',name:'Google Sites',cat:'portafolios',ico:'ðŸŒ'},
  {id:'behance',name:'Behance',cat:'portafolios',ico:'ðŸŽ¯'}
];
const TOTAL=TOOLS.length;

/* ========== ESTADO ========== */
const S={
  student:{nombre:'',curso:'',lista:''},
  pts:0, correct:0, secs:0, timer:null,
  done:new Set(),
  fallos:0, gameOver:false, finished:false
};
let dragEl=null;
const TP={field:'puntuacion',asc:false};

/* ========== UTILIDADES ========== */
const $=id=>document.getElementById(id);
const show=id=>{document.querySelectorAll('.screen').forEach(s=>s.classList.remove('on'));$(id).classList.add('on')};
const showHome=()=>show('welcome');

function nivelTag(nivel){
  const m={'Excelente':'exc','Muy Bien':'mb','Bien':'bn','Debe mejorar':'dm'};
  return `<span class="nivel-tag ${m[nivel]||'bn'}">${esc(nivel)}</span>`;
}
const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
const fmtLong=s=>{const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;
  return [h,m,sec].map(n=>String(n).padStart(2,'0')).join(':')};
const RING_C=2*Math.PI*22;
const LILY_LETTERS=['A','B','C','D','E'];
const ini=n=>n.trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase()||'?';
const esc=t=>{const d=document.createElement('div');d.textContent=t;return d.innerHTML};

/** CalificaciÃ³n sobre 100: cada acierto suma 100/TOTAL puntos (15 aciertos = 100) */
function calificacion100(){
  return Math.min(100,Math.max(0,Math.round((S.correct/TOTAL)*100)));
}

function getLevel(p){
  if(p>=90)return{text:'Excelente',cls:'lv-exc'};
  if(p>=80)return{text:'Muy Bien',cls:'lv-mb'};
  if(p>=70)return{text:'Bien',cls:'lv-bn'};
  return{text:'Debe mejorar',cls:'lv-dm'};
}

function vidasRestantes(){return Math.max(0,MAX_FALLOS-S.fallos)}

/** Mensaje final: siempre felicita y dice la calificaciÃ³n X de 100 */
function mensajeFelicitacion(nombre,lv,calif,todoCorrecto,perdioPorFallos){
  const n=nombre.trim().split(/\s+/)[0]||nombre;
  const base=`Tu calificaciÃ³n es ${calif} de 100. Nivel: ${lv.text}.`;
  const porNivel={
    'Excelente':'Â¡Excelente desempeÃ±o con las herramientas colaborativas!',
    'Muy Bien':'Â¡Muy buen trabajo, sigue asÃ­!',
    'Bien':'Â¡Buen esfuerzo, vas mejorando!',
    'Debe mejorar':'Â¡Gracias por participar, cada intento cuenta!'
  };
  const extra=porNivel[lv.text]||'';
  if(todoCorrecto){
    return `Â¡IncreÃ­ble, ${n}! Clasificaste las ${TOTAL} herramientas. ${base} ${extra}`;
  }
  if(perdioPorFallos){
    return `Â¡Felicitaciones, ${n}! Completaste la misiÃ³n con 7 fallos. ${base} ${extra}`;
  }
  return `Â¡Felicidades, ${n}! ${base} ${extra}`;
}

function toast(msg,ok=true){
  const t=$('toast');
  t.textContent=msg;
  t.className='toast on '+(ok?'ok':'no');
  setTimeout(()=>t.classList.remove('on'),1800);
}

function shake(){
  document.body.classList.add('shake');
  setTimeout(()=>document.body.classList.remove('shake'),400);
}

function updateHUD(){
  const p=Math.round((S.correct/TOTAL)*100);
  $('bar-fill').style.width=p+'%';
  $('mission-prog').textContent=S.correct+' / '+TOTAL;
  $('hud-pts').textContent=calificacion100();
  const v=vidasRestantes();
  const att=$('hud-att');
  att.textContent=v;
  $('ring-att').textContent=v;
  att.classList.toggle('low',v<=2);
  $('ring-fg').style.strokeDashoffset=RING_C*(1-v/MAX_FALLOS);
}

/** Suma un fallo; a la 7.Âª pÃ©rdida termina con calificaciÃ³n y mensaje de felicitaciÃ³n */
function registrarFallo(){
  if(S.gameOver)return;
  S.fallos++;
  updateHUD();
  if(S.fallos>=MAX_FALLOS){
    toast('Â¡7 fallos! Te mostramos tu calificaciÃ³nâ€¦',false);
    setTimeout(()=>finishGame(false,true),700);
  }
}

function lockGame(){
  S.gameOver=true;
  $('game').classList.add('game-over');
  document.querySelectorAll('.chip:not(.ok)').forEach(c=>{
    c.draggable=false;
    c.classList.add('locked');
  });
}

/* ========== PARTÃCULAS FONDO ========== */
function initParticles(){
  const c=$('particles'),x=c.getContext('2d');
  let pts=[];
  const resize=()=>{c.width=innerWidth;c.height=innerHeight;pts=Array.from({length:Math.min(90,innerWidth/12)},()=>({
    x:Math.random()*c.width,y:Math.random()*c.height,
    r:Math.random()*2+.5,dx:(Math.random()-.5)*.6,dy:(Math.random()-.5)*.6,a:Math.random()*.4+.2
  }))};
  const draw=()=>{
    x.clearRect(0,0,c.width,c.height);
    pts.forEach(p=>{
      x.beginPath();x.arc(p.x,p.y,p.r,0,7);
      x.fillStyle=`rgba(255,255,255,${p.a+.15})`;x.fill();
      p.x+=p.dx;p.y+=p.dy;
      if(p.x<0||p.x>c.width)p.dx*=-1;
      if(p.y<0||p.y>c.height)p.dy*=-1;
    });
    requestAnimationFrame(draw);
  };
  resize();draw();
  addEventListener('resize',resize);
}

/* ========== CONFETI + PARTÃCULAS VICTORIA ========== */
function burstConfetti(){
  const c=$('confetti'),x=c.getContext('2d');
  c.width=innerWidth;c.height=innerHeight;
  const cols=['#60a5fa','#a78bfa','#4ade80','#fbbf24','#f472b6','#fff'];
  const p=Array.from({length:180},()=>({
    x:Math.random()*c.width,y:-20,
    w:Math.random()*10+4,h:Math.random()*6+3,
    c:cols[Math.floor(Math.random()*cols.length)],
    vy:Math.random()*4+2,vx:(Math.random()-.5)*2,rot:Math.random()*360,vr:(Math.random()-.5)*12
  }));
  let f=0;
  (function loop(){
    x.clearRect(0,0,c.width,c.height);
    p.forEach(o=>{
      x.save();x.translate(o.x,o.y);x.rotate(o.rot*Math.PI/180);
      x.fillStyle=o.c;x.fillRect(-o.w/2,-o.h/2,o.w,o.h);x.restore();
      o.y+=o.vy;o.x+=o.vx;o.rot+=o.vr;
    });
    if(++f<220)requestAnimationFrame(loop);
    else x.clearRect(0,0,c.width,c.height);
  })();
}

function sparkles(x,y,color){
  const c=$('confetti'),ctx=c.getContext('2d');
  for(let i=0;i<12;i++){
    const a=(i/12)*Math.PI*2,d=30+Math.random()*20;
    const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
    ctx.beginPath();ctx.arc(px,py,4,0,7);
    ctx.fillStyle=color;ctx.globalAlpha=.8;ctx.fill();
    ctx.globalAlpha=1;
  }
  setTimeout(()=>ctx.clearRect(0,0,c.width,c.height),400);
}

/* ========== CONSTRUIR ISLAS ========== */
function buildIslands(){
  const grid=$('islands');
  grid.innerHTML=CATS.map((cat,i)=>`
    <div class="platform" data-cat="${cat.id}">
      <div class="lily-pad-surface">
        <span class="lily-tag">${LILY_LETTERS[i]}</span>
        <div class="lily-icon">${cat.icon}</div>
        <h3 class="lily-title">${cat.name}</h3>
        <span class="plat-badge" id="badge-${cat.id}">0/${cat.max}</span>
        <div class="drop-zone" id="zone-${cat.id}"></div>
      </div>
    </div>`).join('');
  setupDrops();
}

function buildChips(){
  const pool=$('chip-pool');
  pool.innerHTML='';
  [...TOOLS].sort(()=>Math.random()-.5).forEach(t=>{
    const el=document.createElement('div');
    el.className='chip';el.draggable=true;
    el.dataset.id=t.id;el.dataset.cat=t.cat;
    el.innerHTML=`<span class="ico">${t.ico}</span><span>${t.name}</span>`;
    el.addEventListener('dragstart',onDragStart);
    el.addEventListener('dragend',onDragEnd);
    pool.appendChild(el);
  });
  updateBadges();
}

function makeChip(t){
  const el=document.createElement('div');
  el.className='chip';el.draggable=true;
  el.dataset.id=t.id;el.dataset.cat=t.cat;
  el.innerHTML=`<span class="ico">${t.ico}</span><span>${t.name}</span>`;
  el.addEventListener('dragstart',onDragStart);
  el.addEventListener('dragend',onDragEnd);
  return el;
}

function updateBadges(){
  CATS.forEach(c=>{
    const n=$(`zone-${c.id}`).querySelectorAll('.chip').length;
    $(`badge-${c.id}`).textContent=`${n}/${c.max}`;
  });
}

/* ========== DRAG & DROP ========== */
function onDragStart(e){
  if(S.gameOver){e.preventDefault();return}
  dragEl=e.currentTarget;
  if(dragEl.classList.contains('ok')){e.preventDefault();return}
  dragEl.classList.add('dragging');
  e.dataTransfer.effectAllowed='move';
  e.dataTransfer.setData('text',dragEl.dataset.id);
}

function onDragEnd(){
  if(dragEl)dragEl.classList.remove('dragging');
  dragEl=null;
  document.querySelectorAll('.platform').forEach(p=>p.classList.remove('drag-over'));
}

function setupDrops(){
  const zones=[...document.querySelectorAll('.drop-zone'),$('chip-pool')];
  zones.forEach(z=>{
    z.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';
      const pl=z.closest('.platform');if(pl)pl.classList.add('drag-over')});
    z.addEventListener('dragleave',e=>{
      const pl=z.closest('.platform');
      if(pl&&!pl.contains(e.relatedTarget))pl.classList.remove('drag-over')});
    z.addEventListener('drop',e=>{
      e.preventDefault();
      const pl=z.closest('.platform');
      if(pl)pl.classList.remove('drag-over');
      const id=e.dataTransfer.getData('text');
      const chip=document.querySelector(`[data-id="${id}"]`);
      if(chip)dropChip(chip,z,pl);
    });
  });
}

function dropChip(chip,zone,plat){
  if(S.gameOver)return;
  const tool=TOOLS.find(t=>t.id===chip.dataset.id);
  const isPool=zone.dataset.zone==='pool';
  if(chip.classList.contains('ok')&&!isPool)return;

  if(plat){
    const cat=plat.dataset.cat;
    const catDef=CATS.find(c=>c.id===cat);
    const inZone=$(`zone-${cat}`).querySelectorAll('.chip').length;
    if(inZone>=catDef.max&&!$(`zone-${cat}`).contains(chip)){
      toast('Â¡NenÃºfar lleno!',false);plat.classList.add('flash-bad');
      setTimeout(()=>plat.classList.remove('flash-bad'),600);
      return;
    }
  }

  zone.appendChild(chip);

  if(isPool){
    chip.classList.remove('ok','bad');
    if(!S.gameOver)chip.draggable=true;
    updateBadges();return;
  }

  const cat=plat.dataset.cat;
  const ok=tool.cat===cat;

  if(ok){
    chip.classList.add('ok');chip.classList.remove('bad');
    chip.draggable=false;
    if(!S.done.has(tool.id)){S.done.add(tool.id);S.correct++}
    S.pts+=PTS_OK;
    plat.classList.add('flash-ok');
    setTimeout(()=>plat.classList.remove('flash-ok'),600);
    const r=plat.getBoundingClientRect();
    sparkles(r.left+r.width/2,r.top+r.height/2,'#4ade80');
    toast('Â¡Correcto! +'+PTS_OK,true);
    updateHUD();updateBadges();
    if(S.correct>=TOTAL)finishGame(true);
  }else{
    chip.classList.add('bad');
    S.pts=Math.max(0,S.pts+PTS_FAIL);
    plat.classList.add('flash-bad');
    setTimeout(()=>plat.classList.remove('flash-bad'),600);
    shake();
    const v=vidasRestantes();
    toast('Â¡Fallo! '+PTS_FAIL+' pts Â· Vidas: '+v,false);
    registrarFallo();
    if(S.gameOver)return;
    setTimeout(()=>{
      if(S.gameOver)return;
      chip.classList.remove('bad');
      $('chip-pool').appendChild(chip);
      updateBadges();
    },700);
    updateHUD();updateBadges();
  }
}

/* ========== TIMER Y FIN ========== */
function startTimer(){
  S.secs=0;clearInterval(S.timer);
  $('hud-time').textContent='00:00:00';
  S.timer=setInterval(()=>{$('hud-time').textContent=fmtLong(++S.secs)},1000);
}

function finishGame(completado,perdioPorFallos){
  if(S.finished)return;
  S.finished=true;
  lockGame();
  clearInterval(S.timer);
  const todoCorrecto=completado===true||S.correct>=TOTAL;
  const perdio=perdioPorFallos===true||S.fallos>=MAX_FALLOS;
  burstConfetti();

  const calif=calificacion100();
  const lv=getLevel(calif);
  const primerNombre=S.student.nombre.trim().split(/\s+/)[0];
  const rec={
    id:Date.now().toString(),
    nombre:S.student.nombre,curso:S.student.curso,
    lista:+S.student.lista,puntuacion:calif,
    tiempo:S.secs,tiempoFmt:fmt(S.secs),nivel:lv.text,
    aciertos:S.correct,total:TOTAL,completado:todoCorrecto,
    fallos:S.fallos,
    fecha:new Date().toLocaleString('es-ES')
  };
  const all=loadLS();all.push(rec);localStorage.setItem(LS_KEY,JSON.stringify(all));

  const delay=todoCorrecto?1200:500;
  setTimeout(()=>{
    $('v-emoji').textContent='ðŸŽ‰';
    $('v-title').textContent='Â¡FELICITACIONES, '+primerNombre+'!';
    $('v-msg').textContent=mensajeFelicitacion(S.student.nombre,lv,calif,todoCorrecto,perdio);
    $('v-name').textContent=S.student.nombre;
    $('v-course').textContent=S.student.curso;
    $('v-list').textContent='#'+S.student.lista;
    $('v-time').textContent=fmtLong(S.secs);
    $('v-pts').textContent=calif+' de 100';
    $('v-hits').textContent=S.correct+' / '+TOTAL+' aciertos';
    const pill=$('v-level');
    pill.textContent=lv.text;pill.className='level-pill '+lv.cls;
    show('victory');
  },delay);
}

/* ========== LOCALSTORAGE ========== */
function loadLS(){try{return JSON.parse(localStorage.getItem(LS_KEY))||[]}catch{return[]}}

/* ========== LOGIN ========== */
$('form-login').addEventListener('submit',e=>{
  e.preventDefault();
  const nombre=$('inp-name').value.trim();
  const curso=$('inp-course').value.trim();
  const lista=$('inp-list').value.trim();
  if(!nombre||!curso||!lista||+lista<1){$('login-err').style.display='block';return}
  $('login-err').style.display='none';
  S.student={nombre,curso,lista};
  S.pts=0;S.correct=0;S.secs=0;S.done=new Set();
  S.fallos=0;S.gameOver=false;S.finished=false;
  $('game').classList.remove('game-over');
  $('hud-name-sm').textContent=nombre+' Â· '+curso+' Â· Lista #'+lista;
  updateHUD();
  buildIslands();buildChips();
  show('game');startTimer();
});

$('btn-exit').addEventListener('click',()=>{
  if(S.finished||confirm('Â¿Salir de la actividad?')){
    clearInterval(S.timer);showHome();
  }
});
$('btn-fs').addEventListener('click',()=>{
  if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();
  else document.exitFullscreen?.();
});

$('btn-replay').addEventListener('click',()=>{
  $('inp-name').value=S.student.nombre;
  $('inp-course').value=S.student.curso;
  $('inp-list').value=S.student.lista;
  show('student-login');
});

/* ========== NAVEGACIÃ“N INICIO ========== */
$('btn-role-student').addEventListener('click',()=>show('student-login'));
$('btn-role-teacher').addEventListener('click',()=>{show('teacher-login');$('teacher-pin-main').value='';$('teacher-login-err').style.display='none'});
$('back-from-student').addEventListener('click',showHome);
$('back-from-teacher').addEventListener('click',showHome);
$('form-teacher-login').addEventListener('submit',e=>{
  e.preventDefault();
  if($('teacher-pin-main').value===PIN){
    $('teacher-login-err').style.display='none';
    refreshTP();
    show('teacher-dashboard');
  }else $('teacher-login-err').style.display='block';
});
$('tp-back-home').addEventListener('click',showHome);

/* ========== PANEL MAESTRO ========== */
function refreshTP(){
  let rows=[...loadLS()];
  const q=$('tp-search').value.toLowerCase().trim();
  const fc=$('tp-filter').value;
  if(q)rows=rows.filter(r=>r.nombre.toLowerCase().includes(q));
  if(fc)rows=rows.filter(r=>r.curso===fc);
  rows.sort((a,b)=>{
    let va,vb;
    if(TP.field==='completado'){va=a.completado?1:0;vb=b.completado?1:0}
    else if(TP.field==='aciertos'){va=a.aciertos??0;vb=b.aciertos??0}
    else{va=a[TP.field];vb=b[TP.field];
      if(['puntuacion','lista','tiempo','fallos'].includes(TP.field)){va=+va;vb=+vb}}
    return TP.asc?(va>vb?1:-1):(va<vb?1:-1);
  });
  const all=loadLS();
  $('d-total').textContent=all.length;
  if(!all.length){$('d-avg').textContent='0';$('d-best').textContent='0';$('d-tavg').textContent='0:00'}
  else{
    $('d-avg').textContent=Math.round(all.reduce((s,r)=>s+r.puntuacion,0)/all.length);
    $('d-best').textContent=Math.max(...all.map(r=>r.puntuacion));
    $('d-tavg').textContent=fmt(Math.round(all.reduce((s,r)=>s+r.tiempo,0)/all.length));
  }
  const courses=[...new Set(all.map(r=>r.curso))].sort();
  const sel=$('tp-filter'),cur=sel.value;
  sel.innerHTML='<option value="">Todos los cursos</option>';
  courses.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=c;sel.appendChild(o)});
  sel.value=cur;
  const best=rows.length?Math.max(...rows.map(r=>r.puntuacion)):0;
  const tb=$('tp-body');
  if(!rows.length){tb.innerHTML='<tr><td colspan="11" class="empty-td">AÃºn no hay resultados de estudiantes.</td></tr>';return}
  tb.innerHTML=rows.map(r=>`<tr class="${r.puntuacion===best?'best':''}">
    <td><input type="checkbox" class="tp-chk" data-id="${r.id}"></td>
    <td><strong>${esc(r.nombre)}</strong></td>
    <td>${esc(r.curso)}</td>
    <td>#${r.lista}</td>
    <td class="calif-cell"><strong>${r.puntuacion}</strong> <span>de 100</span></td>
    <td>${nivelTag(r.nivel)}</td>
    <td>${r.aciertos!=null?r.aciertos+' / '+(r.total||TOTAL):'â€”'}</td>
    <td>${r.fallos??'â€”'}</td>
    <td class="${r.completado?'completado-si':'completado-no'}">${r.completado?'SÃ­':'No'}</td>
    <td>${r.tiempoFmt||fmtLong(r.tiempo)}</td>
    <td>${esc(r.fecha)}</td></tr>`).join('');
}

$('tp-search').addEventListener('input',refreshTP);
$('tp-filter').addEventListener('change',refreshTP);
$('tp-sort').addEventListener('click',()=>{TP.field='puntuacion';TP.asc=false;refreshTP()});
document.querySelectorAll('th[data-s]').forEach(th=>th.addEventListener('click',()=>{
  const f=th.dataset.s;
  if(TP.field===f) TP.asc=!TP.asc;
  else{TP.field=f;TP.asc=true}
  refreshTP();
}));
$('tp-all').addEventListener('change',e=>document.querySelectorAll('.tp-chk').forEach(c=>c.checked=e.target.checked));

$('tp-csv').addEventListener('click',()=>{
  const rows=loadLS();
  if(!rows.length){alert('No hay datos.');return}
  const h=['Estudiante','Curso','Lista','Calificacion_de_100','Nivel','Aciertos','Fallos','Completo','Tiempo','Fecha'];
  const csv=[h,...rows.map(r=>[r.nombre,r.curso,r.lista,r.puntuacion,r.nivel,
    (r.aciertos!=null?r.aciertos+'/'+(r.total||TOTAL):'â€”'),r.fallos??'â€”',r.completado?'SÃ­':'No',
    r.tiempoFmt||fmtLong(r.tiempo),r.fecha])]
    .map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));
  a.download='resultados_mision_'+Date.now()+'.csv';a.click();
});

$('tp-del').addEventListener('click',()=>{
  const ids=[...document.querySelectorAll('.tp-chk:checked')].map(c=>c.dataset.id);
  if(!ids.length){alert('Selecciona registros.');return}
  if(confirm('Â¿Eliminar '+ids.length+' registro(s)?')){
    localStorage.setItem(LS_KEY,JSON.stringify(loadLS().filter(r=>!ids.includes(r.id))));
    $('tp-all').checked=false;refreshTP();
  }
});

$('tp-reset').addEventListener('click',()=>{
  if(confirm('Â¿Borrar TODO el historial?')){
    localStorage.removeItem(LS_KEY);refreshTP();
  }
});

/* ========== SOPORTE TÃCTIL (mÃ³viles) ========== */
let touchChip=null, touchClone=null;

function initTouch(){
  document.addEventListener('touchstart',e=>{
    if(S.gameOver)return;
    const chip=e.target.closest('.chip');
    if(!chip||chip.classList.contains('ok'))return;
    touchChip=chip;
    touchClone=chip.cloneNode(true);
    touchClone.style.position='fixed';
    touchClone.style.zIndex='9999';
    touchClone.style.pointerEvents='none';
    touchClone.style.opacity='.85';
    touchClone.classList.add('dragging');
    document.body.appendChild(touchClone);
    moveClone(e.touches[0]);
  },{passive:true});

  document.addEventListener('touchmove',e=>{
    if(!touchClone)return;
    e.preventDefault();
    moveClone(e.touches[0]);
  },{passive:false});

  document.addEventListener('touchend',e=>{
    if(!touchChip||!touchClone)return;
    const t=e.changedTouches[0];
    touchClone.remove();
    const el=document.elementFromPoint(t.clientX,t.clientY);
    const zone=el?.closest('.drop-zone')||el?.closest('#chip-pool');
    if(zone)dropChip(touchChip,zone,zone.closest('.platform'));
    touchChip.classList.remove('dragging');
    touchChip=null;touchClone=null;
  });
}

function moveClone(t){
  touchClone.style.left=(t.clientX-60)+'px';
  touchClone.style.top=(t.clientY-24)+'px';
}

/* ========== INIT ========== */
document.addEventListener('DOMContentLoaded',()=>{
  $('login-att').textContent=MAX_FALLOS;
  initParticles();
  buildIslands();
  initTouch();
});
