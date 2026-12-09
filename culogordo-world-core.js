/* CuloGordo World Core v1.6
 * Base de mundo persistente: chunks deterministas, clima y modos de experiencia.
 * Todavía no sustituye el renderizador 2D; prepara la capa de simulación para la migración.
 */
(function(){
  'use strict';
  const STORE='culogordo_world_core_v1';
  const CHUNK_SIZE=320;
  const TYPES=['villa','garden','stream','railway','tunnel','plaza','residential'];
  const LABELS={home:'Casa y patio',villa:'Urbanización de villas',garden:'Jardines mediterráneos',stream:'Arroyo y vegetación',railway:'Entorno ferroviario',tunnel:'Paso subterráneo',plaza:'Plaza residencial',residential:'Barrio residencial'};
  const WEATHER=['clear','cloudy','rain'];
  const WEATHER_LABELS={clear:'Despejado',cloudy:'Nublado',rain:'Lluvia'};
  const WEATHER_ICONS={clear:'☀️',cloudy:'☁️',rain:'🌧️'};
  const MODES=['companion','adventure','pov'];
  const MODE_LABELS={companion:'Mascota',adventure:'Aventura',pov:'POV'};
  const now=()=>Date.now();
  function hash(n,s){let x=(n|0)^s;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return (x^(x>>>16))>>>0}
  function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  let state={seed:0,mode:'companion',weather:'clear',weatherStarted:now(),weatherUntil:now()+900000,weatherVersion:1,catRelations:{}};
  try{
    const old=JSON.parse(localStorage.getItem(STORE)||'null');
    if(old&&typeof old==='object'){
      state.seed=Number.isFinite(old.seed)?old.seed:0;
      state.mode=MODES.includes(old.mode)?old.mode:'companion';
      state.weather=WEATHER.includes(old.weather)?old.weather:'clear';
      state.weatherStarted=Number.isFinite(old.weatherStarted)?old.weatherStarted:now();
      state.weatherUntil=Number.isFinite(old.weatherUntil)?old.weatherUntil:now()+900000;
      state.catRelations=old.catRelations&&typeof old.catRelations==='object'?old.catRelations:{};
    }
  }catch(e){}
  if(!state.seed)state.seed=(Math.random()*0x7fffffff)|0;
  function chunk(index){
    const i=Math.max(0,Math.floor(index)),r=rng(hash(i,state.seed));
    const kind=i===0?'home':TYPES[Math.floor(r()*TYPES.length)];
    const villas=kind==='villa'||kind==='residential'?1+Math.floor(r()*3):kind==='home'?1:0;
    return Object.freeze({
      id:'chunk-'+i,index:i,start:i*CHUNK_SIZE,end:(i+1)*CHUNK_SIZE,
      seed:hash(i,state.seed),kind,label:LABELS[kind]||LABELS.residential,
      villas,hasPool:kind==='villa'||(kind==='home'&&r()>.35),
      hasPergola:kind==='villa'||kind==='garden',
      hasGarden:['villa','garden','home','residential'].includes(kind),
      hasStream:kind==='stream',hasRailway:kind==='railway'||kind==='tunnel',
      hasTunnel:kind==='tunnel',hasBridge:kind==='stream'||kind==='railway',
      vegetation:2+Math.floor(r()*7),props:3+Math.floor(r()*8)
    });
  }
  function visibleChunks(cameraX,width){
    const first=Math.max(0,Math.floor(cameraX/CHUNK_SIZE)-1);
    const last=Math.max(first,Math.floor((cameraX+width)/CHUNK_SIZE)+1);
    const out=[];for(let i=first;i<=last;i++)out.push(chunk(i));return out;
  }
  // Barrio fijo de CuloGordo: geografía reconocible y límites seguros.
  const DISTRICT={
    id:'los-olivos',name:'Los Olivos',region:'Costa del Sol mediterránea',
    start:0,end:5200,safeBoundary:4380,returnBoundary:4720,
    landmarks:[
      {id:'casa',name:'Casa de CuloGordo',x:38,type:'home'},
      {id:'villas',name:'Las Villas Blancas',x:520,type:'villas'},
      {id:'jardines',name:'Jardines de Buganvillas',x:980,type:'garden'},
      {id:'arroyo',name:'Arroyo del Almendro',x:1120,type:'stream'},
      {id:'estacion',name:'Paso del Tren',x:1840,type:'railway'},
      {id:'plaza',name:'Plaza de los Olivos',x:2500,type:'plaza'},
      {id:'puente',name:'Puente del Arroyo',x:3260,type:'bridge'},
      {id:'mirador',name:'Mirador de las Terrazas',x:3850,type:'view'},
      {id:'limite',name:'Límite del barrio',x:4380,type:'boundary'}
    ]
  };
  function districtMap(){return { ...DISTRICT,landmarks:DISTRICT.landmarks.map(p=>({...p})) }}
  function trainStatus(at=now()){
    const d=new Date(at),minute=d.getHours()*60+d.getMinutes(),active=d.getHours()>=6&&d.getHours()<23;
    const interval=12,phase=minute%interval,second=d.getSeconds();
    const approaching=active&&phase<2;
    return {active,approaching,minuteOfDay:minute,intervalMinutes:interval,
      nextInMinutes:active?(interval-phase-1+((60-second/60)/60)):Math.max(0,360-minute),
      phase:approaching?phase*60+second:-1,position:approaching?(phase*60+second)/120:-1,
      label:approaching?'Tren pasando':active?'Tráfico ferroviario programado':'Vía tranquila'};
  }
  function daylight(at=now()){
    const d=new Date(at),h=d.getHours()+d.getMinutes()/60;
    const sun=Math.max(0,Math.sin((h-6)*Math.PI/13));
    const dawn=Math.max(0,1-Math.abs(h-7)/1.5),dusk=Math.max(0,1-Math.abs(h-20)/1.5);
    return {hour:h,sunrise:7,sunset:20,intensity:sun,phase:h<6?'night':h<8?'dawn':h<18?'day':h<21?'dusk':'night',warmth:Math.min(1,dawn+dusk)};
  }
  function boundaryStatus(x){
    const value=Math.max(0,Number(x)||0);
    return {distanceToBoundary:Math.max(0,DISTRICT.safeBoundary-value),
      warning:value>=DISTRICT.safeBoundary,returnRequired:value>=DISTRICT.returnBoundary,
      label:value>=DISTRICT.returnBoundary?'Regresa al barrio':value>=DISTRICT.safeBoundary?'Estás llegando al límite':'Dentro del barrio'};
  }
  function ambienceAt(x,at=now()){
    const pos=Math.max(0,Number(x)||0),ch=currentChunk(pos),train=trainStatus(at);
    return {wind:ch.hasGarden||ch.kind==='villa'||ch.kind==='residential',
      water:ch.hasStream||Math.abs(pos-1120)<180||Math.abs(pos-3260)<180,
      railway:Math.abs(pos-1840)<620||ch.hasRailway||ch.hasTunnel,
      train,boundary:boundaryStatus(pos),district:DISTRICT.name};
  }
  function transitionWeather(next){
    state.weather=WEATHER.includes(next)?next:'clear';
    state.weatherStarted=now();
    const minutes=state.weather==='rain'?5+Math.random()*12:10+Math.random()*22;
    state.weatherUntil=now()+minutes*60000;
    state.weatherVersion++;
    save();
  }
  function tick(){
    if(now()>=state.weatherUntil){
      const r=Math.random();
      const next=state.weather==='rain'?(r<.62?'cloudy':'clear'):state.weather==='cloudy'?(r<.35?'rain':'clear'):(r<.18?'rain':r<.48?'cloudy':'clear');
      transitionWeather(next);
    }
  }
  function save(){try{localStorage.setItem(STORE,JSON.stringify(state))}catch(e){}}
  function drawWeather(ctx,w,h,tickCount){
    if(state.weather==='cloudy'){
      ctx.save();ctx.fillStyle='rgba(62,75,92,.10)';ctx.fillRect(0,0,w,h);ctx.restore();
    }else if(state.weather==='rain'){
      ctx.save();
      ctx.fillStyle='rgba(42,57,78,.18)';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='rgba(205,225,242,.62)';ctx.lineWidth=1;
      for(let i=0;i<34;i++){
        const x=(i*29+tickCount*1.7)%w;
        const y=(i*17+tickCount*2.9)%h;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-2,y+5);ctx.stroke();
      }
      ctx.restore();
    }
  }
  function weather(){return {id:state.weather,label:WEATHER_LABELS[state.weather],icon:WEATHER_ICONS[state.weather],startedAt:state.weatherStarted,until:state.weatherUntil}}
  function currentChunk(x){return chunk(Math.max(0,Math.floor((Number(x)||0)/CHUNK_SIZE)))}
  function setMode(mode){if(MODES.includes(mode)){state.mode=mode;save()}return modeInfo()}
  function modeInfo(){return {id:state.mode,label:MODE_LABELS[state.mode],available:state.mode==='companion'||state.mode==='adventure'}}

  // Render de sectores deterministas. Cada chunk conserva su identidad al volver a visitarlo.
  function drawChunks(ctx,cameraX,width,night,tickCount){
    const visible=visibleChunks(cameraX,width);
    const c=night?{
      ground:'#344238',tile:'#5b5c5c',wall:'#b9b7ae',roof:'#795e58',
      water:'#28596d',waterHi:'#65a6b0',plant:'#376b45',plantHi:'#65965a',
      pool:'#285c79',poolHi:'#7ebdca',wood:'#70513d',shadow:'#202a31'
    }:{
      ground:'#6b9b62',tile:'#d8cbb1',wall:'#fff0d9',roof:'#b96c4b',
      water:'#65b6c8',waterHi:'#b1e6df',plant:'#397c4b',plantHi:'#77b76a',
      pool:'#49a9c5',poolHi:'#b8e9e9',wood:'#986844',shadow:'#7c8b72'
    };
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
    for(const ch of visible){
      const x=ch.start, mid=x+CHUNK_SIZE/2, r=rng(ch.seed^0x51f15e);
      // Un pequeño cambio de suelo por sector evita que el barrio sea una tira repetida.
      rect(x,92,CHUNK_SIZE,58,c.ground);
      if(ch.kind==='home'||ch.kind==='villa'||ch.kind==='garden'){
        rect(x+12,105,CHUNK_SIZE-24,43,c.tile);
        for(let tx=x+18;tx<x+CHUNK_SIZE-12;tx+=18)rect(tx,106,1,40,night?'#77766f':'#c3b59d');
        const poolX=x+42+Math.floor(r()*95), poolY=99+Math.floor(r()*7);
        if(ch.hasPool){
          rect(poolX,poolY,76,23,c.shadow);rect(poolX+2,poolY+2,72,19,c.pool);
          rect(poolX+6,poolY+4,18,2,c.poolHi);rect(poolX+51,poolY+14,15,2,c.poolHi);
          rect(poolX+34,poolY+23,4,8,c.wall);
        }
        if(ch.hasPergola){
          const px=x+190;
          rect(px,78,94,4,c.wood);rect(px+4,82,3,23,c.wood);rect(px+86,82,3,23,c.wood);
          for(let k=0;k<6;k++)rect(px+7+k*14,79,3,4,c.wall);
          rect(px+3,104,88,3,c.shadow);
        }
        for(let k=0;k<5;k++){
          const px=x+8+Math.floor(r()*300), py=99+Math.floor(r()*43);
          rect(px,py,5,7,c.wood);rect(px-3,py-5,11,7,c.plant);rect(px-1,py-7,7,5,c.plantHi);
        }
        if(ch.kind==='villa'){
          const hx=x+18+Math.floor(r()*90);
          rect(hx,55,90,35,c.shadow);rect(hx-3,51,90,35,c.wall);
          rect(hx-6,47,96,7,c.roof);rect(hx+12,64,15,13,c.pool);
          rect(hx+57,64,15,13,c.pool);
        }
      }else if(ch.kind==='stream'){
        rect(x,108,CHUNK_SIZE,39,'#8e8067');rect(x+5,113,CHUNK_SIZE-10,30,c.water);
        rect(x+15,118,CHUNK_SIZE-30,2,c.waterHi);rect(x+70,132,90,2,c.waterHi);
        rect(x+101,120,118,10,c.shadow);rect(x+105,119,110,8,c.tile);rect(x+105,119,4,13,c.wall);rect(x+211,119,4,13,c.wall);for(let bx=x+111;bx<x+210;bx+=12)rect(bx,121,2,4,c.wood);
        for(let k=0;k<9;k++){const px=x+Math.floor(r()*300),py=111+Math.floor(r()*30);rect(px,py,5,3,c.tile)}
        for(let k=0;k<8;k++){const px=x+Math.floor(r()*310);rect(px,96+Math.floor(r()*48),5,8,c.plant)}
      }else if(ch.kind==='railway'||ch.kind==='tunnel'){
        rect(x,78,CHUNK_SIZE,15,c.shadow);rect(x,81,CHUNK_SIZE,2,c.tile);rect(x,88,CHUNK_SIZE,2,c.tile);
        for(let tx=x;tx<x+CHUNK_SIZE;tx+=18)rect(tx,80,4,10,c.wood);
        if(ch.kind==='tunnel'){
          const tx=mid-52;
          rect(tx,69,104,42,c.wall);rect(tx+12,82,80,30,c.shadow);
          rect(tx+20,91,64,24,'#17202a');
          rect(tx+7,105,90,5,c.tile);
        }
      }else if(ch.kind==='plaza'){
        rect(x,96,CHUNK_SIZE,54,c.tile);
        for(let tx=x+8;tx<x+CHUNK_SIZE;tx+=24)rect(tx,98,1,50,night?'#77766f':'#b8aa91');
        for(let ty=108;ty<150;ty+=16)rect(x,ty,CHUNK_SIZE,1,night?'#77766f':'#b8aa91');
        rect(mid-3,82,6,24,c.wood);rect(mid-18,77,36,8,c.plant);rect(mid-13,72,26,8,c.plantHi);
        rect(mid+32,106,28,16,c.wood);rect(mid+35,109,22,10,c.wall);
      }else{
        rect(x,111,CHUNK_SIZE,39,c.tile);
        for(let tx=x+10;tx<x+CHUNK_SIZE;tx+=32)rect(tx,113,1,35,night?'#77766f':'#b8aa91');
        for(let k=0;k<7;k++){const px=x+Math.floor(r()*300);rect(px,101,4,12,c.wood);rect(px-5,94,14,10,c.plant);rect(px-2,90,9,8,c.plantHi)}
      }
      // Identificador visual discreto para depuración y navegación del mundo.
      rect(x+4,145,Math.min(18,CHUNK_SIZE-8),2,night?'#d2c7a8':'#fff0d9');
    }
  }
  function nearestShelter(x){
    const from=Math.max(0,Math.floor((Number(x)||0)/CHUNK_SIZE));
    let best=null;
    for(let i=Math.max(0,from-5);i<=from+5;i++){
      const ch=chunk(i);
      if(!ch.hasPergola&&!ch.hasTunnel)continue;
      const target=ch.start+CHUNK_SIZE/2;
      const distance=Math.abs(target-(Number(x)||0));
      if(!best||distance<best.distance)best={x:target,distance,chunk:ch,label:ch.label};
    }
    return best;
  }
  function terrainAt(x){
    const ch=currentChunk(x);
    return {chunk:ch,localX:Math.max(0,Math.min(CHUNK_SIZE,(Number(x)||0)-ch.start)),groundY:132,walkable:true,landmarks:{
      pool:ch.hasPool,pergola:ch.hasPergola,stream:ch.hasStream,railway:ch.hasRailway,tunnel:ch.hasTunnel,bridge:ch.hasBridge
    }};
  }
  // Los arroyos son obstáculos: solo se puede entrar/salir del cauce por el puente.
  // El gato llega al puente desde su orilla y, una vez que lo cruza, puede continuar.
  function navigationStep(from,to){
    const a=Number(from)||0,b=Number(to)||0;
    if(Math.abs(b-a)<0.001)return b;
    const first=Math.max(0,Math.floor(Math.min(a,b)/CHUNK_SIZE)-1);
    const last=Math.max(first,Math.floor(Math.max(a,b)/CHUNK_SIZE)+1);
    for(let i=first;i<=last;i++){
      const ch=chunk(i);
      if(!ch.hasStream)continue;
      const bridge=ch.start+160;
      const movingRight=b>a;
      const onLeftBank=a<bridge-9;
      const onRightBank=a>bridge+9;
      const entersFromLeft=a<ch.start&&b>=ch.start;
      const entersFromRight=a>ch.end&&b<=ch.end;
      if((movingRight&&(onLeftBank&&(b>bridge||entersFromLeft)))||
         (!movingRight&&(onRightBank&&(b<bridge||entersFromRight)))){
        return bridge;
      }
    }
    return b;
  }

  // Gatos NPC persistentes: casa, territorio y rutina diaria determinista.
  const CAT_NAMES=['Mora','Tizón','Nube','Canela','Luna','Milo','Trufa','Simba','Menta','Copo','Tango','Lila'];
  const CAT_COATS=['#d58a45','#777b82','#eee4d0','#4b4650','#c7a17b','#b5b0a7'];
  const CAT_TEMPERAMENTS=['sociable','curioso','prudente','independiente'];
  const CAT_FAVORITES=['porche soleado','jardín','muro bajo','plaza tranquila','patio vecino'];
  function catNpc(index){
    const ch=chunk(index),seed=hash(index,state.seed^0x6ca7);
    if(index===0||seed%100>=58)return null;
    const r=rng(seed),n=seed%CAT_NAMES.length;
    const homeX=ch.start+55+Math.floor(r()*210);
    const direction=r()<.5?-1:1;
    const radius= Math.min(92,Math.max(42,Math.floor(r()*76)+42),homeX-ch.start-18,ch.end-homeX-18);
    const territoryStart=Math.max(ch.start+12,homeX-radius);
    const territoryEnd=Math.min(ch.end-12,homeX+radius);
    const favoriteX=Math.max(territoryStart,Math.min(territoryEnd,homeX+direction*radius*.32));
    return {
      id:'cat-'+index,name:CAT_NAMES[n],coat:CAT_COATS[Math.floor(r()*CAT_COATS.length)],
      temperament:CAT_TEMPERAMENTS[Math.floor(r()*CAT_TEMPERAMENTS.length)],
      homeX,chunk:index,territoryStart,territoryEnd,territoryRadius:radius,
      favoriteX,favoriteSpot:CAT_FAVORITES[Math.floor(r()*CAT_FAVORITES.length)],
      scheduleShift:Math.floor(r()*41)-20,routeDirection:direction
    };
  }
  function catRoutine(npc,at){
    const date=new Date(at);
    const minute=date.getHours()*60+date.getMinutes()+date.getSeconds()/60;
    const t=(minute-npc.scheduleShift+1440)%1440;
    const points=[
      {at:0,x:npc.homeX,activity:'sleep'},
      {at:330,x:npc.homeX,activity:'sleep'},
      {at:360,x:npc.homeX,activity:'groom'},
      {at:420,x:npc.homeX,activity:'roam'},
      {at:450,x:npc.homeX+npc.routeDirection*npc.territoryRadius*.72,activity:'roam'},
      {at:600,x:npc.favoriteX,activity:'favorite'},
      {at:780,x:npc.homeX-npc.routeDirection*npc.territoryRadius*.48,activity:'rest'},
      {at:960,x:npc.homeX+npc.routeDirection*npc.territoryRadius*.58,activity:'roam'},
      {at:1140,x:npc.homeX+npc.routeDirection*npc.territoryRadius*.58,activity:'return'},
      {at:1200,x:npc.homeX,activity:'sleep'},
      {at:1320,x:npc.homeX,activity:'sleep'},
      {at:1440,x:npc.homeX,activity:'sleep'}
    ];
    let a=points[0],b=points[points.length-1];
    for(let i=0;i<points.length-1;i++){
      if(t>=points[i].at&&t<points[i+1].at){a=points[i];b=points[i+1];break}
    }
    const p=Math.max(0,Math.min(1,(t-a.at)/Math.max(1,b.at-a.at)));
    const eased=p*p*(3-2*p);
    const x=Math.max(npc.territoryStart,Math.min(npc.territoryEnd,a.x+(b.x-a.x)*eased));
    let activity=a.activity;
    if(activity==='roam'&&npc.temperament==='independiente')activity='explore';
    if(activity==='favorite'&&npc.temperament==='prudente')activity='observe';
    return {x,activity,atHome:Math.abs(x-npc.homeX)<3,minute:t};
  }
  function catsNear(cameraX,width,at=now()){
    const first=Math.max(1,Math.floor(Math.max(0,cameraX)/CHUNK_SIZE)-1);
    const last=Math.max(first,Math.floor((cameraX+width)/CHUNK_SIZE)+1);
    const out=[];
    for(let i=first;i<=last;i++){
      const npc=catNpc(i);if(!npc)continue;
      const routine=catRoutine(npc,at);
      const relation=state.catRelations[npc.id]||{meetings:0,affinity:0,lastAt:0};
      out.push({...npc,x:routine.x,activity:routine.activity,atHome:routine.atHome,
        relation:{meetings:relation.meetings||0,affinity:relation.affinity||0,rivalry:relation.rivalry||0,lastAt:relation.lastAt||0,lastOutcome:relation.lastOutcome||'none'}});
    }
    return out;
  }
  function recordCatEncounter(id,outcome='friendly'){
    if(typeof id!=='string'||!/^cat-\d+$/.test(id))return null;
    const allowed=['friendly','play','cautious','avoid','hiss'];
    if(!allowed.includes(outcome))outcome='friendly';
    const rel=state.catRelations[id]||(state.catRelations[id]={meetings:0,affinity:0,rivalry:0,lastAt:0,lastOutcome:'none'});
    rel.meetings++;
    if(outcome==='friendly'||outcome==='play')rel.affinity=Math.min(10,(rel.affinity||0)+(outcome==='play'?2:1));
    if(outcome==='cautious')rel.affinity=Math.min(10,(rel.affinity||0)+.25);
    if(outcome==='avoid')rel.affinity=Math.max(-5,(rel.affinity||0)-.25);
    if(outcome==='hiss'){rel.affinity=Math.max(-5,(rel.affinity||0)-1);rel.rivalry=Math.min(10,(rel.rivalry||0)+2)}
    rel.lastAt=now();rel.lastOutcome=outcome;save();
    const npc=catNpc(Number(id.slice(4)));
    return npc?{id:npc.id,name:npc.name,temperament:npc.temperament,meetings:rel.meetings,affinity:rel.affinity,rivalry:rel.rivalry,lastOutcome:outcome}:null;
  }

  function snapshot(x,width){return {mode:modeInfo(),weather:weather(),chunk:currentChunk(x),visibleChunks:visibleChunks(x,width),terrain:terrainAt(x),seed:state.seed,chunkSize:CHUNK_SIZE}}
  function forceWeather(){const i=(WEATHER.indexOf(state.weather)+1)%WEATHER.length;transitionWeather(WEATHER[i]);return weather()}
  setInterval(tick,15000);
  setInterval(save,30000);
  addEventListener('pagehide',save);
  window.CGCore={version:'1.7.0',chunkSize:CHUNK_SIZE,chunk,currentChunk,visibleChunks,terrainAt,nearestShelter,navigationStep,drawChunks,weather,modeInfo,setMode,snapshot,drawWeather,forceWeather,catsNear,recordCatEncounter,districtMap,trainStatus,daylight,boundaryStatus,ambienceAt,save};
})();