import express from 'express'
import { 
    closeJobOpening,
    getPostedJobs,
    getPublicJobs, 
    getSinglePublicJob, 
    postJobs
} from './job.controller.js';
import authRouter from '../auth/auth.route.js';
import { checkRole } from '../../middlewares/checkrole.middleware.js';

const jobRouter = express.Router()

jobRouter.get("/jobs", getPublicJobs)
jobRouter.get("/jobs/:id", getSinglePublicJob)


jobRouter.use(authRouter, checkRole(["hr", "admin"]))

jobRouter.post("/post_job", postJobs)
jobRouter.get("/get_posts", getPostedJobs)
jobRouter.patch("/close_post/:job_id", closeJobOpening)

export default jobRouter ;