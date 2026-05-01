import sql from "../config/database.config.js";
import { buildDateFilter } from "../services/commonFilter.service.js";
import ApiResponse from "../utilis/apiResponse.js";
import { Request, Response } from "express";
import { validateFields } from "../utilis/validateFields.js";
import { sendMail } from "../services/mail.service/service/mail.service.js";

import {
  buildCandidateRejectedTemplate,
  buildCandidateSelectedTemplate,
  buildGeneralEmployeeNotificationTemplate,
  buildInterviewInvitationTemplate,
  buildJoiningInstructionsTemplate,
  buildNextRoundInvitationTemplate,
  buildOfferLetterTemplate,
} from "../services/mail.service/builders/index.js";

import {
  mail_constant_keys,
} from "../services/mail.service/constants/templateKeys.js";

export const getAnnouncements = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const userRoleRes = await sql`
      SELECT r.name AS role
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ${userId}
    `;

    const role = userRoleRes[0]?.role?.toLowerCase();

    let announcements;

    if (role === "hr") {
      announcements = await sql`
        SELECT *
        FROM announcements
        WHERE is_active = TRUE
        ORDER BY created_at DESC
      `;
    } 

    else {
      announcements = await sql`
        SELECT *
        FROM announcements
        WHERE is_active = TRUE
        AND (
          target_role IS NULL
          OR LOWER(target_role) = 'all'
          OR LOWER(target_role) = ${role}
        )
        ORDER BY created_at DESC
      `;
    }

    return ApiResponse.success(res, "Announcements fetched", {
      announcements
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const getDepartments = async (req: Request, res: Response) => {

  try {

    const departments = await sql`SELECT * FROM departments `

    if (departments.length === 0) {
      return ApiResponse.error(res, "Departments data not fetched .", 400)
    }

    return ApiResponse.success(res, "All departments", { data: departments }, 200)

  } catch (error) {
    return ApiResponse.error(res, "Server error.", 500)
  }
}

export const getAllLeavesForHR = async (req: Request, res: Response) => {
  try {

    const result = await sql`
  SELECT 
    l.leave_id, l.employee_id,

    e.first_name, e.last_name, e.profile_image,

    u.user_id, u.is_attendance_required,

    r.name AS role,

    l.start_date, l.end_date,l.status,

    lt.name AS leave_type

  FROM leaves l

  LEFT JOIN employees e 
    ON e.employee_id = l.employee_id

  LEFT JOIN users u 
    ON u.employee_id = l.employee_id

  LEFT JOIN roles r 
    ON r.role_id = u.role_id

  LEFT JOIN leave_types lt 
    ON lt.leave_type_id = l.leave_type_id

  WHERE l.status = 'approved'

  ORDER BY e.first_name NULLS LAST, l.start_date
`
    const employeesMap = new Map()

    result.forEach((row: any) => {
      if (!employeesMap.has(row.employee_id)) {
        employeesMap.set(row.employee_id, {
          id: String(row.employee_id),
          name: `${row.first_name} ${row.last_name}`,
          profile_img: String(row.profile_image),
          role: row.role || "Employee",
        })
      }
    })

    const employees = Array.from(employeesMap.values())

    const leaves = result.map((row: any) => ({
      id: String(row.leave_id),
      employeeId: String(row.employee_id),
      startDate: row.start_date,
      endDate: row.end_date,
      type: row.leave_type.toLowerCase(),
    }))

    return ApiResponse.success(
      res,
      "HR leaves fetched",
      { employees, leaves },
      200
    )

  } catch (error) {
    console.error(error)
    return ApiResponse.error(res, "Server error", 500)
  }
}

export const getAllEmployees = async (req: Request, res: Response) => {

  const access_id = req.user?.user_id;

  if (!access_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  try {

    const userData = await sql`
      SELECT r.name AS role
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ${access_id}
      LIMIT 1
    `;

    const role = userData[0]?.role;

    if (!role) {
      return ApiResponse.error(res, "Role not found", 403);
    }

    let roleFilter = sql``;

    if (role === "hr") {
      roleFilter = sql`
        WHERE r.name NOT IN ('admin', 'super_admin', 'hr')
      `;
    }

    if (role !== "admin" && role !== "super_admin" && role !== "hr") {
      return ApiResponse.error(res, "Unauthorized", 403);
    }

    const employees = await sql`
      SELECT 
        e.employee_id, e.first_name, e.last_name, e.email,
        e.phone, e.job_title, e.salary, e.status, e.profile_image,
        e.date_of_birth, e.hire_date,

        d.name AS department_name,
        r.name AS role_name

      FROM employees e

      LEFT JOIN departments d 
        ON e.department_id = d.department_id

      LEFT JOIN users u 
        ON e.employee_id = u.employee_id

      LEFT JOIN roles r 
        ON u.role_id = r.role_id

      ${roleFilter}

      ORDER BY e.employee_id DESC
    `;

    return ApiResponse.success(res, "Employees fetched successfully", employees);

  } catch (error: any) {
    return ApiResponse.error(
      res,
      error.message || "Failed to fetch employees",
      500
    );
  }
};

export const getAllEmployeesAttendance = async (req: Request, res: Response) => {
  const access_id = req.user?.user_id;

  if (!access_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  try {
    const { employee_id, filter, from, to } = req.query;

    const userData = await sql`
      SELECT r.name AS role
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ${access_id}
      LIMIT 1
    `;

    const role = userData[0]?.role;

    if (!["admin", "super_admin", "hr"].includes(role)) {
      return ApiResponse.error(res, "Unauthorized", 403);
    }

    let baseFilter = sql`WHERE 1=1`;

    if (employee_id) {
      baseFilter = sql`${baseFilter} AND a.employee_id = ${employee_id}`;
    }

    const dateFilter = buildDateFilter(
      filter as string,
      from as string,
      to as string,
      "check_in"
    );

    let roleFilter;

    if (role === "super_admin") {
      roleFilter = sql``;
    }
    else if (role === "admin") {
      roleFilter = sql`
    AND LOWER(r.name) NOT IN ('admin','super_admin')
  `;
    }
    else if (role === "hr") {
      roleFilter = sql`
    AND LOWER(r.name) = 'employee'
  `;
    }

    const attendance = await sql`
      SELECT 
        a.employee_id,
        e.first_name,  e.last_name,
        a.check_in, a.check_out, a.status

      FROM attendance a

      LEFT JOIN employees e
        ON a.employee_id = e.employee_id

      LEFT JOIN users u
        ON u.employee_id = a.employee_id

      LEFT JOIN roles r
        ON r.role_id = u.role_id

      ${baseFilter}
      ${dateFilter}
      ${roleFilter}

      ORDER BY a.check_in DESC
    `;

    const summary = await sql`
      SELECT 
        a.status,
        COUNT(*) as count

      FROM attendance a

      LEFT JOIN users u
        ON u.employee_id = a.employee_id

      LEFT JOIN roles r
        ON r.role_id = u.role_id

      ${baseFilter}
      ${dateFilter}
      ${roleFilter}

      GROUP BY a.status
    `;

    const trend = await sql`
      SELECT 
        DATE(a.check_in) as date,

        COUNT(*) FILTER (WHERE a.status = 'present') as present,
        COUNT(*) as total

      FROM attendance a

      LEFT JOIN users u
        ON u.employee_id = a.employee_id

      LEFT JOIN roles r
        ON r.role_id = u.role_id

      ${baseFilter}
      ${dateFilter}
      ${roleFilter}

      GROUP BY DATE(a.check_in)
      ORDER BY DATE(a.check_in) ASC
    `;

    return ApiResponse.success(res, "Attendance fetched", {
      attendance,
      summary,
      trend
    });

  } catch (error: any) {
    console.error(error);
    return ApiResponse.error(
      res,
      error.message || "Failed to fetch attendance",
      500
    );
  }
};

export const getCompanyPolicies = async (req : Request, res : Response) =>{
   const Access_id = req.user?.user_id;

    if (!Access_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

    try {
      
      const policies = await sql
      `SELECT  
      policy_id, policy_key, policy_value, description, is_active, created_at AS publised_at
       FROM policies`;

       return ApiResponse.success(res, "All policies", policies, 200)

    } catch (error) {
      return ApiResponse.error(res, "Internal server error .", 500)
    }
}

export const getEmployeeDailyTask = async (req: Request, res: Response) => {
  const manager_id = req.user?.user_id;

  if (!manager_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  try {

    const body = validateFields(req.query, ["filter", "from", "to"])
    const condition = buildDateFilter(body.data?.filter || "today", body.data?.from, body.data?.to, "task_date");

    const tasks = await sql`
      SELECT 
        et.task_id, et.employee_id, et.project_name,
        et.task_title, et.description, et.task_date,
        e.first_name, e.last_name, e.email
      FROM employee_tasks et
      JOIN employees e 
        ON et.employee_id = e.employee_id
      WHERE 1=1
      ${condition}
      ORDER BY et.task_date DESC
    `;

    return ApiResponse.success(res, "Tasks fetched successfully", tasks, 200);

  } catch (error: any) {
    console.error("getEmployeeDailyTask error:", error);
    return ApiResponse.error(res, "Failed to fetch tasks", 500);
  }
};


export const handleMail = async (
  req: Request,
  res: Response
) => {

  try {

    const Access_id = req.user?.user_id;

    if (!Access_id) {
      return ApiResponse.error(
        res,
        "Access denied",
        401
      );
    }

    const {
      template_key,

      to,

      interview_id,

      attachments = [],

      // optional dynamic payload
      payload = {},
    } = req.body;



    if (!template_key || !to) {
      return ApiResponse.error(
        res,
        "template_key and to are required",
        400
      );
    }



    let html = "";

    let subject = "";



    // =========================================
    // INTERVIEW INVITATION
    // =========================================

    if (
      template_key ===
      mail_constant_keys.INTERVIEW_INVITATION
    ) {

      if (!interview_id) {
        return ApiResponse.error(
          res,
          "interview_id required",
          400
        );
      }

      const interview = await sql`
        SELECT
          i.*,
          j.title AS job_title,
          e.first_name,
          e.last_name
        FROM interviews i

        LEFT JOIN jobs j
        ON i.job_id = j.job_id

        LEFT JOIN employees e
        ON i.interviewer_id = e.employee_id

        WHERE i.interview_id = ${interview_id}
      `;

      if (interview.length === 0) {
        return ApiResponse.error(
          res,
          "Interview not found",
          404
        );
      }

      const data = interview[0];

      subject = `Interview Invitation - ${data.job_title}`;

      html = buildInterviewInvitationTemplate({
        company_logo: payload.company_logo,

        candidate_name: data.candidate_name,

        company_name: payload.company_name,

        job_title: data.job_title,

        interview_date: String(data.scheduled_at),

        interview_mode: data.interview_mode,

        interviewer_name:
          `${data.first_name} ${data.last_name}`,

        duration: payload.duration,

        confirmation_link:
          payload.confirmation_link,
      });
    }



    // =========================================
    // CANDIDATE SELECTED
    // =========================================

    else if (
      template_key ===
      mail_constant_keys.CANDIDATE_SELECTED
    ) {

      const interview = await sql`
        SELECT
          i.*,
          j.title AS job_title
        FROM interviews i

        LEFT JOIN jobs j
        ON i.job_id = j.job_id

        WHERE i.interview_id = ${interview_id}
      `;

      if (interview.length === 0) {
        return ApiResponse.error(
          res,
          "Interview not found",
          404
        );
      }

      const data = interview[0];

      subject =
        `Congratulations - ${data.job_title}`;

      html = buildCandidateSelectedTemplate({
        company_logo: payload.company_logo,

        candidate_name: data.candidate_name,

        company_name: payload.company_name,

        job_title: data.job_title,

        offer_link: payload.offer_link,
      });
    }



    // =========================================
    // CANDIDATE REJECTED
    // =========================================

    else if (
      template_key ===
      mail_constant_keys.CANDIDATE_REJECTION
    ) {

      const interview = await sql`
        SELECT
          i.*,
          j.title AS job_title
        FROM interviews i

        LEFT JOIN jobs j
        ON i.job_id = j.job_id

        WHERE i.interview_id = ${interview_id}
      `;

      if (interview.length === 0) {
        return ApiResponse.error(
          res,
          "Interview not found",
          404
        );
      }

      const data = interview[0];

      subject =
        `Application Update - ${data.job_title}`;

      html = buildCandidateRejectedTemplate({
        company_logo: payload.company_logo,

        candidate_name: data.candidate_name,

        company_name: payload.company_name,

        job_title: data.job_title,
      });
    }



    // =========================================
    // NEXT ROUND
    // =========================================

    else if (
      template_key ===
      mail_constant_keys.NEXT_ROUND_INVITATION
    ) {

      const interview = await sql`
        SELECT
          i.*,
          j.title AS job_title,
          e.first_name,
          e.last_name
        FROM interviews i

        LEFT JOIN jobs j
        ON i.job_id = j.job_id

        LEFT JOIN employees e
        ON i.interviewer_id = e.employee_id

        WHERE i.interview_id = ${interview_id}
      `;

      if (interview.length === 0) {
        return ApiResponse.error(
          res,
          "Interview not found",
          404
        );
      }

      const data = interview[0];

      subject =
        `Next Interview Round - ${data.job_title}`;

      html =
        buildNextRoundInvitationTemplate({

          company_logo: payload.company_logo,

          candidate_name:
            data.candidate_name,

          company_name:
            payload.company_name,

          job_title:
            data.job_title,

          interview_date:
            String(data.scheduled_at),

          interview_mode:
            data.interview_mode,

          interviewer_name:
            `${data.first_name} ${data.last_name}`,

          meeting_link:
            payload.meeting_link,
        });
    }



    // =========================================
    // OFFER LETTER
    // =========================================

    else if (
      template_key ===
      mail_constant_keys.OFFER_LETTER
    ) {

      subject = "Offer Letter";

      html = buildOfferLetterTemplate({

        company_logo:
          payload.company_logo,

        candidate_name:
          payload.candidate_name,

        company_name:
          payload.company_name,

        job_title:
          payload.job_title,

        department:
          payload.department,

        joining_date:
          payload.joining_date,

        work_location:
          payload.work_location,

        salary_package:
          payload.salary_package,

        offer_letter_link:
          payload.offer_letter_link,

        acceptance_deadline:
          payload.acceptance_deadline,
      });
    }



    // =========================================
    // JOINING INSTRUCTIONS
    // =========================================

    else if (
      template_key ===
      mail_constant_keys.JOINING_INSTRUCTIONS
    ) {

      subject = "Joining Instructions";

      html =
        buildJoiningInstructionsTemplate({

          company_logo:
            payload.company_logo,

          company_name:
            payload.company_name,

          employee_name:
            payload.employee_name,

          job_title:
            payload.job_title,

          joining_date:
            payload.joining_date,

          reporting_time:
            payload.reporting_time,

          office_location:
            payload.office_location,

          reporting_manager:
            payload.reporting_manager,

          required_documents:
            payload.required_documents,

          onboarding_link:
            payload.onboarding_link,
        });
    }



    // =========================================
    // GENERAL MAIL
    // =========================================

    else if (
      template_key ===
      mail_constant_keys
        .GENERAL_EMPLOYEE_NOTIFICATION
    ) {

      subject = payload.email_title;

      html =
        buildGeneralEmployeeNotificationTemplate({

          company_logo:
            payload.company_logo,

          email_category:
            payload.email_category,

          email_title:
            payload.email_title,

          employee_name:
            payload.employee_name,

          intro_message:
            payload.intro_message,

          section_title:
            payload.section_title,

          main_message:
            payload.main_message,

          button_link:
            payload.button_link,

          button_text:
            payload.button_text,

          company_name:
            payload.company_name,
        });
    }



    else {

      return ApiResponse.error(
        res,
        "Invalid template key",
        400
      );
    }



    // =========================================
    // SEND MAIL
    // =========================================

    await sendMail({
      to,
      subject,
      html,
      attachments,
    });



    return ApiResponse.success(
      res,
      "Mail sent successfully",
      {},
      200
    );

  } catch (error) {

    console.log(error);

    return ApiResponse.error(
      res,
      "Internal server error",
      500
    );
  }
};
