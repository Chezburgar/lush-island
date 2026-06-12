# Lush Island

A browser-based fly explorer over a large, lush tropical island. Built with Three.js — no build step required.

**Live:** [chezburgar.github.io/lush-island](https://chezburgar.github.io/lush-island) *(after GitHub Pages is enabled)*

## Fly controls

| Input | Action |
|-------|--------|
| Click | Lock mouse / start flying |
| WASD | Move |
| Space / Shift | Up / down |
| Scroll | Adjust fly speed |
| Ctrl | Sprint (2× speed) |
| Esc | Release mouse |

## Features

- ~840m island with procedural heightmap terrain
- Central lake, NE mountain peak, waterfall cliff
- 12,000+ grass tufts, wildflowers, oak & pine forests
- Stone ruins, wooden bridge, lakeside dock
- Animated water, sunset sky, volumetric-style clouds
- ACES tone mapping + bloom post-processing

## Local preview

```bash
npx serve -l 3000 .
```

Open http://localhost:3000

## Deploy

Push to `main` on GitHub with Pages enabled (root `/`).
