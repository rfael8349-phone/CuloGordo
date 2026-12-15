/* CuloGordo Sprite Runtime v0.1
 * Non-invasive canvas renderer for the 4x4 RGBA concept atlas.
 * Actions: idle, walk-left, walk-right, sleep, groom, pounce, jump.
 * Does not replace the current game renderer unless explicitly instantiated.
 */
(function (global) {
  'use strict';

  const FRAME = 256;
  const GRID = 4;
  const ACTIONS = {
    idle: [0, 1, 2, 3],
    'walk-left': [4, 5, 6, 7],
    'walk-right': [8, 9, 10, 11],
    sleep: [12],
    groom: [13],
    pounce: [14],
    jump: [15]
  };
  const DEFAULT_FPS = {
    idle: 2,
    'walk-left': 8,
    'walk-right': 8,
    sleep: 1,
    groom: 2,
    pounce: 4,
    jump: 6
  };

  class CuloGordoSprite {
    constructor(options) {
      const opts = options || {};
      this.src = opts.src || 'assets/culogordo_atlas_4x4.png';
      this.image = new Image();
      this.loaded = false;
      this.failed = false;
      this.action = 'idle';
      this.frameCursor = 0;
      this.elapsed = 0;
      this.fps = Object.assign({}, DEFAULT_FPS, opts.fps || {});
      this.scale = Number.isFinite(opts.scale) ? opts.scale : 1;
      this.flipX = false;
      this.onLoad = typeof opts.onLoad === 'function' ? opts.onLoad : null;
      this.onError = typeof opts.onError === 'function' ? opts.onError : null;
      this.image.onload = () => {
        this.loaded = true;
        if (this.onLoad) this.onLoad(this);
      };
      this.image.onerror = (error) => {
        this.failed = true;
        if (this.onError) this.onError(error);
      };
      this.image.src = this.src;
    }

    setAction(action, options) {
      if (!Object.prototype.hasOwnProperty.call(ACTIONS, action)) return false;
      const opts = options || {};
      if (this.action !== action || opts.restart) {
        this.action = action;
        this.frameCursor = 0;
        this.elapsed = 0;
      }
      if (typeof opts.flipX === 'boolean') this.flipX = opts.flipX;
      return true;
    }

    update(deltaMs) {
      if (!this.loaded) return;
      const frames = ACTIONS[this.action];
      if (frames.length < 2) return;
      this.elapsed += Math.max(0, Math.min(100, Number(deltaMs) || 0));
      const frameDuration = 1000 / Math.max(1, this.fps[this.action] || 1);
      while (this.elapsed >= frameDuration) {
        this.elapsed -= frameDuration;
        this.frameCursor = (this.frameCursor + 1) % frames.length;
      }
    }

    draw(ctx, x, y, width, height) {
      if (!this.loaded || !ctx) return false;
      const frames = ACTIONS[this.action];
      const index = frames[this.frameCursor % frames.length];
      const sx = (index % GRID) * FRAME;
      const sy = Math.floor(index / GRID) * FRAME;
      const dw = Number(width) * this.scale;
      const dh = Number(height) * this.scale;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (this.flipX) {
        ctx.translate(x + dw, y);
        ctx.scale(-1, 1);
        ctx.drawImage(this.image, sx, sy, FRAME, FRAME, 0, 0, dw, dh);
      } else {
        ctx.drawImage(this.image, sx, sy, FRAME, FRAME, x, y, dw, dh);
      }
      ctx.restore();
      return true;
    }

    getStatus() {
      return {
        loaded: this.loaded,
        failed: this.failed,
        action: this.action,
        frame: ACTIONS[this.action][this.frameCursor % ACTIONS[this.action].length]
      };
    }
  }

  global.CuloGordoSprite = CuloGordoSprite;
  global.CuloGordoSpriteActions = Object.keys(ACTIONS);
})(window);
