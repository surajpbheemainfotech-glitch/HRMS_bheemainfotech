import { Request, Response } from "express";
import { validateFields } from "../utilis/validateFields.js";
import ApiResponse from "../utilis/apiResponse.js";
import sql from "../config/database.config.js";
import bcrypt from "bcryptjs";
import { createAuditLog } from "../utilis/audit.logs.js";
import { buildDateFilter } from "../services/commonFilter.service.js";


export const addStaff = async (req: Request, res: Response) => {
  try {
    const manager_id = req.user?.user_id;

    if (!manager_id) {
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
        ${data.job_title}, ${data.department_id}, ${data.salary}, ${manager_id}, ${data.profile_image}, 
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

export const createTeam = async (req: Request, res: Response) => {
  try {
    const manager_id = req.user?.user_id;

    if (!manager_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

    const body = validateFields(req.body, [
      "team_name", "project_name", "team_lead_id", "description", "start_date", "end_date"
    ])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400)
    }

    const data = body.data

    const employee = await sql`
      SELECT employee_id, status
      FROM employees
      WHERE employee_id = ${data.team_lead_id}
      AND status = 'active'
    `;

    if (employee.length === 0) {
      return ApiResponse.error(res, "Employee not found", 404);
    }

   const team =  await sql
      `INSERT INTO teams (
    team_name, project_name, team_lead_id, description, start_date, end_date
    )
    VALUES(
    ${data.team_name}, ${data.project_name}, ${data.team_lead_id}, ${data.description}, ${data.start_date}, ${data.end_date}
    )
    RETURNING team_id`;

    return ApiResponse.success(res, "Team created successfully .", team[0], 200)

  } catch (error) {
    return ApiResponse.error(res, "Server error .", 500)
  }
}

export const addTeamMembers = async (req: Request, res: Response) => {
  try {
    const manager_id = req.user?.user_id;
    const { team_id } = req.params

    if (!manager_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

    const body = validateFields(req.body, ["employee_id", "role"])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400)
    }

    const data = body.data

    const employee = await sql`
      SELECT employee_id, status
      FROM employees
      WHERE employee_id = ${data.employee_id}
      AND status = 'active'
    `;

    if (employee.length === 0) {
      return ApiResponse.error(res, "Employee not found", 404);
    }

    await sql
      `INSERT INTO team_members 
    (team_id, employee_id, role) VALUES(
    ${team_id}, ${data.employee_id}, ${data.role}
    )
     RETURNING team_member_id `;

    return ApiResponse.success(res, "Team member added .", 200)

  } catch (error) {
    return ApiResponse.error(res, "Server error .", 500)
  }
}

export const getAllEmployees = async (req: Request, res: Response) => {

  const manager_id = req.user?.user_id;

  if (!manager_id) {
      return ApiResponse.error(res, "Access denied.", 400);
    }

  try {
    const employees = await sql`
       SELECT 
        e.employee_id, e.first_name, e.last_name, e.email,
        e.phone, e.job_title, e.salary, e.status, e.profile_image, e.date_of_birth, e.hire_date,

        d.name AS department_name, d.description AS department_description, d.is_active AS department_status,
        r.name AS role_name, r.description AS role_description, r.is_active AS role_status

      FROM employees e

      LEFT JOIN departments d 
       ON e.department_id = d.department_id

      LEFT JOIN users u 
       ON e.employee_id = u.employee_id

      LEFT JOIN roles r 
       ON u.role_id = r.role_id

      WHERE r.name NOT IN ('admin', 'super_admin')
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
        e.first_name, e.last_name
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

export const addPolicy = async (req:Request, res : Response) => {

  const manager_id = req.user?.user_id;

  if (!manager_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  const body = validateFields(req.body, ["policy_key", "policy_value", "description"])

  if(body.error){
    return ApiResponse.error(res, body.error, 400)
  }

  try {

    const data = body.data

   const policy =  await sql`
    INSERT INTO policies (policy_key, policy_value, description) VALUES (${data.policy_key}, ${data.policy_value}, ${data.description})
    RETURNING policy_id` ;

   return ApiResponse.success(res, "Policy publised successfully .",policy[0], 200 )
    
  } catch (error) {
    return ApiResponse.error(res, "Server error .", 500)
  }

}