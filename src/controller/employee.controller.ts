import { Request, Response } from "express";
import ApiResponse from "../utilis/apiResponse.js";
import { validateFields } from "../utilis/validateFields.js";
import sql from "../config/database.config.js";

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
       lt.leave_type_id, lt.name as leave_type,
       COALESCE(lb.remaining_days, 0) as remaining_days,
       COALESCE(SUM(l.total_days), 0) as taken_days
      FROM leave_types lt
      LEFT JOIN leave_balances lb 
       ON lt.leave_type_id = lb.leave_type_id 
       AND lb.employee_id = ${employee_id}
      LEFT JOIN leaves l 
       ON l.leave_type_id = lt.leave_type_id 
       AND l.employee_id = ${employee_id}
       AND l.status = 'approved'
      GROUP BY lt.leave_type_id, lt.name, lb.remaining_days
     `;

    return ApiResponse.success(res, "Leave summary fetched", {
      data: summary
    });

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
      "type","title", "description"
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
    });

  } catch (error) {
    return ApiResponse.error(res, "Server error", 500);
  }
};

export const createDailyTask = async (req: Request, res: Response) => {
  try {
    const user_id = req.user?.user_id;

    if (!user_id) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }

    const body = validateFields(res, ["project_name","task_title","description","assigned_by"])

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
      (employee_id, project_name, task_title, description, assigned_by)
      VALUES (
        ${employee_id},
        ${data.project_name},
        ${data.task_title},
        ${data.description || null},
        ${data.assigned_by || null}  
      )
      RETURNING *
    `;

    return ApiResponse.success(res, "Daily task added", {
      task: task[0]
    });

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};