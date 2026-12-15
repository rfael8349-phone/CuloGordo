# CuloGordo — sprite runtime 0.1

## Scope
This branch adds an optional canvas sprite runtime. It does not replace the current renderer or change the game's main entry point.

## Asset contract
The runtime expects the atlas at:
`assets/culogordo_atlas_4x4.png`

- RGBA PNG, 1024 × 1024 pixels
- 4 columns × 4 rows
- Cell size: 256 × 256 pixels
- Transparent background

The atlas must be copied into that path before enabling the runtime. The generated ZIP delivery contains the atlas and 16 individual transparent PNG poses.

## Frame map
| Atlas index | Row / column | Intended use |
|---:|---|---|
| 0–3 | row 0 | Front-facing expressions / idle variants |
| 4–7 | row 1 | Left-facing walk pose variations |
| 8–11 | row 2 | Right-facing walk pose variations |
| 12 | row 3, col 0 | Sleep |
| 13 | row 3, col 1 | Groom |
| 14 | row 3, col 2 | Pounce / crouch |
| 15 | row 3, col 3 | Jump |

## API
Load `culogordo-cat-sprites.js` after the canvas exists.

```js
const cat = new CuloGordoSprite({
  src: 'assets/culogordo_atlas_4x4.png',
  onLoad: () => console.log('CuloGordo sprites ready')
});

function frame(deltaMs) {
  cat.update(deltaMs);
  cat.draw(ctx, catX, catY, 96, 96);
  requestAnimationFrame(loop);
}

cat.setAction('walk-right');
cat.setAction('sleep');
```

Supported actions: `idle`, `walk-left`, `walk-right`, `sleep`, `groom`, `pounce`, `jump`.

## Integration safety
- Runtime is opt-in; no automatic renderer replacement.
- Do not merge this branch into `main` as part of asset preparation.
- First test on a separate preview page, then integrate only after comparing against the original cat photos.
- The extracted poses are concept art, not final hand-cleaned pixel animation. Walk frames are pose variations and require a proper continuous cycle before production use.
- Confirm the final atlas asset is present at the expected path before loading the runtime.
