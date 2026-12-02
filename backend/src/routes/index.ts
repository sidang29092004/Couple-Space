import { Router } from 'express'
import { authRouter } from './auth.routes.js'
import { couplesRouter } from './couples.routes.js'
import { healthRouter } from './health.routes.js'
import { loveCareRouter } from './love-care.routes.js'
import { profileRouter } from './profile.routes.js'
import { sharedSpaceRouter } from './shared-space.routes.js'

const apiRouter = Router()

apiRouter.use(healthRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/couples', couplesRouter)
apiRouter.use('/profile', profileRouter)
apiRouter.use('/love-care', loveCareRouter)
apiRouter.use('/', sharedSpaceRouter)

export { apiRouter }
