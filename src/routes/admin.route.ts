import express from 'express'
import {
    addPolicy,
    addStaff,
    addTeamMembers,
    createTeam,
    getEmployeeDailyTask,
    removeStaff
} from '../controller/admin.controller.js'
import { authorization } from '../middlewares/auth.middleware.js'
import { checkRole } from '../middlewares/checkrole.middleware.js'


const adminRouter = express.Router()

adminRouter.use(authorization, checkRole(["admin"]));

adminRouter.post("/add_staff", addStaff);
adminRouter.post("/create_team", createTeam);
adminRouter.post("/add_team_member/:team_id", addTeamMembers);
adminRouter.post("/add_policy", addPolicy)

adminRouter.get("/tasks", getEmployeeDailyTask);

adminRouter.delete("/remove_staff/:employee_id", removeStaff);



export default adminRouter