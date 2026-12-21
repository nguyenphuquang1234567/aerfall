import { output } from './paths.mjs'
import { createServer } from 'vite'
import { createReadStream } from 'node:fs'
// Only this local preview serves the reviewed model in both game modes.
const server = await createServer({
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1', port: 5239, strictPort: true, hmr: false },
  plugins: [
    {
      name: 'veyra-preview',
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (req.url.split('?')[0] !== '/assets/veyra.glb') return next()
          res.setHeader('Content-Type', 'model/gltf-binary')
          res.setHeader('Cache-Control', 'no-store')
          createReadStream(output + '/Veyra.glb')
            .on('error', next)
            .pipe(res)
        })
      },
    },
  ],
})
await server.listen()
for (const mode of ['veyra', 'vesperport']) console.log(server.resolvedUrls.local[0] + '?mode=' + mode)
