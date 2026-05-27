import express from 'express'
import { 
    applyJob,
    deletePostedJobs,
    getPostedJobs,
    getPublicJobs, 
    getSinglePublicJob, 
    postJobs,
    toggleJobOpeningStatus,
    updatePostedJob
} from './job.controller.js';
import { checkRole } from '../../middlewares/checkrole.middleware.js';
import { authorization } from '../../middlewares/auth.middleware.js';
import { getapplicants } from '../hr/hr.controller.js';

const jobRouter = express.Router()

jobRouter.get("/jobs", getPublicJobs)
jobRouter.get("/jobs/:id", getSinglePublicJob)
jobRouter.post("/apply/:job_id", applyJob)

jobRouter.use(authorization, checkRole(["hr", "admin"]))

jobRouter.post("/post_job", postJobs)

jobRouter.get("/get_posts", getPostedJobs)
jobRouter.get("/applicants", getapplicants)

jobRouter.patch("/update_post/:job_id", updatePostedJob)
jobRouter.patch("/toggle_status/:job_id", toggleJobOpeningStatus)

jobRouter.delete("/delete_post/:job_id", deletePostedJobs)

export default jobRouter ;