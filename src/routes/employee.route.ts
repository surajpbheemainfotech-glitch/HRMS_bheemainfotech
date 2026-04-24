import express from 'express'
import { authorization } from '../middlewares/auth.middleware.js'
import { checkRole } from '../middlewares/checkrole.middleware.js'
import {
    applyLeave,
    checkLeaveStatus,
    createDailyTask,
    createRequest,
    getAttendance,
    getLeaveSummary
} from '../controller/employee.controller.js'


const employeeRouter = express.Router()

employeeRouter.post(
    "/apply_leave",
    authorization, checkRole("employee"),
    applyLeave
)

employeeRouter.post(
    "/daily_task",
    authorization, checkRole("employee"),
    createDailyTask
)

employeeRouter.post(
    "/should_be",
    authorization, checkRole("employee"),
    createRequest
)

employeeRouter.get(
    "/leave_status",
    authorization, checkRole("employee"),
    checkLeaveStatus
)

employeeRouter.get(
    "/leave_summary",
    authorization, checkRole("employee"),
    getLeaveSummary
)

employeeRouter.get(
    "/attendance", 
    authorization, checkRole("employee"),
    getAttendance
)

export default employeeRouter