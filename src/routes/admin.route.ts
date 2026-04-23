import express from 'express'
import {
    addStaff,
    removeStaff
} from '../controller/admin.controller.js'
import { authorization } from '../middlewares/auth.middleware.js'
import { createImageUpload } from '../middlewares/upload.middleware.js'
import { checkRole } from '../middlewares/checkrole.middlware.js'


const adminRouter = express.Router()
const uploadProfile = createImageUpload("Profile_images")

adminRouter.post(
    "/add_staff",
    authorization, checkRole("admin"),
    uploadProfile.single("profile_image"),
    addStaff
)

adminRouter.delete(
    "/remove_staff/:employee_id",
    authorization, checkRole("admin"),
    removeStaff
)

export default adminRouter