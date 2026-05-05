import express from 'express'
import { 
    applyJob,
    closeJobOpening,
    deleteFile,
    getPostedJobs,
    getPublicJobs, 
    getSinglePublicJob, 
    postJobs
} from './job.controller.js';
import { checkRole } from '../../middlewares/checkrole.middleware.js';
import { authorization } from '../../middlewares/auth.middleware.js';

const jobRouter = express.Router()

jobRouter.get("/jobs", getPublicJobs)
jobRouter.get("/jobs/:id", getSinglePublicJob)
jobRouter.post("/apply/:job_id", applyJob)
jobRouter.delete("/remove_file", deleteFile)

jobRouter.use(authorization, checkRole(["hr", "admin"]))

jobRouter.post("/post_job", postJobs)
jobRouter.get("/get_posts", getPostedJobs)
jobRouter.patch("/close_post/:job_id", closeJobOpening)

export default jobRouter ;