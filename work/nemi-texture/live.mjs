import { createServer } from 'vite'
import { createReadStream } from 'node:fs'
const server = await createServer({
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1', port: 5217, strictPort: true, hmr: false },
  plugins: [
    {
      name: 'nemi-preview',
      configureServer(s) {
        s.middlewares.use((req, res, next) => {
          if (req.url.split('?')[0] != '/assets/nemi-4k.glb') return next()
          res.setHeader('Content-Type', 'model/gltf-binary')
          res.setHeader('Cache-Control', 'no-store')
          createReadStream(new URL('result/Nemi.glb', import.meta.url)).pipe(res)
        })
      },
      transformIndexHtml(html) {
        return html.replace(
          '</body>',
          '<script type="module" src="/work/nemi-texture/inspect.js"></script></body>',
        )
      },
    },
  ],
})
await server.listen()
console.log(server.resolvedUrls.local[0] + '?mode=nemi')
