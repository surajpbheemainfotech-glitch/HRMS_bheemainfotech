import express from 'express'
import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'
import { createDocumentUpload} from '../../middlewares/upload.middleware.js'
import {
    addEmployee,
    createAnnouncement,
    finalizeInterview,
    getAllInterviews,
    getAllRequests,
    getapplicants,
    getBirthdays,
    getDashboardSummary,
    getDocumentByEmployeeId,
    getPendingLeaveRequests,
    removeEmployeeDocument,
    resetPassword,
    scheduleInterview,
    updateLeaveStatus,
    updateProfile,
    updateRequestStatus,
    uploadEmployeeDocument
} from './hr.controller.js'
import mailRouter from '../mail/mail.route.js'


const hrRouter = express.Router()

hrRouter.use(authorization, checkRole(["hr", "admin"]))
hrRouter.use("/mail", mailRouter)

const uploadDocs = createDocumentUpload("Employees_docs")

hrRouter.post("/add_employee",addEmployee)
hrRouter.post("/upload_docs", uploadDocs.single("file"), uploadEmployeeDocument);
hrRouter.post("/post_anounce",createAnnouncement);
hrRouter.post("/schedule_interviews", scheduleInterview)
hrRouter.post("/reset_password", resetPassword);

hrRouter.get("/dashboard-summary", getDashboardSummary)
hrRouter.get("/birthdays",getBirthdays)
hrRouter.get("/get_leave_request",getPendingLeaveRequests)
hrRouter.get("/emp_reqs",getAllRequests)
hrRouter.get("/interviews", getAllInterviews)
hrRouter.get("/applicants", getapplicants)
hrRouter.get("/get_docs/:employee_id/documents", getDocumentByEmployeeId)

hrRouter.patch("/update_leave_status/:leave_id",updateLeaveStatus)
hrRouter.patch("/update_emp_request/:request_id",updateRequestStatus)
hrRouter.patch("/interviews/:interview_id/finalize", finalizeInterview)
hrRouter.patch("/update/:employee_id/profile", updateProfile)

hrRouter.delete("/remove_docs",removeEmployeeDocument);



export default hrRouter