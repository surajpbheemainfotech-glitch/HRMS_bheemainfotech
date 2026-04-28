import sql from "../config/database.config.js";
import { buildDateFilter } from "../services/commonFilter.service.js";
import ApiResponse from "../utilis/apiResponse.js";
import { Request, Response } from "express";

export const getAnnouncements = async (req: Request, res: Response) => {
  try {
    const userRole = req.user?.role?.toLowerCase();

    if (!userRole) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const announcements = await sql`
      SELECT *
      FROM announcements
      WHERE is_active = TRUE
      AND (
        target_role IS NULL
        OR LOWER(target_role) = 'all'
        OR LOWER(target_role) = ${userRole}
      )
      ORDER BY created_at DESC
    `;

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

    // 🔐 Role check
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

    // 🧠 Base filter
    let baseFilter = sql`WHERE 1=1`;

    if (employee_id) {
      baseFilter = sql`${baseFilter} AND a.employee_id = ${employee_id}`;
    }

    // 📅 Date filter
    const dateFilter = buildDateFilter(
      filter as string,
      from as string,
      to as string,
      "check_in"
    );

    // 🚫 Exclude roles
    const roleExclude = sql`
      AND LOWER(r.name) NOT IN ('admin','super_admin','hr')
    `;

    // =========================
    // 📋 ATTENDANCE LIST
    // =========================
    const attendance = await sql`
      SELECT 
        a.employee_id,
        e.first_name,
        e.last_name,
        a.check_in,
        a.check_out,
        a.status

      FROM attendance a

      LEFT JOIN employees e
        ON a.employee_id = e.employee_id

      LEFT JOIN users u
        ON u.employee_id = a.employee_id

      LEFT JOIN roles r
        ON r.role_id = u.role_id

      ${baseFilter}
      ${dateFilter}
      ${roleExclude}

      ORDER BY a.check_in DESC
    `;

    // =========================
    // 📊 SUMMARY
    // =========================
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
      ${roleExclude}

      GROUP BY a.status
    `;

    // =========================
    // 📈 TREND (FOR CHART)
    // =========================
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
      ${roleExclude}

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