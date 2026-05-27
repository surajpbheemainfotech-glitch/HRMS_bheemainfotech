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

    const jobs = await sql`SELECT * FROM jobs`;

    return ApiResponse.success(res, "Jobs", {jobs}, 200)
    
  } catch (error) {
    return ApiResponse.error(res, "Internal server error .", 500)
  }
}

export const updatePostedJob = async ( req: Request, res: Response ) => {
  const access_id = req.user?.user_id;
  const job_id = Number(req.params.job_id);

  if (!access_id) {
    return ApiResponse.error( res, "Access denied. Please login again.", 401 );
  }

  const body = validateFields(req.body, [
    "title", "department", "location", "employee_type",
    "work_mode", "experience_min", "experience_max",
    "salary_min", "salary_max", "description", "requirements", "responsibilities", "openings",
  ]);

  if (body.error) {
    return ApiResponse.error(res, body.error, 400);
  }

  try {

    const existingJob = await sql`
      SELECT
        job_id,  title, department, location,
        employment_type, work_mode, experience_min,
        experience_max, salary_min, salary_max, description,
        requirements, responsibilities, openings, posted_by
      FROM jobs
      WHERE job_id = ${job_id}
        `;

    if (existingJob.length === 0) {
      return ApiResponse.error( res, "Job not found", 404 );
    }

    const existingData = existingJob[0];
    const jobData = body.data;

    const updatedJob = await sql`
      UPDATE jobs SET
        title = ${jobData.title ?? existingData.title},
        department = ${ jobData.department ?? existingData.department },
        location = ${ jobData.location ?? existingData.location },
        employment_type = ${ jobData.employee_type ?? existingData.employment_type },
        work_mode = ${ jobData.work_mode ?? existingData.work_mode },
        experience_min = ${ jobData.experience_min ?? existingData.experience_min},
        experience_max = ${ jobData.experience_max ?? existingData.experience_max },
        salary_min = ${ jobData.salary_min ??  existingData.salary_min },
        salary_max = ${ jobData.salary_max ?? existingData.salary_max },
        description = ${ jobData.description ?? existingData.description},
        requirements = ${  jobData.requirements ?? existingData.requirements },
        responsibilities = ${ jobData.responsibilities ?? existingData.responsibilities },
        openings = ${  jobData.openings ?? existingData.openings},
        updated_at = CURRENT_TIMESTAMP
      WHERE job_id = ${job_id}
      RETURNING *
      `;

    return ApiResponse.success( res, "Job updated successfully", { job: updatedJob[0],} );

  } catch (error) {
    console.log(error);

    return ApiResponse.error( res, "Internal server error", 500 );
  }
};

export const deletePostedJobs = async (req : Request, res : Response) => {
  try {
    const Access_id = req.user?.user_id;
    const job_id = req.params.job_id

  if (!Access_id) {
    return ApiResponse.error(res, "Access denied", 400)
  }

  const checkJob = await sql`SELECT title FROM jobs WHERE job_id = ${job_id}`

  if(checkJob.length === 0){
    return ApiResponse.error(res, "Job moved or not available .", 400)
  }

  await sql`DELETE FROM jobs WHERE job_id = ${job_id}`
  await createAuditLog(Access_id, "POST_JOB", "jobs", Number(job_id))

  return ApiResponse.success(res, "Job post deleted successfully .", 200)
  } catch (error) {
    return ApiResponse.error(res, "Internal server error", 500)
  }
}

export const toggleJobOpeningStatus = async ( req: Request, res: Response ) => {

  const access_id = req.user?.user_id;

  if (!access_id) {
    return ApiResponse.error(
      res,
      "Access denied. Please login again.",
      401
    );
  }

  try {

    const job_id = Number(req.params.job_id);

    if (!job_id) {
      return ApiResponse.error( res, "Invalid job ID.", 400 );
    }

    const existingJob = await sql`
      SELECT
        job_id, status
      FROM jobs
      WHERE job_id = ${job_id}
    `;

    if (existingJob.length === 0) {
      return ApiResponse.error( res, "Job not found.", 404 );
    }

    const currentStatus = existingJob[0].status;
    const newStatus = currentStatus?.toLowerCase() === "open" ? "closed" : "open";

    const updatedJob = await sql`
      UPDATE jobs
      SET
        status = ${newStatus},
        updated_at = CURRENT_TIMESTAMP
      WHERE job_id = ${job_id}
      RETURNING job_id, status
    `;

    await createAuditLog( access_id,`JOB_STATUS_${newStatus.toUpperCase()}`,  "jobs", job_id);

    return ApiResponse.success(
      res,
      `Job ${newStatus} successfully.`,
      {
        job: updatedJob[0],
      }
    );

  } catch (error) {
    console.log(error);

    return ApiResponse.error( res, "Internal server error.", 500 );
  }
};

export const getPublicJobs = async (req: Request, res: Response) => {

  try {

     const jobs = await sql`

      SELECT
        job_id, title, department, location, employment_type,
        experience_min, experience_max, openings

      FROM jobs WHERE status = 'active'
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

