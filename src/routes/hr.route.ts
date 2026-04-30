import express from 'express'
import { authorization } from '../middlewares/auth.middleware.js'
import { checkRole } from '../middlewares/checkrole.middleware.js'
import { createDocumentUpload, createImageUpload } from '../middlewares/upload.middleware.js'
import {
    addEmployee,
    closeJobOpening,
    createAnnouncement,
    finalizeInterview,
    getAllInterviews,
    getAllRequests,
    getBirthdays,
    getDashboardSummary,
    getPendingLeaveRequests,
    getPostedJobs,
    postJobs,
    removeEmployeeDocument,
    scheduleInterview,
    updateLeaveStatus,
    updateRequestStatus,
    uploadEmployeeDocument
} from '../controller/hr.controller.js'
console.log("route loaded")

const hrRouter = express.Router()
hrRouter.use(authorization, checkRole(["hr"]))
const uploadDocs = createDocumentUpload("Employees_docs")

hrRouter.post("/add_employee",addEmployee)
hrRouter.post("/upload_docs", uploadDocs.single("file"), uploadEmployeeDocument);
hrRouter.post("/post_anounce",createAnnouncement);
hrRouter.post("/post_job", postJobs)
hrRouter.post("/schedule_interviews", scheduleInterview)

hrRouter.get("/dashboard-summary", getDashboardSummary)
hrRouter.get("/birthdays",getBirthdays)
hrRouter.get("/get_leave_request",getPendingLeaveRequests)
hrRouter.get("/emp_reqs",getAllRequests)
hrRouter.get("/get_posts", getPostedJobs)
hrRouter.get("/interviews", getAllInterviews)

hrRouter.patch("/update_leave_status/:leave_id",updateLeaveStatus)
hrRouter.patch("/update_emp_request/:request_id",updateRequestStatus)
hrRouter.patch("/close_post/:job_id", closeJobOpening)
hrRouter.patch("/interviews/:interview_id/finalize", finalizeInterview)

hrRouter.delete("/remove_docs",removeEmployeeDocument);



export default hrRouter