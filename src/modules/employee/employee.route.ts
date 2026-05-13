import express from 'express'
import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'
import {
    applyLeave,
    changePassword,
    checkLeaveStatus,
    createDailyTask,
    createRequest,
    getAttendance,
    getLeaveSummary,
    getTeamDetails
} from './employee.controller.js'


const employeeRouter = express.Router()
employeeRouter.use(authorization, checkRole(["employee","intern"]));


employeeRouter.post("/apply_leave",applyLeave)
employeeRouter.post("/daily_task",createDailyTask)
employeeRouter.post("/should_be", createRequest)
employeeRouter.post("/change_password", changePassword);

employeeRouter.get("/leave_status",checkLeaveStatus)
employeeRouter.get("/leave_summary",getLeaveSummary)
employeeRouter.get("/attendance",getAttendance)
employeeRouter.get("/my_team", getTeamDetails)

export default employeeRouter