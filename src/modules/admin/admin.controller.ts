import { Request, Response } from "express";
import { validateFields } from "../../utils/validateFields.js";
import ApiResponse from "../../utils/apiResponse.js";
import sql from "../../config/database.config.js";
import bcrypt from "bcryptjs";
import { createAuditLog } from "../../utils/audit.logs.js";
import { buildDateFilter } from "../../services/commonFilter.service.js";



export const addStaff = async ( req: Request,  res: Response ) => {
  try {
    const manager_id = req.user?.user_id;

    if (!manager_id) {
      return ApiResponse.error(   res, "Access denied.", 400 );
    }

    const result = validateFields(req.body, [
      "first_name",  "last_name", "email", "phone",
      "password", "hire_date",  "job_title",  "department_id",
      "salary", "date_of_birth", "profile_image",
      "profile_public_key", "role",
    ]);

    if (result.error) {
      return ApiResponse.error(res, result.error, 400 );
    }

    const data = result.data;

    if (
      data.role.toLowerCase() === "intern"
    ) {
      return ApiResponse.error(
        res,
        "Admins cannot create interns",
        403
      );
    }

    const existing = await sql`
      SELECT employee_id
      FROM employees
      WHERE email = ${data.email}
    `;

    if (existing.length > 0) {
      return ApiResponse.error( res, "Email already exists", 400 );
    }

    const hashedPassword =
      await bcrypt.hash(data.password, 10);

    const emp = await sql`
      INSERT INTO employees (
        first_name, last_name, email,
        phone, hire_date, job_title,
        department_id, salary, manager_id,
        profile_image, profile_public_key, date_of_birth
      )
      VALUES (
        ${data.first_name}, ${data.last_name}, ${data.email},
        ${data.phone}, ${data.hire_date}, ${data.job_title},
        ${data.department_id},  ${data.salary}, ${manager_id},
        ${data.profile_image}, ${data.profile_public_key}, ${data.date_of_birth}
      )
      RETURNING employee_id
    `;

    const employeeId =
      emp[0].employee_id;

    const roleMap = await sql`
      SELECT r.role_id
      FROM department_roles dr
      JOIN roles r
        ON r.role_id = dr.role_id
      WHERE
        dr.department_id =
          ${data.department_id}
      AND LOWER(r.name) =
          LOWER(${data.role})
      LIMIT 1
    `;

    if (roleMap.length === 0) {
      return ApiResponse.error( res, "No role mapped for this department",  500);
    }

    const role_id =
      roleMap[0].role_id;

    await sql`
      INSERT INTO users (
        employee_id,  email, password_hash, role_id
      )
      VALUES (
        ${employeeId},${data.email}, ${hashedPassword}, ${role_id}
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

    await createAuditLog( manager_id, "ADD_STAFF","employees",  employeeId);

    return ApiResponse.success(
      res,
      "Staff added successfully",
      {
        employee_id: employeeId,
      }
    );
  } catch (error: any) {
    console.error(error);

    return ApiResponse.error( res, error.message || "Server error.",500);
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

    const team = await sql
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

export const addPolicy = async (req: Request, res: Response) => {

  const manager_id = req.user?.user_id;

  if (!manager_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  const body = validateFields(req.body, ["policy_key", "policy_value", "description"])

  if (body.error) {
    return ApiResponse.error(res, body.error, 400)
  }

  try {

    const data = body.data

    const policy = await sql`
    INSERT INTO policies (policy_key, policy_value, description) VALUES (${data.policy_key}, ${data.policy_value}, ${data.description})
    RETURNING policy_id` ;

    return ApiResponse.success(res, "Policy publised successfully .", policy[0], 200)

  } catch (error) {
    return ApiResponse.error(res, "Server error .", 500)
  }

}

export const getAuditLogs = async (req: any, res: any) => {
  try {
    const { filter, from, to } = req.query;

    const dateFilter = buildDateFilter(
      filter,
      from,
      to,
      "created_at",
      "l"
    );

    const result = await sql`
  SELECT 
    l.log_id, l.action, l.table_name, 
    l.record_id, l.created_at,
    u.email, 
    e.first_name, e.last_name

  FROM audit_logs l
  LEFT JOIN users u ON u.user_id = l.user_id
  LEFT JOIN employees e ON e.employee_id = u.employee_id

  WHERE 1=1
  ${dateFilter}

  ORDER BY l.created_at DESC
`;

    return ApiResponse.success(res, "logs", { data: result }, 200)

  } catch (err) {
    console.error("Audit logs error:", err)
    return ApiResponse.error(res, "Internal server error", 500)
  }
}

export const getTeams = async(req: Request, res : Response) => {
  try {

  const teams = await sql`
    SELECT 
      t.team_id, t.team_name, t.project_name, t.description,
      t.start_date, t.end_date, t.status, t.created_at, t.updated_at,

      tl.employee_id AS team_lead_id,
      tl.first_name || ' ' || tl.last_name AS team_lead_name,

      COALESCE(
        json_agg(
          json_build_object(
            'team_member_id', tm.team_member_id,
            'employee_id', e.employee_id,
            'name', e.first_name || ' ' || e.last_name,
            'role', tm.role,
            'status', tm.status,
            'joined_at', tm.joined_at,
            'left_at', tm.left_at
          )
        ) FILTER (WHERE tm.team_member_id IS NOT NULL),
        '[]'
      ) AS members

    FROM teams t

    LEFT JOIN employees tl
      ON tl.employee_id = t.team_lead_id

    LEFT JOIN team_members tm
      ON tm.team_id = t.team_id

    LEFT JOIN employees e
      ON e.employee_id = tm.employee_id

    GROUP BY 
      t.team_id,
      tl.employee_id

    ORDER BY t.created_at DESC
  `;

  return ApiResponse.success(res, "Teams", teams, 200)

  } catch (error) {
    return ApiResponse.error(res, "Internal server error .", 500)
  }

}

export const getAllPayrolls = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { month, year } = req.query;

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }


    const payrolls = await sql`
      SELECT 
        p.payroll_id,
        p.employee_id,
        e.first_name,
        e.phone,
        p.month,
        p.year,
        p.base_salary,
        p.bonus,
        p.deductions,
        p.net_salary,
        p.generated_at
      FROM payroll p
      JOIN employees e ON p.employee_id = e.employee_id
      WHERE 
        (${month}::int IS NULL OR p.month = ${month})
        AND (${year}::int IS NULL OR p.year = ${year})
      ORDER BY p.year DESC, p.month DESC
    `;

    return ApiResponse.success(res, "Payrolls fetched successfully", payrolls);

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};