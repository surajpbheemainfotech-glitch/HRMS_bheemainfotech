import express from 'express'
import { runPayroll } from './payroll.controller.js'

const payrollRouter = express.Router()

payrollRouter.post("/test", runPayroll)

export default payrollRouter