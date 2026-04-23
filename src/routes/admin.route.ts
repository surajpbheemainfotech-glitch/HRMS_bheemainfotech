import express from 'express'
import {
    addStaff,
    addTeamMembers,
    createTeam,
    getAllEmployees,
    removeStaff
} from '../controller/admin.controller.js'
import { authorization } from '../middlewares/auth.middleware.js'
import { createImageUpload } from '../middlewares/upload.middleware.js'
import { checkRole } from '../middlewares/checkrole.middleware.js'
import { getDepartments } from '../controller/public.controller.js'


const adminRouter = express.Router()
const uploadProfile = createImageUpload("Profile_images")

adminRouter.post(
    "/add_staff",
    authorization, checkRole("admin"),
    uploadProfile.single("profile_image"),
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

adminRouter.delete(
    "/remove_staff/:employee_id",
    authorization, checkRole("admin"),
    removeStaff
)

export default adminRouter