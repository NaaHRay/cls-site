Add the Poster Tunnel to my Next.js site using the files in this folder.

- Install `three` and `@types/three`.
- Copy `components/PosterTunnel.tsx` into my components folder, and fix the import alias if my project doesn't use `@/`.
- Copy `public/tunnel/atlas0.jpg`, `atlas1.jpg` and `atlas2.jpg` into `public/tunnel/`.
- Create a route at `/tunnel` that renders `<PosterTunnel />` full screen.
- Load Handlee and Antic Slab with `next/font/google` and apply them to the tunnel's labels.
- If I use Lenis, keep the `data-lenis-prevent` attribute on the wrapper.
- Don't change the shaders or the tunnel math. The output should match the standalone/index.html preview exactly.
- Run the dev server, open `/tunnel`, and check the console for errors.
