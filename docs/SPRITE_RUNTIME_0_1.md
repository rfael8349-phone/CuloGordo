# CuloGordo sprite runtime 0.1

This is an opt-in canvas renderer. It does not replace the current game renderer or modify the entry point.

## Atlas contract
Expected asset: `assets/culogordo_atlas_4x4.png`
- PNG with RGBA transparency
- 1024 × 1024 pixels
- 4 × 4 grid; each cell is 256 × 256 pixels

The sprite ZIP delivery includes this atlas and 16 individually isolated transparent PNG poses. The atlas must be added to the expected repository path before the runtime can load it.

## Frame mapping
- 0–3: front-facing expressions / idle variants
- 4–7: left-facing walking pose variations
- 8–11: right-facing walking pose variations
- 12: sleeping
- 13: grooming
- 14: crouch / pounce
- 15: jump

## Usage
Load the script after the canvas and its drawing context exist:

```js
const cat = new CuloGordoSprite({
  src: 'assets/culogordo_atlas_4x4.png',
  onLoad: () => console.log('CuloGordo ready')
});
cat.setAction('walk-right');

function loop(deltaMs) {
  cat.update(deltaMs);
  cat.draw(ctx, catX, catY, 96, 96);
  requestAnimationFrame(loop);
}
```

Actions: `idle`, `walk-left`, `walk-right`, `sleep`, `groom`, `pounce`, `jump`.

## Important limitations
The atlas is a concept extraction, not hand-cleaned production pixel art. The walk frames are pose variations, not yet a validated seamless cycle. Check markings, eye color, proportions and coat tones against the original cat photos before finalizing. Keep the existing renderer as fallback until mobile tests pass.
