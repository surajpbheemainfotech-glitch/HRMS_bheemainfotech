import express from 'express'
import {
    addPolicy,
    addStaff,
    addTeamMembers,
    createTeam,
    getAllPayrolls,
    getAuditLogs,
    getTeams,
    removeStaff
} from './admin.controller.js'
import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'
import mailRouter from '../mail/mail.route.js'
import { runPayroll } from '../payroll/payroll.controller.js'


const adminRouter = express.Router()
adminRouter.use("/mail", mailRouter)
adminRouter.use(authorization, checkRole(["admin"]));

adminRouter.post("/add_staff", addStaff);
adminRouter.post("/create_team", createTeam);
adminRouter.post("/add_team_member/:team_id", addTeamMembers);
adminRouter.post("/add_policy", addPolicy)
adminRouter.post("/generate_payroll", runPayroll)

adminRouter.get("/logs", getAuditLogs)
adminRouter.get("/get_teams", getTeams)
adminRouter.get("/get_payroll", getAllPayrolls)

adminRouter.delete("/remove_staff/:employee_id", removeStaff);



export default adminRouter