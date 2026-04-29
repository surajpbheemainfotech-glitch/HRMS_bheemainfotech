import { Request, Response } from "express";
import sql from "../config/database.config.js";
import ApiResponse from "../utilis/apiResponse.js";
import { validateFields } from "../utilis/validateFields.js";
import { createAuditLog } from "../utilis/audit.logs.js";
import cloudinary from "../config/cloud.config.js";
import bcrypt from "bcryptjs";

//employees

export const addEmployee = async (req: Request, res: Response) => {
  try {
    const Access_id = req.user?.user_id;

    if (!Access_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

    const result = validateFields(req.body,
      [
        "first_name", "last_name", "email", "phone", "password", "hire_date",
        "job_title", "department_id", "salary", "date_of_birth", "profile_image", "profile_public_key"
      ]);

    if (result.error) {
      return ApiResponse.error(res, result.error, 400);
    }

    const data = result.data;

    const existing = await sql`
      SELECT employee_id FROM employees WHERE email = ${data.email}
    `;

    if (existing.length > 0) {
      return ApiResponse.error(res, "Email already exists", 400);
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const emp = await sql`
      INSERT INTO employees (
        first_name, last_name, email, phone, hire_date,
        job_title, department_id, salary, manager_id, profile_image, profile_public_key, date_of_birth
      )
      VALUES (
        ${data.first_name}, ${data.last_name}, ${data.email}, ${data.phone}, ${data.hire_date},
        ${data.job_title}, ${data.department_id}, ${data.salary}, ${Access_id}, ${data.profile_image},
         ${data.profile_public_key}, ${data.date_of_birth}
      )
      RETURNING employee_id
    `;

    const employeeId = emp[0].employee_id;

    const roleMap = await sql`
      SELECT role_id
      FROM department_roles
      WHERE department_id = ${data.department_id}
    `;

    if (roleMap.length === 0) {
      return ApiResponse.error(
        res,
        "No role mapped for this department",
        500
      );
    }

    const role_id = roleMap[0].role_id;

    await sql`
      INSERT INTO users (
        employee_id, email, password_hash, role_id
      )
      VALUES (
        ${employeeId}, ${data.email}, ${hashedPassword}, ${role_id}
      )
    `;

     await sql`
     INSERT INTO leave_balances (employee_id, leave_type_id, remaining_days)
     SELECT ${employeeId}, leave_type_id, max_days_per_year
     FROM leave_types
     `;

    return ApiResponse.success(res, "Staff added successfully", {
      employee_id: employeeId
    });


  } catch (err: any) {
    console.error("ERROR:", err);
console.error("STACK:", err.stack);
    return ApiResponse.error(res, err.message || "Server error.", 500);
  }
}

export const getAllRequests = async (req: Request, res: Response) => {
  try {
    const requests = await sql`
      SELECT r.*, e.first_name, e.last_name
      FROM employee_requests r
      JOIN employees e ON r.employee_id = e.employee_id
      ORDER BY r.created_at DESC
    `;

    return ApiResponse.success(res, "All requests fetched", { requests });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const updateRequestStatus = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { request_id } = req.params;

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

    return ApiResponse.success(res, "Request updated", {
      request: updated[0]
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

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
      INSERT INTO announcements (title, message, announced_by, expires_at, target_roles)
      VALUES (${data.title}, ${data.message}, ${userId}, ${data.expires_at}, ${data.target_roles})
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


//Document

export const uploadEmployeeDocument = async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const userId = req.user?.user_id;

    const result = validateFields(req.body, ["employee_id", "document_type"]);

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

    if (!file) {
      return ApiResponse.error(res, "File is required.", 400);
    }

    const file_url = file.path;
    const file_public_key = file.filename;

    const document = await sql`
      INSERT INTO documents 
      (employee_id, file_url, file_public_key, document_type) 
      VALUES (${data.employee_id}, ${file_url}, ${file_public_key}, ${data.document_type})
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