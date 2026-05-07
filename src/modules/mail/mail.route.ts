import express from 'express'
import { sendMails } from './mail.controller.js'
import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'

const mailRouter = express.Router()
mailRouter.use(authorization, checkRole(["hr", "admin"]))

mailRouter.post("/send", sendMails)

export default mailRouter