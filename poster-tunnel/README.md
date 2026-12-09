# Poster Tunnel

An endless tunnel of your 209 posters. Move the cursor to steer, scroll to fly
forward or back, and hover a screen to pull it out of the wall.

## What's in this folder

- `components/PosterTunnel.tsx` is the React component for Next.js.
- `public/tunnel/atlas0.jpg`, `atlas1.jpg` and `atlas2.jpg` are all 209 posters packed into three texture sheets.
- `app/tunnel/page.tsx` is an example page that shows the tunnel at `/tunnel`.
- `standalone/` is a plain HTML version. Open `index.html` through any local server to preview it.

## Add it to your Next.js site

1. Run `npm i three` and `npm i -D @types/three`.
2. Copy `components/PosterTunnel.tsx` into your `components/` folder.
3. Copy the three atlas images into `public/tunnel/`.
4. Copy `app/tunnel/page.tsx`, or drop `<PosterTunnel />` into any page.
5. Optionally, load the Handlee and Antic Slab fonts with `next/font/google` so the labels match.

## Options

```tsx
<PosterTunnel
  fullscreen={false}       // fill its parent box instead of the whole screen
  captureScroll={true}     // the wheel steers the tunnel and does not scroll the page
  title="Keep going."
  subtitle="Move to steer. Scroll to fly forward or back."
  basePath="/tunnel/"      // where the atlas images live
/>
```

## Notes

- **Lenis:** the wrapper carries `data-lenis-prevent`, so smooth scroll ignores the wheel while you're inside the tunnel.
- **Section layout:** to use it as a section in a longer page, set `fullscreen={false}` and give the parent a height, such as `h-screen`. With `captureScroll` on, visitors can't scroll the page while the cursor is over the tunnel. Set it to `false` if the page must keep scrolling.
- **Three.js versions:** tested with Three.js 0.187 and React 18. It has no other dependencies.
- **Changing the posters:** the atlases are 2048 × 2048 grids of 12 × 8 tiles, each 170 × 255 px. If you change the posters, rebuild the atlases and set `posterCount`.
