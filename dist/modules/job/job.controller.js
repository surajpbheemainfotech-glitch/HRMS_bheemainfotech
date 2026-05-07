"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyJob = exports.getSinglePublicJob = exports.getPublicJobs = exports.closeJobOpening = exports.getPostedJobs = exports.postJobs = void 0;
const index_js_1 = require("../mail/index.js");
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const postJobs = async (req, res) => {
    const Access_id = req.user?.user_id;
    if (!Access_id) {
        return index_js_1.ApiResponse.error(res, "Access denied", 400);
    }
    const body = (0, index_js_1.validateFields)(req.body, [
        "title", "department", "location", "employee_type", "work_mode",
        "experience_min", "experience_max", "salary_min", "salary_max",
        "description", "requirements", "responsibilities", "openings"
    ]);
    if (body.error) {
        return index_js_1.ApiResponse.error(res, body.error, 400);
    }
    try {
        const jobdata = body.data;
        const checkJob = await (0, database_config_js_1.default) `SELECT job_id FROM jobs WHERE title = ${jobdata.title}`;
        if (checkJob.length !== 0) {
            return index_js_1.ApiResponse.error(res, "Job already posted .", 400);
        }
        const job = await (0, database_config_js_1.default) `
       INSERT INTO jobs (
       title, department, location, employment_type, work_mode, experience_min,
        experience_max, salary_min, salary_max, description, requirements, 
        responsibilities, openings, posted_by
         )
       VALUES (
       ${jobdata.title}, ${jobdata.department}, ${jobdata.location},
        ${jobdata.employee_type}, ${jobdata.work_mode}, ${jobdata.experience_min}, 
        ${jobdata.experience_max}, ${jobdata.salary_min}, ${jobdata.salary_max},
         ${jobdata.description}, ${jobdata.requirements}, ${jobdata.responsibilities},
          ${jobdata.openings}, ${Access_id}
          ) RETURNING job_id`;
        await (0, index_js_1.createAuditLog)(Access_id, "POST_JOB", "jobs", job.job_id);
        return index_js_1.ApiResponse.success(res, "Job posted successfully .", { job }, 200);
    }
    catch (error) {
        console.log(error);
        return index_js_1.ApiResponse.error(res, "Internal server error", 500);
    }
};
exports.postJobs = postJobs;
const getPostedJobs = async (req, res) => {
    const Access_id = req.user?.user_id;
    if (!Access_id) {
        return index_js_1.ApiResponse.error(res, "Access denied", 400);
    }
    try {
        const jobs = await (0, database_config_js_1.default) `SELECT * FROM jobs  `;
        return index_js_1.ApiResponse.success(res, "Jobs", { jobs }, 200);
    }
    catch (error) {
        return index_js_1.ApiResponse.error(res, "Internal server error .", 500);
    }
};
exports.getPostedJobs = getPostedJobs;
const closeJobOpening = async (req, res) => {
    const Access_id = req.user?.user_id;
    if (!Access_id) {
        return index_js_1.ApiResponse.error(res, "Access denied", 400);
    }
    try {
        const job_id = req.params.job_id;
        if (!job_id) {
            return index_js_1.ApiResponse.error(res, "Invalid job .", 400);
        }
        const checkStatus = await (0, database_config_js_1.default) `SELECT status FRom jobs WHERE job_id = ${job_id}`;
        if (checkStatus[0].status !== "Open") {
            return index_js_1.ApiResponse.success(res, "Already closed", { job_id }, 304);
        }
        await (0, database_config_js_1.default) `UPDATE jobs SET status = 'closed' WHERE job_id = ${job_id}`;
        await (0, index_js_1.createAuditLog)(Access_id, "CLOSE_JOB_OPENINGS", "jobs", Number(job_id));
        return index_js_1.ApiResponse.success(res, "CLosed successfully", 200);
    }
    catch (error) {
        console.log(error);
        return index_js_1.ApiResponse.error(res, "Internal server error .", 500);
    }
};
exports.closeJobOpening = closeJobOpening;
const getPublicJobs = async (req, res) => {
    try {
        const jobs = await (0, database_config_js_1.default) `

      SELECT
        job_id, title, department, location, employment_type,
        experience_min, experience_max, openings, status

      FROM jobs
      ORDER BY created_at DESC
    `;
        return index_js_1.ApiResponse.success(res, "Jobs fetched successfully", jobs, 200);
    }
    catch (error) {
        console.error(error);
        return index_js_1.ApiResponse.error(res, "Internal server error", 500);
    }
};
exports.getPublicJobs = getPublicJobs;
const getSinglePublicJob = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const result = await (0, database_config_js_1.default) `
      SELECT *
      FROM jobs
      WHERE job_id = ${id}
      LIMIT 1
    `;
        return res.status(200).json({
            success: true,
            message: "Job fetched successfully",
            data: result[0] || null,
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            data: null,
        });
    }
};
exports.getSinglePublicJob = getSinglePublicJob;
const applyJob = async (req, res) => {
    const job_id = req.params.job_id;
    const body = (0, index_js_1.validateFields)(req.body, [
        "application_type", "full_name", "email", "phone", "current_company",
        "experience", "expected_salary", "notice_period", "resume_url", "cover_letter"
    ]);
    if (body.error) {
        return index_js_1.ApiResponse.error(res, body.error, 400);
    }
    try {
        const data = body.data;
        const application = await (0, database_config_js_1.default) `INSERT INTO job_applications (
    application_type, full_name, email, phone, current_company, experience,
     expected_salary, notice_period, resume_url, cover_letter, job_id
     ) VALUES (
      ${data.application_type},${data.full_name}, ${data.email}, ${data.phone},
       ${data.current_company}, ${data.experience}, ${data.expected_salary},
       ${data.notice_period}, ${data.resume_url}, ${data.cover_letter}, ${job_id}
       ) 
       RETURNING application_id`;
        return index_js_1.ApiResponse.success(res, "Applied successfully .", application, 200);
    }
    catch (error) {
        console.log(error);
        return index_js_1.ApiResponse.error(res, "Internal server error.", 500);
    }
};
exports.applyJob = applyJob;
