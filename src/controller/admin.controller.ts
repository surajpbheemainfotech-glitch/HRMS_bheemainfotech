import { Request, Response } from "express";
import { validateFields } from "../utilis/validateFields.js";
import ApiResponse from "../utilis/apiResponse.js";
import sql from "../config/database.config.js";
import bcrypt from "bcryptjs";
import { createAuditLog } from "../utilis/audit.logs.js";


export const addStaff = async (req: Request, res: Response) => {
  try {
    const manager_id = req.user?.user_id;
    const file = req.file;

    if (!manager_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

    if (!file) {
      return ApiResponse.error(res, "Avatar image is required.", 400);
    }

    const profile_image = file.path ;
    const profile_public_key = file.fieldname ;

    const result = validateFields(req.body,
      [
        "first_name", "last_name", "email", "phone", "password", "hire_date",
        "job_title", "department_id", "salary", "date_of_birth"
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
        ${data.job_title}, ${data.department_id}, ${data.salary}, ${manager_id}, ${profile_image}, ${profile_public_key}, ${data.date_of_birth}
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
        employee_id,
        email,
        password_hash,
        role_id
      )
      VALUES (
        ${employeeId},
        ${data.email},
        ${hashedPassword},
        ${role_id}
      )
    `;

    return ApiResponse.success(res, "Staff added successfully", {
      employee_id: employeeId
    });

  } catch (error: any) {
    return ApiResponse.error(res, error.message || "Server error.", 500);
  }
};

export const removeStaff = async (req: Request, res: Response) => {
  try {
    const { employee_id } = req.params;
    const userId = req.user?.user_id;

    if (!employee_id) {
      return ApiResponse.error(res, "Employee ID is required", 400);
    }

    const employee = await sql`
      SELECT employee_id, status
      FROM employees
      WHERE employee_id = ${employee_id}
    `;

    if (employee.length === 0) {
      return ApiResponse.error(res, "Employee not found", 404);
    }

    if (employee[0].status === "inactive") {
      return ApiResponse.error(res, "Employee already inactive", 400);
    }

    await sql`
      UPDATE users
      SET is_active = false
      WHERE employee_id = ${employee_id}
    `;

    await sql`
      UPDATE employees
      SET status = 'inactive'
      WHERE employee_id = ${employee_id}
    `;

    if (userId) {
      await createAuditLog(userId, "DEACTIVATE_STAFF", "employees", Number(employee_id));
    }

    return ApiResponse.success(res, "Staff deactivated successfully", {
      employee_id
    });

  } catch (error: any) {
    return ApiResponse.error(res, error.message || "Server error.", 500);
  }
};