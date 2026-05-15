import express from 'express'
import { 
    changePassword,
    login,
     logout,
      refreshToken, 
      resetPassword
    } from './auth.controller.js'
import { authorization } from '../../middlewares/auth.middleware.js'

const authRouter = express.Router()


authRouter.get("/refresh", refreshToken)

authRouter.post('/login', login)
authRouter.post("/logout",authorization, logout)
authRouter.post("/change_password", changePassword);
authRouter.post("/reset_password", resetPassword);

export default authRouter