import { Request, Response } from "express";
import sql from "../../config/database.config.js";
import ApiResponse from "../../utilis/apiResponse.js";
import { validateFields } from "../../utilis/validateFields.js";
import { createAuditLog } from "../../utilis/audit.logs.js";
import cloudinary from "../../config/cloud.config.js";
import bcrypt from "bcryptjs";
import { 
  add_as_employee, 
  add_as_intern, 
  mapRole, 
  switch_position, 
  updateEmployeeDetails
} from "./hr.service.js";

//employees

export const addEmployee = async (req: Request, res: Response) => {
  try {
    const Access_id = req.user?.user_id;

    if (!Access_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

    const requiredFields = [
      "first_name", "last_name", "email", "phone", "password",
      "hire_date", "employee_type", "job_title", "department_id",
      "date_of_birth", "profile_image", "profile_public_key",
    ];


    if (req.body.employee_type === "EMPLOYEE") {
      requiredFields.push("salary");
    }

    if (req.body.employee_type === "INTERN") {

      requiredFields.push("internship_type");

      if (req.body.internship_type === "PAID") {
        requiredFields.push("stipend");
      }
    }

    const result = validateFields(req.body, requiredFields);

    if (result.error) {
      return ApiResponse.error(res, result.error, 400);
    }

    const data = result.data;

    if (data.employee_type === "EMPLOYEE") {
      data.stipend = null;
      data.internship_type = null;
    }

    if (
      data.employee_type === "INTERN" &&
      data.internship_type === "PAID" &&
      (!data.stipend || data.stipend <= 0)
    ) {
      return ApiResponse.error(
        res,
        "Valid stipend is required for paid interns",
        400
      );
    }

    const existing = await sql`
      SELECT employee_id
      FROM employees
      WHERE email = ${data.email}
    `;

    if (existing.length > 0) {
      return ApiResponse.error(res, "Email already exists", 400);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const employeeId = await add_as_employee(data, Access_id);

    let internId = null;

    if (data.employee_type === "INTERN") {
      internId = await add_as_intern(data, employeeId);
    }

    const role_id = await mapRole(data.employee_type, data.department_id)

    await sql`
      INSERT INTO users (
        employee_id, email, password_hash, role_id
      )
      VALUES (
        ${employeeId}, ${data.email}, ${hashedPassword}, ${role_id}
      )
    `;

    await sql`
      INSERT INTO leave_balances (
        employee_id, leave_type_id, remaining_days
      )
      SELECT
        ${employeeId}, leave_type_id, max_days_per_year
      FROM leave_types
    `;

    await createAuditLog(Access_id, "ADD_EMPLOYEE", "employee, intern, leave", employeeId);

    return ApiResponse.success(res,
      "Employee added successfully",
      {
        employee_id: employeeId,
        intern_id: internId,
      }
    );

  } catch (err: any) {

    console.error("ERROR:", err);
    console.error("STACK:", err.stack);

    return ApiResponse.error(res, err.message || "Server error.", 500);
  }
};

export const getAllRequests = async (req: Request, res: Response) => {
  try {
    const { type } = req.query;

    let requests;

    if (!type || type === "all") {

      requests = await sql`
        SELECT r.*, e.first_name, e.last_name
        FROM employee_requests r
        JOIN employees e ON r.employee_id = e.employee_id
        ORDER BY r.created_at DESC
      `;
    } else {

      requests = await sql`
        SELECT r.*, e.first_name, e.last_name
        FROM employee_requests r
        JOIN employees e ON r.employee_id = e.employee_id
        WHERE LOWER(r.type) = LOWER(${type})
        ORDER BY r.created_at DESC
      `;
    }

    return ApiResponse.success(res, "All requests fetched", { requests });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const updateRequestStatus = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { request_id } = req.params;

    if (!userId) {
      return ApiResponse.error(res, "Acess denied", 401)
    }

    const body = validateFields(req.body, ["status", "response"])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400)
    }

    const data = body.data

    const updated = await sql`
      UPDATE employee_requests
      SET 
        status = ${data.status},
        response = ${data.response || null},
        handled_by = ${userId},
        updated_at = CURRENT_TIMESTAMP
      WHERE request_id = ${request_id}
      RETURNING *
    `;

    await createAuditLog(userId, "UPDATED_EMPLOYEE_REQUEST", "employee_requests", Number(request_id))
    return ApiResponse.success(res, "Request updated", {
      request: updated[0]
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const getPendingLeaveRequests = async (req: Request, res: Response) => {
  try {

    const leaves = await sql`
      SELECT 
        l.leave_id, l.employee_id, l.start_date, l.end_date,
        l.total_days, l.reason, l.status, l.applied_at,
        e.first_name, e.last_name
      FROM leaves l
      JOIN employees e ON l.employee_id = e.employee_id
      WHERE l.status = 'pending'
      ORDER BY l.applied_at DESC
    `;

    return ApiResponse.success(res, "Pending leave requests fetched", {
      count: leaves.length,
      data: leaves
    });

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const updateLeaveStatus = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { leave_id } = req.params;
    const { status } = req.body;

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    if (!["approved", "rejected"].includes(status)) {
      return ApiResponse.error(res, "Invalid status", 400);
    }

    const leaveData = await sql`
      SELECT employee_id, leave_type_id, total_days, status
      FROM leaves
      WHERE leave_id = ${leave_id}
    `;

    if (leaveData.length === 0) {
      return ApiResponse.error(res, "Leave not found", 404);
    }

    const leave = leaveData[0];

    if (leave.status !== "pending") {
      return ApiResponse.error(res, "Leave already processed", 400);
    }

    if (status === "approved") {
      const balance = await sql`
        SELECT remaining_days
        FROM leave_balances
        WHERE employee_id = ${leave.employee_id}
        AND leave_type_id = ${leave.leave_type_id}
      `;

      if (
        balance.length === 0 ||
        balance[0].remaining_days < leave.total_days
      ) {
        return ApiResponse.error(res, "Insufficient leave balance", 400);
      }

      await sql`
        UPDATE leave_balances
        SET 
          remaining_days = remaining_days - ${leave.total_days},
          updated_at = CURRENT_TIMESTAMP
        WHERE employee_id = ${leave.employee_id}
        AND leave_type_id = ${leave.leave_type_id}
      `;
    }

    const updatedLeave = await sql`
      UPDATE leaves
      SET 
        status = ${status},
        approved_by = ${userId},
        approved_at = CURRENT_TIMESTAMP
      WHERE leave_id = ${leave_id}
      RETURNING *
    `;

    await createAuditLog(userId, "UPDATE_LEAVE_STATUS", "leaves", Number(leave_id));

    return ApiResponse.success(res, "Leave status updated", {
      leave: updatedLeave[0]
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

//hr 's tasks

export const getDashboardSummary = async (req: Request, res: Response) => {
  try {
    const [
      employeeRes,
      interviewRes,
      attendanceRes,
      requestRes
    ] = await Promise.all([

      sql`
        SELECT COUNT(*)::int AS total
        FROM employees
        WHERE job_title != 'Super Admin'
        AND job_title != 'Admin';
        `,

      sql`
        SELECT 
          COUNT(*) FILTER (WHERE status = 'scheduled')::int AS scheduled,
          COUNT(*) FILTER (WHERE status = 'completed')::int AS completed,
          COUNT(*)::int AS total
        FROM interviews
      `,

      sql`
          SELECT
            COUNT(DISTINCT e.employee_id)::int                                    AS total,
            COUNT(DISTINCT a.employee_id)::int                                    AS present,
            (COUNT(DISTINCT e.employee_id) - COUNT(DISTINCT a.employee_id))::int  AS absent
          FROM employees e
          LEFT JOIN users u     ON u.employee_id = e.employee_id
          LEFT JOIN roles r     ON r.role_id = u.role_id
          LEFT JOIN attendance a
          ON  a.employee_id = e.employee_id
          AND DATE(a.check_in) = CURRENT_DATE
          WHERE LOWER(r.name) NOT IN ('admin', 'super_admin')
        `,

      sql`
        SELECT COUNT(*)::int AS total
        FROM employee_requests
        WHERE status = 'pending'
      `
    ])

    return ApiResponse.success(res, "Dashboard summary", {
      employees: employeeRes[0]?.total || 0,

      interviews: {
        scheduled: interviewRes[0]?.scheduled || 0,
        completed: interviewRes[0]?.completed || 0,
        total: interviewRes[0]?.total || 0,
      },

      attendance: {
        present: attendanceRes[0]?.present || 0,
        absent: attendanceRes[0]?.absent || 0,
        total: attendanceRes[0]?.total || 0,
      },

      requests: requestRes[0]?.total || 0,
    }, 200)

  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Server error", 500)
  }
}

export const createAnnouncement = async (req: Request, res: Response) => {
  try {

    const userId = req.user?.user_id;
    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const body = validateFields(req.body, ["title", "message", "expires_at", "target_roles"])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }
    const data = body.data
    const result = await sql`
      INSERT INTO announcements (title, message, announced_by, expires_at, target_role)
      VALUES (${data.title}, ${data.message}, ${userId}, ${data.expires_at}, ${data.target_role})
      RETURNING *
    `;

    const announcementId = result[0].announcement_id;

    await createAuditLog(userId, "CREATE_ANNOUNCEMENT", "announcements", announcementId);

    return ApiResponse.success(res, "Announcement created", {
      announcement: result[0]
    });
  } catch (error: any) {
    return ApiResponse.error(res, "Server error .", 500);
  }
}

export const getBirthdays = async (req: Request, res: Response) => {
  try {
    const Access_id = req.user?.user_id;

    if (!Access_id) {
      return ApiResponse.error(res, "Access denied", 400)
    }

    const birthdays = await sql`
        SELECT employee_id, first_name, last_name, date_of_birth
        FROM employees
        WHERE 
        EXTRACT(DAY FROM date_of_birth) = EXTRACT(DAY FROM CURRENT_DATE)
        AND EXTRACT(MONTH FROM date_of_birth) = EXTRACT(MONTH FROM CURRENT_DATE)
    `;

    return ApiResponse.success(res, "Today's birthdays", {
      count: birthdays.length,
      birthdays
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
}

export const getapplicants = async (req: Request, res: Response) => {
  const Access_id = req.user?.user_id;

  if (!Access_id) {
    return ApiResponse.error(res, "Access denied", 400)
  }

  try {

    const applicants = await sql
      `SELECT
      application_id, application_type, full_name, email, phone,
      current_company, experience, expected_salary, notice_period,
       resume_url, cover_letter, created_at AS applied_at
       FROM job_applications` ;

    return ApiResponse.success(res, applicants, 200)

  } catch (error) {
    return ApiResponse.error(res, "Internal server error", 500)
  }
}

export const scheduleInterview = async (req: Request, res: Response) => {
  try {
    const body = validateFields(req.body, [
      "candidate_name", "job_id", "interview_type", "interview_mode",
      "interviewer_id", "scheduled_at", "status", "location", "candidate_email"
    ])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400)
    }

    const data = body.data

    const interview = await sql`
      INSERT INTO interviews (
        candidate_name,
        candidate_email,
        job_id,
        interview_type,
        interview_mode,
        interviewer_id,
        scheduled_at,
        status,
        location
      )
      VALUES (
        ${data.candidate_name},
        ${data.job_id},
        ${data.interview_type},
        ${data.interview_mode},
        ${data.interviewer_id},
        ${data.scheduled_at},
        ${data.status},
        ${data.location},
        ${data.candidate_email}
      )
      RETURNING interview_id
    `

    return ApiResponse.success(
      res,
      "Interview scheduled successfully",
      { interview_id: interview[0].interview_id },
      200
    )

  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Internal server error", 500)
  }
}

export const getAllInterviews = async (req: Request, res: Response) => {
  try {

    const interviews = await sql`
      SELECT 
        i.*,
        j.title AS job_title,
        e.first_name,
        e.last_name
      FROM interviews i
      LEFT JOIN jobs j ON i.job_id = j.job_id
      LEFT JOIN employees e ON i.interviewer_id = e.employee_id
      ORDER BY i.scheduled_at DESC
    `

    return ApiResponse.success(res, "All interviews", {
      interviews
    }, 200)

  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Server error", 500)
  }
}

export const finalizeInterview = async (req: Request, res: Response) => {
  try {
    const { interview_id } = req.params
    console.log(req.body)
    const body = validateFields(req.body, [
      "status",
      "started_at",
      "ended_at",
      "result",
      "feedback",
      "rating",
      "interview_mode"
    ])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400)
    }

    const data = body.data

    if (data.interview_mode === "Offline" && !req.body.location) {
      return ApiResponse.error(res, "Location required for offline interview", 400)
    }

    const updated = await sql`
      UPDATE interviews
      SET
        status = 'Completed',
        started_at = ${data.started_at},
        ended_at = ${data.ended_at},
        result = ${data.result},
        feedback = ${data.feedback},
        rating = ${data.rating},
        interview_mode = ${data.interview_mode},
        location = ${req.body.location || null},
        updated_at = CURRENT_TIMESTAMP
      WHERE interview_id = ${interview_id}
      AND status = 'scheduled'
      RETURNING *
    `

    if (updated.length === 0) {
      return ApiResponse.error(res, "Already finalized or not found", 400)
    }

    return ApiResponse.success(res, "Interview finalized", updated[0], 200)

  } catch (error) {
    console.log(error)
    return ApiResponse.error(res, "Server error", 500)
  }
}

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const body = validateFields(req.body, ["email"]);

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const data = body.data;

    const user = await sql`
      SELECT user_id, email
      FROM users
      WHERE email = ${data.email}
    `;

    if (user.length === 0) {
      return ApiResponse.error(res, "User not found.", 404);
    }

    const defaultPassword = "Bheema@123";

    const hashedPassword = await bcrypt.hash(defaultPassword, 10);

    await sql`
      UPDATE users
      SET password_hash = ${hashedPassword}
      WHERE email = ${data.email}
    `;

    return ApiResponse.success(
      res,
      "Password reset successfully.",
      {
        email: data.email,
        default_password: defaultPassword,
      }
    );

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  console.log(req.body)
  try {
    const { employee_id } = req.params;

    if (!employee_id) {
      return ApiResponse.error(res, "Select employee.", 400);
    }

    const { switch_to } = req.body;

    const requiredFields = [
      "switch_to", "email", "profile_image", "profile_public_key", "job_title", "department",
    ];

    if (switch_to === "PAID") {
      requiredFields.push("stipend");
    }

    if (switch_to === "FULL_TIME") {
      requiredFields.push("salary");
    }

    const { error, data } = validateFields(req.body, requiredFields);

    if (error) {
      return ApiResponse.error(res, error, 400);
    }

    const employee = await sql`
      SELECT 
        email, profile_image, job_title,
        department_id, salary, profile_public_key
      FROM employees
      WHERE employee_id = ${employee_id}
      LIMIT 1
    `;

    if (!employee.length) {
      return ApiResponse.error( res, "Employee is not active", 400 );
    }

    let result;
    let responseMessage = "";

    if (["PAID", "FULL_TIME"].includes(data.switch_to)) {
      result = await switch_position (
        data.switch_to,
        data.salary,
        employee_id
      );

      responseMessage = "Employee type";
    } else {
      result = await updateEmployeeDetails(
        data,
        employee_id,
        employee[0]
      );

      responseMessage = "Profile";
    }

    if (!result.success) {
      return ApiResponse.error( res, result.message, 400 );
    }

    return ApiResponse.success( res, `${responseMessage} updated successfully`, 200);

  } catch (error) {
    console.error("updateProfile error:", error);
    return ApiResponse.error( res, "Internal server error", 500);
  }
};


//Document

export const uploadEmployeeDocument = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;

    const result = validateFields(req.body, ["employee_id", "document_type", "file_public_key", "file_url"]);

    if (result.error) {
      return ApiResponse.error(res, result.error, 400);
    }

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const data = result.data;

    const employeeExists = await sql`
      SELECT employee_id 
      FROM employees 
      WHERE employee_id = ${data.employee_id}
    `;

    if (employeeExists.length === 0) {
      return ApiResponse.error(res, "Employee not found.", 404);
    }

    const document = await sql`
      INSERT INTO documents 
      (employee_id, file_url, file_public_key, document_type) 
      VALUES (${data.employee_id}, ${data.file_url}, ${data.file_public_key}, ${data.document_type})
      RETURNING document_id, employee_id, file_url, file_public_key, document_type, uploaded_at
    `;

    const documentId = document[0].document_id;

    await createAuditLog(userId, "UPLOAD_DOCUMENT", "documents", documentId);

    return ApiResponse.success(res, "Document uploaded successfully.", {
      document: document[0]
    });

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const removeEmployeeDocument = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { document_id } = req.params;

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    if (!document_id) {
      return ApiResponse.error(res, "Document ID is required", 400);
    }

    const docResult = await sql`
      SELECT document_id, file_public_key
      FROM documents
      WHERE document_id = ${document_id}
    `;

    if (docResult.length === 0) {
      return ApiResponse.error(res, "Document not found", 404);
    }

    const { file_public_key } = docResult[0];

    if (file_public_key) {
      await cloudinary.uploader.destroy(file_public_key, {
        resource_type: "raw",
      });
    }

    await sql`
      DELETE FROM documents
      WHERE document_id = ${document_id}
    `;

    await createAuditLog(userId, "DELETE_DOCUMENT", "documents", Number(document_id));

    return ApiResponse.success(res, "Document deleted successfully");

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
}

export const getDocumentByEmployeeId = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { employee_id } = req.params;

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    if (!employee_id) {
      return ApiResponse.error(res, "Employee ID is required", 400);
    }

    const documents = await sql`
      SELECT 
        d.document_id,
        d.file_url,
        d.file_public_key,
        d.uploaded_at,
        e.employee_id,
        e.first_name,
        e.phone
      FROM documents d
      JOIN employees e ON d.employee_id = e.employee_id
      WHERE d.employee_id = ${employee_id}
      ORDER BY d.uploaded_at DESC
    `;

    if (documents.length === 0) {
      return ApiResponse.success(res, "No documents found", []);
    }

    return ApiResponse.success(res, "Documents fetched successfully", documents);

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};