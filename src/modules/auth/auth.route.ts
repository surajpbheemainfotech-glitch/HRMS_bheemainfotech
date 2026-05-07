import express from 'express'
import { 
    login,
     logout,
      refreshToken 
    } from './auth.controller.js'
import { authorization } from '../../middlewares/auth.middleware.js'

const authRouter = express.Router()

authRouter.post('/login', login)
authRouter.get("/refresh", refreshToken)
authRouter.post("/logout",authorization, logout)

export default authRouter