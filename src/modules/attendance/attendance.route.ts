import express from 'express'

import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'
import { 
    checkIn, checkOut, 
    getAllEmployeesAttendance, getTodayAttendanceStatus
 } from './attendance.controller.js'

const attendanceRouter = express.Router()

attendanceRouter.use(authorization, checkRole(["hr", "employee", "hr", "admin"]))

attendanceRouter.post("/check_in/:employee_id/session_in", checkIn)
attendanceRouter.post("/check_out/:employee_id/session_out", checkOut)

attendanceRouter.get("/", getAllEmployeesAttendance)
attendanceRouter.get("/status/:employee_id", getTodayAttendanceStatus)

export default attendanceRouter