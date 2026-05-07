"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const job_controller_js_1 = require("./job.controller.js");
const checkrole_middleware_js_1 = require("../../middlewares/checkrole.middleware.js");
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const jobRouter = express_1.default.Router();
jobRouter.get("/jobs", job_controller_js_1.getPublicJobs);
jobRouter.get("/jobs/:id", job_controller_js_1.getSinglePublicJob);
jobRouter.post("/apply/:job_id", job_controller_js_1.applyJob);
jobRouter.use(auth_middleware_js_1.authorization, (0, checkrole_middleware_js_1.checkRole)(["hr", "admin"]));
jobRouter.post("/post_job", job_controller_js_1.postJobs);
jobRouter.get("/get_posts", job_controller_js_1.getPostedJobs);
jobRouter.patch("/close_post/:job_id", job_controller_js_1.closeJobOpening);
exports.default = jobRouter;
