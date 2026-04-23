import express from 'express'
import { login } from '../controller/auth.controller.js'
import { registerSuperAdmin } from '../test/superAdmin.js'

const authRouter = express.Router()

authRouter.post('/login', login)
authRouter.post("/test", registerSuperAdmin)

export default authRouter