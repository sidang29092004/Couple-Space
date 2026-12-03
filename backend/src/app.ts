import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { env } from './config/env.js'
import { errorMiddleware } from './middlewares/error.middleware.js'
import { notFoundMiddleware } from './middlewares/not-found.middleware.js'
import { apiRouter } from './routes/index.js'

const app = express()
const shouldServeFrontend =
  env.nodeEnv === 'production' || process.env.SERVE_FRONTEND === 'true'
const frontendDistDir = fileURLToPath(new URL('../../frontend/dist', import.meta.url))
const frontendIndexPath = path.join(frontendDistDir, 'index.html')

app.disable('x-powered-by')
if (env.nodeEnv === 'production') {
  app.set('trust proxy', 1)
}
app.use(express.json({ limit: '8mb' }))
app.use('/api/v1', apiRouter)

if (shouldServeFrontend && existsSync(frontendIndexPath)) {
  app.use(express.static(frontendDistDir, { index: false }))
  app.use((request, response, next) => {
    if (
      (request.method !== 'GET' && request.method !== 'HEAD') ||
      request.path.startsWith('/api') ||
      request.path.startsWith('/assets/')
    ) {
      next()
      return
    }
    response.sendFile(frontendIndexPath)
  })
}

app.use(notFoundMiddleware)
app.use(errorMiddleware)

export default app
