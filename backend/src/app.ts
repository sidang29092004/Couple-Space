import express from 'express'
import { errorMiddleware } from './middlewares/error.middleware.js'
import { notFoundMiddleware } from './middlewares/not-found.middleware.js'
import { apiRouter } from './routes/index.js'

const app = express()

app.disable('x-powered-by')
app.use(express.json({ limit: '8mb' }))
app.use('/api/v1', apiRouter)
app.use(notFoundMiddleware)
app.use(errorMiddleware)

export default app
