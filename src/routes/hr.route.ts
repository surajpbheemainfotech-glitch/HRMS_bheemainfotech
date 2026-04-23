import express from 'express'
import { authorization } from '../middlewares/auth.middleware.js'
import { checkRole } from '../middlewares/checkrole.middleware.js'
import { createDocumentUpload } from '../middlewares/upload.middleware.js'
import {
    addEmployee,
    createAnnouncement,
    getAllRequests,
    getBirthdays,
    getPendingLeaveRequests,
    removeEmployeeDocument,
    updateLeaveStatus,
    updateRequestStatus,
    uploadEmployeeDocument
} from '../controller/hr.controller.js'

const hrRouter = express.Router()
const uploadDocs = createDocumentUpload("Employees_docs")

hrRouter.post(
    "/add_employee",
    authorization, checkRole("hr"),
    addEmployee
)

hrRouter.post(
    "/upload_docs",
    authorization, checkRole("hr"),
    uploadDocs.single("file"),
    uploadEmployeeDocument
);

hrRouter.post(
    "/post_anounce",
    authorization, checkRole("hr"),
    createAnnouncement
);

hrRouter.get(
    "/birthdays",
    authorization, checkRole("hr"),
    getBirthdays
)

hrRouter.get(
    "/get_leave_request",
    authorization, checkRole("hr"),
    getPendingLeaveRequests
)

hrRouter.get(
    "/emp_reqs",
    authorization, checkRole("hr"),
    getAllRequests
)

hrRouter.patch(
    "/update_leave_status/:leave_id",
    authorization, checkRole("hr"),
    updateLeaveStatus
)

hrRouter.patch(
    "/update_emp_request/:request_id",
    authorization, checkRole("hr"),
    updateRequestStatus
)

hrRouter.delete(
    "/remove_docs",
    authorization, checkRole("hr"),
    removeEmployeeDocument
);



export default hrRouter