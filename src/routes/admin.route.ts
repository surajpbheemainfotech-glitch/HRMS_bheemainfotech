import express from 'express'
import {
    addStaff,
    addTeamMembers,
    createTeam,
    getAllEmployees,
    getEmployeeDailyTask,
    removeStaff
} from '../controller/admin.controller.js'
import { authorization } from '../middlewares/auth.middleware.js'
import { checkRole } from '../middlewares/checkrole.middleware.js'
import { getDepartments } from '../controller/public.controller.js'


const adminRouter = express.Router()

adminRouter.post(
    "/add_staff",
    authorization, checkRole("admin"),
    addStaff
)

adminRouter.post(
    "/create_team",
    authorization, checkRole("admin"),
    createTeam
)

adminRouter.post(
    "/add_team_member/:team_id",
    authorization, checkRole("admin"),
    addTeamMembers
)

adminRouter.get(
    "/departments", getDepartments
)

adminRouter.get(
    "/employees",
    authorization, checkRole("admin"),
    getAllEmployees
)

adminRouter.get(
    "/tasks",
    authorization, checkRole("admin"),
    getEmployeeDailyTask
)

adminRouter.delete(
    "/remove_staff/:employee_id",
    authorization, checkRole("admin"),
    removeStaff
)

export default adminRouter