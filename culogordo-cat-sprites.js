/* CuloGordo Sprite Runtime v0.1 — optional canvas renderer. */
(function (global) {
  'use strict';
  const SIZE=256, GRID=4;
  const MAP={
    idle:[0,1,2,3], 'walk-left':[4,5,6,7], 'walk-right':[8,9,10,11],
    sleep:[12], groom:[13], pounce:[14], jump:[15]
  };
  const FPS={idle:2,'walk-left':8,'walk-right':8,sleep:1,groom:2,pounce:4,jump:6};
  class CuloGordoSprite {
    constructor(options) {
      const o=options||{};
      this.src=o.src||'assets/culogordo_atlas_4x4.png';
      this.image=new Image(); this.loaded=false; this.failed=false;
      this.action='idle'; this.cursor=0; this.elapsed=0; this.flipX=false;
      this.fps=Object.assign({},FPS,o.fps||{});
      this.onLoad=typeof o.onLoad==='function'?o.onLoad:null;
      this.onError=typeof o.onError==='function'?o.onError:null;
      this.image.onload=()=>{this.loaded=true;if(this.onLoad)this.onLoad(this);};
      this.image.onerror=e=>{this.failed=true;if(this.onError)this.onError(e);};
      this.image.src=this.src;
    }
    setAction(action,options) {
      if(!Object.prototype.hasOwnProperty.call(MAP,action))return false;
      const o=options||{};
      if(this.action!==action||o.restart){this.action=action;this.cursor=0;this.elapsed=0;}
      if(typeof o.flipX==='boolean')this.flipX=o.flipX;
      return true;
    }
    update(deltaMs) {
      if(!this.loaded)return;
      const frames=MAP[this.action]; if(frames.length<2)return;
      this.elapsed+=Math.max(0,Math.min(100,Number(deltaMs)||0));
      const step=1000/Math.max(1,this.fps[this.action]||1);
      while(this.elapsed>=step){this.elapsed-=step;this.cursor=(this.cursor+1)%frames.length;}
    }
    draw(ctx,x,y,width,height) {
      if(!this.loaded||!ctx)return false;
      const frames=MAP[this.action],index=frames[this.cursor%frames.length];
      const sx=(index%GRID)*SIZE,sy=Math.floor(index/GRID)*SIZE;
      ctx.save();ctx.imageSmoothingEnabled=false;
      if(this.flipX){ctx.translate(x+width,y);ctx.scale(-1,1);ctx.drawImage(this.image,sx,sy,SIZE,SIZE,0,0,width,height);}
      else ctx.drawImage(this.image,sx,sy,SIZE,SIZE,x,y,width,height);
      ctx.restore();return true;
    }
    status(){return {loaded:this.loaded,failed:this.failed,action:this.action,frame:MAP[this.action][this.cursor%MAP[this.action].length]};}
  }
  global.CuloGordoSprite=CuloGordoSprite;
  global.CuloGordoSpriteActions=Object.keys(MAP);
})(window);
