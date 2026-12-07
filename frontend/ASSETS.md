# Visual assets to generate for Suveetu

Higgsfield was connected to this session, but only with read/catalogue tools (models, credits,
history, import). It has no image- or video-generation tool, so no assets were generated.
The redesign works without them: the lighting is CSS. Drop files into `public/assets/`
and they are picked up as described.

Art direction: black, charcoal, deep purple, lavender. Soft directional light, film grain,
no stock photography, no neon, no text or logos baked into the image, no people's faces.

| File | Size | Used by | Notes |
|------|------|---------|-------|
| `public/assets/hero-bg.webp` | 2400x1400, under 250 KB | Homepage background (`Atmosphere.jsx`, picked up automatically) | Dark cinematic space, violet light entering from the top right, lots of empty dark area on the left where the headline sits. |
| `public/assets/og-cover.jpg` | 1200x630, under 150 KB | Social share image (add `og:image` to `index.html`) | Abstract purple/charcoal composition, centre kept clear for the wordmark. |
| `public/assets/hero-loop.mp4` (optional) | 1920x1080, 6-8 s loop, under 2 MB | Not wired up yet | Slow drifting light on dark. Only worth adding if you want motion behind the hero. |

Export as WebP (quality 70-80) for the background; keep each file small so it does not delay
the first paint. Do not generate fake video thumbnails: real YouTube thumbnails come from your API.
