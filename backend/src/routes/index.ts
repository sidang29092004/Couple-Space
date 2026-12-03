import { Router } from 'express'
import { authRouter } from './auth.routes.js'
import { bucketListRouter } from './bucket-list.routes.js'
import { couplesRouter } from './couples.routes.js'
import { datesRouter } from './dates.routes.js'
import { fundRouter } from './fund.routes.js'
import { funRouter } from './fun.routes.js'
import { healthRouter } from './health.routes.js'
import { loveCareRouter } from './love-care.routes.js'
import { profileRouter } from './profile.routes.js'
import { sharedSpaceRouter } from './shared-space.routes.js'
import { statisticsRouter } from './statistics.routes.js'

const apiRouter = Router()

apiRouter.use(healthRouter)
apiRouter.use('/auth', authRouter)
apiRouter.use('/couples', couplesRouter)
apiRouter.use('/dates', datesRouter)
apiRouter.use('/funds', fundRouter)
apiRouter.use('/fun', funRouter)
apiRouter.use('/bucket-list', bucketListRouter)
apiRouter.use('/profile', profileRouter)
apiRouter.use('/statistics', statisticsRouter)
apiRouter.use('/love-care', loveCareRouter)
apiRouter.use('/', sharedSpaceRouter)

export { apiRouter }
