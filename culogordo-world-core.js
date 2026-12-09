/* CuloGordo World Core v1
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
  let state={seed:0,mode:'companion',weather:'clear',weatherStarted:now(),weatherUntil:now()+900000,weatherVersion:1};
  try{
    const old=JSON.parse(localStorage.getItem(STORE)||'null');
    if(old&&typeof old==='object'){
      state.seed=Number.isFinite(old.seed)?old.seed:0;
      state.mode=MODES.includes(old.mode)?old.mode:'companion';
      state.weather=WEATHER.includes(old.weather)?old.weather:'clear';
      state.weatherStarted=Number.isFinite(old.weatherStarted)?old.weatherStarted:now();
      state.weatherUntil=Number.isFinite(old.weatherUntil)?old.weatherUntil:now()+900000;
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
  function snapshot(x,width){return {mode:modeInfo(),weather:weather(),chunk:currentChunk(x),visibleChunks:visibleChunks(x,width),seed:state.seed,chunkSize:CHUNK_SIZE}}
  function forceWeather(){const i=(WEATHER.indexOf(state.weather)+1)%WEATHER.length;transitionWeather(WEATHER[i]);return weather()}
  setInterval(tick,15000);
  setInterval(save,30000);
  addEventListener('pagehide',save);
  window.CGCore={version:'1.0.0',chunkSize:CHUNK_SIZE,chunk,currentChunk,visibleChunks,weather,modeInfo,setMode,snapshot,drawWeather,forceWeather,save};
})();