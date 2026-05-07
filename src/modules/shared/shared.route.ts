import express from 'express'
import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'

import {
    deleteFile,
    getAllEmployees,
    getAllEmployeesAttendance,
    getAllLeavesForHR,
    getAnnouncements,
    getCompanyPolicies,
    getDepartments,
    getEmployeeDailyTask,
} from './core.controller.js'




const sharedRouter = express.Router()
sharedRouter.use(authorization, checkRole(["admin", "hr", "employee", "intern"]))

sharedRouter.get("/employees", getAllEmployees);
sharedRouter.get("/departments", getDepartments);
sharedRouter.get("/leaves", getAllLeavesForHR);
sharedRouter.get("/attendance", getAllEmployeesAttendance)

sharedRouter.get("/announcements", getAnnouncements)
sharedRouter.get("/policies", getCompanyPolicies)
sharedRouter.get("/tasks", getEmployeeDailyTask);

sharedRouter.post("/remove_file", deleteFile)

export default sharedRouter