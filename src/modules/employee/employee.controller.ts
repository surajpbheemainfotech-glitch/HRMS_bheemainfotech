import { Request, Response } from "express";
import ApiResponse from "../../utilis/apiResponse.js";
import { validateFields } from "../../utilis/validateFields.js";
import sql from "../../config/database.config.js";
import { buildDateFilter } from "../../services/commonFilter.service.js";
import bcrypt from "bcryptjs";

export const applyLeave = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;

    if (!user_id) {
      return ApiResponse.error(res, "Unauthorized.", 401);
    }

    const body = validateFields(req.body, [
      "leave_type_id", "start_date", "end_date", "total_days", "reason",
    ]);

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const data = body.data;

    const checkEmployee = await sql`
      SELECT e.employee_id
      FROM users u
      JOIN employees e ON u.employee_id = e.employee_id
      WHERE u.user_id = ${user_id}
    `;

    if (checkEmployee.length === 0) {
      return ApiResponse.error(res, "Employee not found for this user.", 404);
    }

    const employee_id = checkEmployee[0].employee_id;

    const start = new Date(data.start_date);
    const end = new Date(data.end_date);

    if (start > end) {
      return ApiResponse.error(res, "Start date cannot be after end date", 400);
    }

    const total_days =
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const leave = await sql`
      INSERT INTO leaves 
      (employee_id, leave_type_id, start_date, end_date, total_days, reason)
      VALUES (
        ${employee_id},
        ${data.leave_type_id},
        ${data.start_date},
        ${data.end_date},
        ${total_days},
        ${data.reason}
      )
      RETURNING *
    `;

    return ApiResponse.success(res, "Leave applied successfully.", {
      leave: leave[0],
    });

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const checkLeaveStatus = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;

    if (!user_id) {
      return ApiResponse.error(res, "Unauthorized.", 401);
    }

    const checkEmployee = await sql`
      SELECT e.employee_id
      FROM users u
      JOIN employees e ON u.employee_id = e.employee_id
      WHERE u.user_id = ${user_id}
    `;

    if (checkEmployee.length === 0) {
      return ApiResponse.error(res, "Employee not found for this user.", 404);
    }

    const employee_id = checkEmployee[0].employee_id;

    const leaves = await sql`
      SELECT 
        start_date, end_date, total_days, reason, 
        status,  applied_at,  approved_at
      FROM leaves
      WHERE employee_id = ${employee_id}
      ORDER BY applied_at DESC
    `;

    return ApiResponse.success(res, "Leave status fetched", {
      data: leaves
    });

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const getLeaveSummary = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;

    if (!user_id) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const employeeData = await sql`
      SELECT employee_id
      FROM users
      WHERE user_id = ${user_id}
    `;

    if (employeeData.length === 0) {
      return ApiResponse.error(res, "Employee not found", 404);
    }

    const employee_id = employeeData[0].employee_id;

    const summary = await sql`
  SELECT 
    lt.leave_type_id,
    lt.name as leave_type,

    COALESCE(
      lb.remaining_days,
      lt.max_days_per_year - COALESCE(l.taken_days, 0)
    ) as remaining_days,

    COALESCE(l.taken_days, 0) as taken_days

  FROM leave_types lt

  LEFT JOIN (
    SELECT leave_type_id, remaining_days
    FROM leave_balances
    WHERE employee_id = ${employee_id}
  ) lb 
    ON lt.leave_type_id = lb.leave_type_id

  LEFT JOIN (
    SELECT leave_type_id, SUM(total_days) as taken_days
    FROM leaves
    WHERE employee_id = ${employee_id}
      AND status = 'approved'
    GROUP BY leave_type_id
  ) l 
    ON lt.leave_type_id = l.leave_type_id
`;

    return ApiResponse.success(res, "Leave summary fetched", {
      data: summary
    }, 200);

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const createRequest = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;

    if (!user_id) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }
    // type = requirement, feedback, complaint
    const body = validateFields(req.body, [
      "type", "title", "description"
    ])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const data = body.data

    const employee = await sql`
      SELECT employee_id FROM users WHERE user_id = ${user_id}
    `;

    const request = await sql`
      INSERT INTO employee_requests 
      (employee_id, type, title, description)
      VALUES (
        ${employee[0].employee_id},
        ${data.type},
        ${data.title || null},
        ${data.description}
      )
      RETURNING *
    `;

    return ApiResponse.success(res, "Request submitted", {
      request: request[0]
    }, 200);

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const createDailyTask = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;
    console.log(req.body)
    if (!user_id) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const body = validateFields(req.body, ["project_name", "task_title", "description"])

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const employee = await sql`
      SELECT employee_id FROM users WHERE user_id = ${user_id}
    `;

    if (employee.length === 0) {
      return ApiResponse.error(res, "Employee not found", 404);
    }

    const employee_id = employee[0].employee_id;
    const data = body.data

    const task = await sql`
      INSERT INTO employee_tasks 
      (employee_id, project_name, task_title, description)
      VALUES (
        ${employee_id},
        ${data.project_name},
        ${data.task_title},
        ${data.description || null}
      )
      RETURNING *
    `;

    return ApiResponse.success(res, "Daily task added", {
      task: task[0]
    }, 200);

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const getAttendance = async (req: Request, res: Response) => {
  const user_id = req.user?.user_id;

  if (!user_id) {
    return ApiResponse.error(res, "Unauthorized", 401);
  }

  try {

    const body = validateFields(req.query, ["filter", "start", "end"])

    const condition = buildDateFilter(body.data?.filter, body.data?.start, body.data?.end, "check_in");

    const attendance = await sql`
      SELECT 
       u.employee_id,
       a.attendance_date, a.check_in, a.check_out, a.total_hours, a.status
      FROM users u
      JOIN attendance a ON u.employee_id = a.employee_id
      WHERE 1=1
      AND u.user_id = ${user_id}
      ${condition}
      ORDER BY a.check_in DESC
    `;

    return ApiResponse.success(res, "Attendance fetched", attendance);

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const getTeamDetails = async (req: Request, res: Response) => {
  const user_id = req.user?.user_id;

  if (!user_id) {
    return ApiResponse.error(res, "Unauthorized", 401);
  }
  try {

    const user = await sql`
            SELECT employee_id
            FROM users
            WHERE user_id = ${user_id}
            LIMIT 1
        `;

    if (!user.length || !user[0].employee_id) {
      return ApiResponse.error(res, "Employee not linked with user", 404);
    }
    const employee_id = user[0].employee_id;

    const teams = await sql`
            SELECT
                tm.team_member_id, tm.role, tm.joined_at,
                tm.left_at, tm.status AS member_status,

                t.team_id, t.team_name, t.project_name,
                t.description, t.start_date, t.end_date,
                t.status AS team_status

            FROM team_members tm

            INNER JOIN teams t
            ON t.team_id = tm.team_id

            WHERE tm.employee_id = ${employee_id}
            AND tm.status = 'Active'
        `;
    return ApiResponse.success(res, "Teams fetched successfully", teams, 200);
  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Something went wrong", 500);
  }
}

export const changePassword = async (req: Request, res: Response) => {
  try {
    const body = validateFields(req.body, [
      "email", "old_password", "new_password",
    ]);

    if (body.error) {
      return ApiResponse.error(res, body.error, 400);
    }

    const data = body.data;

    const user = await sql`
      SELECT user_id, email, password_hash
      FROM users
      WHERE email = ${data.email}
    `;

    if (user.length === 0) {
      return ApiResponse.error(res, "User not found.", 404);
    }

    const existingUser = user[0];

    const isPasswordValid = await bcrypt.compare(
      data.old_password,
      existingUser.password
    );

    if (!isPasswordValid) {
      return ApiResponse.error(res, "Old password is incorrect.", 400);
    }

    const hashedPassword = await bcrypt.hash(data.new_password, 10);

    await sql`
      UPDATE users
      SET password_hash = ${hashedPassword}
      WHERE user_id = ${existingUser.user_id}
    `;

    return ApiResponse.success(
      res,
      "Password changed successfully.",
      {}
    );

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};