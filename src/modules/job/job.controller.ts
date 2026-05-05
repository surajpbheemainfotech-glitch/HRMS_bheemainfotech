import { Request, Response } from "express";
import { ApiResponse, createAuditLog, validateFields } from "../mail/index.js";
import sql from "../../config/database.config.js";
import cloudinary from "../../config/cloud.config.js";

export const postJobs = async (req: Request, res: Response) => {
  const Access_id = req.user?.user_id;

  if (!Access_id) {
    return ApiResponse.error(res, "Access denied", 400)
  }

  const body = validateFields(req.body, [
    "title", "department", "location", "employee_type", "work_mode",
    "experience_min", "experience_max", "salary_min", "salary_max",
    "description", "requirements", "responsibilities", "openings"
  ])

  if (body.error) {
    return ApiResponse.error(res, body.error, 400)
  }

  try {
    const jobdata = body.data

    const checkJob = await sql
      `SELECT job_id FROM jobs WHERE title = ${jobdata.title}`;

    if (checkJob.length !== 0) {
      return ApiResponse.error(res, "Job already posted .", 400)
    }

    const job = await sql`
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

    await createAuditLog(Access_id, "POST_JOB", "jobs", job.job_id)
    return ApiResponse.success(res, "Job posted successfully .", { job }, 200)

  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Internal server error", 500)
  }
}

export  const getPostedJobs = async (req :Request, res : Response) => {
   
  const Access_id = req.user?.user_id;

  if (!Access_id) {
    return ApiResponse.error(res, "Access denied", 400)
  }

  try {

    const jobs = await sql`SELECT * FROM jobs  `;

    return ApiResponse.success(res, "Jobs", {jobs}, 200)
    
  } catch (error) {
    return ApiResponse.error(res, "Internal server error .", 500)
  }
}

export const closeJobOpening = async (req :Request, res :Response) => {
 
  const Access_id = req.user?.user_id;

  if (!Access_id) {
    return ApiResponse.error(res, "Access denied", 400)
  }

  try {
    const job_id = req.params.job_id

    if (!job_id) {
    return ApiResponse.error(res, "Invalid job .", 400)
    }

    const checkStatus = await sql`SELECT status FRom jobs WHERE job_id = ${job_id}`;

     if(checkStatus[0].status !== "Open"){
      return ApiResponse.success(res, "Already closed", {job_id}, 304)
     }

     await sql`UPDATE jobs SET status = 'closed' WHERE job_id = ${job_id}` ;

     await createAuditLog(Access_id, "CLOSE_JOB_OPENINGS", "jobs", Number(job_id))
    return ApiResponse.success(res, "CLosed successfully", 200)
  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Internal server error .", 500)
  }
}

export const getPublicJobs = async (req: Request, res: Response) => {

  try {

     const jobs = await sql`

      SELECT
        job_id, title, department, location, employment_type,
        experience_min, experience_max, openings, status

      FROM jobs
      ORDER BY created_at DESC
    `;

    return ApiResponse.success(
      res,
      "Jobs fetched successfully",
      jobs,
      200
    );

  } catch (error) {

    console.error(error);
    return ApiResponse.error(res,"Internal server error",500);
  }
};

export const getSinglePublicJob = async ( req : Request,  res : Response ) => {

  try {
    const id = Number(req.params.id)

    const result = await sql`
      SELECT *
      FROM jobs
      WHERE job_id = ${id}
      LIMIT 1
    `;

    return res.status(200).json({
      success: true,
      message: "Job fetched successfully",
      data: result[0] || null,
    })

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      data: null,
    })
  }
}

export const applyJob = async (req :Request, res : Response) => {
  const job_id = req.params.job_id
  const body = validateFields(req.body,[
     "application_type", "full_name", "email", "phone", "current_company", 
      "experience", "expected_salary", "notice_period", "resume_url", "cover_letter"
    ])

    if(body.error){
      return ApiResponse.error(res, body.error, 400)
    }

  try {
    const data = body.data

    const application = await sql
    `INSERT INTO job_applications (
    application_type, full_name, email, phone, current_company, experience,
     expected_salary, notice_period, resume_url, cover_letter, job_id
     ) VALUES (
      ${data.application_type},${data.full_name}, ${data.email}, ${data.phone},
       ${data.current_company}, ${data.experience}, ${data.expected_salary},
       ${data.notice_period}, ${data.resume_url}, ${data.cover_letter}, ${job_id}
       ) 
       RETURNING application_id`;

       return ApiResponse.success(res, "Applied successfully .", application, 200)
    
  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Internal server error.", 500)
  }
}

export const deleteFile = async (req :Request, res : Response) => {
  try {
    const { public_id } = req.body;

    const result = await cloudinary.uploader.destroy(public_id);

   return ApiResponse.success(res,"cleaned", result, 200)
  } catch (error) {
    return ApiResponse.error(res, "Internal server error", 500)
  }
}