import sql from "../../config/database.config.js";
import { ApiResponse } from "../mail/index.js";
import { buildDateFilter } from "../../services/commonFilter.service.js";
export const checkIn = async (req, res) => {
    console.log(req.body);
    try {
        const user_id = req.user?.user_id;
        const employee_id = req.params.employee_id;
        if (!user_id && !employee_id) {
            return ApiResponse.error(res, "Unauthorized", 401);
        }
        const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0]
            || req.socket.remoteAddress
            || "unknown";
        const attendanceDate = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
        });
        const result = await sql `
  INSERT INTO attendance (
    employee_id, attendance_date,
    check_in, check_in_ip, status
  )
  VALUES (
    ${employee_id}, ${attendanceDate},
    NOW() AT TIME ZONE 'UTC',
    ${ip}, 'present'
  )
  ON CONFLICT (employee_id, attendance_date)
  DO UPDATE SET
    check_in = COALESCE(attendance.check_in, EXCLUDED.check_in),
    check_in_ip = EXCLUDED.check_in_ip,
    status = 'present'
  RETURNING attendance_id, attendance_date, check_in, status
`;
        console.log(result[0]);
        return ApiResponse.success(res, "Check-in successful", result[0], 200);
    }
    catch (error) {
        console.error("autoCheckIn error:", error);
        return ApiResponse.error(res, error.message || "Check-in failed", 500);
    }
};
export const checkOut = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        const employee_id = req.params.employee_id;
        if (!employee_id && !user_id) {
            return ApiResponse.error(res, "Unauthorized", 401);
        }
        const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0]
            || req.socket.remoteAddress
            || "unknown";
        const today = new Date().toLocaleDateString("en-CA", {
            timeZone: "Asia/Kolkata",
        });
        const attendance = await sql `
      SELECT
        attendance_id,
        check_in
      FROM attendance
      WHERE employee_id =
        ${employee_id}
        AND attendance_date =
        ${today}
      LIMIT 1
    `;
        if (!attendance.length || !attendance[0].check_in) {
            return ApiResponse.error(res, "Check-in not found for today", 400);
        }
        const checkInTime = new Date(attendance[0].check_in);
        const checkOutTime = new Date();
        const totalMilliseconds = checkOutTime.getTime() - checkInTime.getTime();
        const totalHoursDecimal = Number((totalMilliseconds / (1000 * 60 * 60)).toFixed(2));
        const result = await sql `
  UPDATE attendance
  SET
    check_out = NOW() AT TIME ZONE 'UTC',
    check_out_ip = ${ip},
    total_hours = ROUND(
      EXTRACT(EPOCH FROM (NOW() AT TIME ZONE 'UTC' - check_in)) / 3600
    , 2)
  WHERE attendance_id = ${attendance[0].attendance_id}
  RETURNING
    attendance_id, attendance_date,
    check_in, check_out, total_hours, status
`;
        return ApiResponse.success(res, "Check-out successful", result[0]);
    }
    catch (error) {
        console.error("autoCheckOut error:", error);
        return ApiResponse.error(res, error.message || "Check-out failed", 500);
    }
};
export const getTodayAttendanceStatus = async (req, res) => {
    try {
        const user_id = req.user?.user_id;
        const employee_id = req.params.employee_id || user_id;
        if (!employee_id) {
            return ApiResponse.error(res, "Unauthorized", 401);
        }
        const today = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Kolkata",
        }).format(new Date());
        const attendance = await sql `
      SELECT
        attendance_id,  employee_id,
        attendance_date,  check_in,  check_out
      FROM attendance
      WHERE employee_id = ${employee_id}
      AND attendance_date = ${today}
      ORDER BY attendance_id DESC
      LIMIT 1
    `;
        if (!attendance.length) {
            return ApiResponse.success(res, "Attendance status", {
                is_checked_in: false,
                attendance_id: null,
                check_in: null,
                check_out: null,
                attendance_date: today,
            });
        }
        const data = attendance[0];
        const is_checked_in = !!data.check_in && !data.check_out;
        return ApiResponse.success(res, "Attendance status", {
            is_checked_in,
            attendance_id: data.attendance_id,
            employee_id: data.employee_id,
            attendance_date: data.attendance_date,
            check_in: data.check_in,
            check_out: data.check_out,
        });
    }
    catch (error) {
        console.error("getTodayAttendanceStatus error:", error);
        return ApiResponse.error(res, error.message || "Failed to fetch attendance status", 500);
    }
};
export const getAllEmployeesAttendance = async (req, res) => {
    const access_id = req.user?.user_id;
    if (!access_id) {
        return ApiResponse.error(res, "Access denied.", 400);
    }
    try {
        const { employee_id, filter, from, to } = req.query;
        const userData = await sql `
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
        const dateFilter = buildDateFilter(filter, from, to, "check_in", "a");
        let roleFilter = sql ``;
        let roleFilterCTE = sql ``;
        if (role === "admin") {
            roleFilter = sql `AND LOWER(r.name) NOT IN ('admin','super_admin')`;
            roleFilterCTE = sql `AND LOWER(r2.name) NOT IN ('admin','super_admin')`;
        }
        else if (role === "hr") {
            roleFilter = sql `AND LOWER(r.name) IN ('employee', 'intern')`;
            roleFilterCTE = sql `AND LOWER(r2.name) IN ('employee', 'intern')`;
        }
        let employeeFilter = sql `WHERE 1=1`;
        if (employee_id) {
            employeeFilter = sql `${employeeFilter} AND e.employee_id = ${employee_id}`;
        }
        const employeesAttendance = await sql `
WITH latest_attendance AS (
  SELECT DISTINCT ON (a.employee_id)
    a.employee_id, a.check_in,
    a.check_out, a.total_hours
  FROM attendance a
  WHERE 1=1
    ${dateFilter}
  ORDER BY a.employee_id, a.check_in DESC
)

SELECT
  e.employee_id, e.first_name, e.last_name,

  CASE
    WHEN la.check_in IS NOT NULL
      THEN DATE(la.check_in)
    ELSE CURRENT_DATE
  END AS attendance_date,

  la.check_in, la.check_out, la.total_hours,

  CASE
    WHEN la.employee_id IS NOT NULL THEN 'present'
    ELSE 'absent'
  END AS status

FROM employees e

LEFT JOIN users u
  ON u.employee_id = e.employee_id

LEFT JOIN roles r
  ON r.role_id = u.role_id

LEFT JOIN latest_attendance la
  ON la.employee_id = e.employee_id

WHERE 1=1
  ${employee_id ? sql `AND e.employee_id = ${employee_id}` : sql ``}
  ${roleFilter}

ORDER BY e.employee_id ASC
`;
        const summaryData = await sql `
WITH filtered_attendance AS (
  SELECT DISTINCT a.employee_id
  FROM attendance a
  WHERE 1=1
    ${dateFilter}
),

filtered_employees AS (
  SELECT DISTINCT e.employee_id
  FROM employees e
  LEFT JOIN users u
    ON u.employee_id = e.employee_id
  LEFT JOIN roles r
    ON r.role_id = u.role_id
  WHERE 1=1
    ${employee_id ? sql `AND e.employee_id = ${employee_id}` : sql ``}
    ${roleFilter}
)

SELECT
  COUNT(DISTINCT fe.employee_id) AS total,

  COUNT(DISTINCT CASE
    WHEN fa.employee_id IS NOT NULL
    THEN fe.employee_id
  END) AS present,

  COUNT(DISTINCT fe.employee_id)
  -
  COUNT(DISTINCT CASE
    WHEN fa.employee_id IS NOT NULL
    THEN fe.employee_id
  END) AS absent

FROM filtered_employees fe

LEFT JOIN filtered_attendance fa
  ON fa.employee_id = fe.employee_id
`;
        const trendData = await sql `
WITH employee_total AS (
  SELECT COUNT(DISTINCT e2.employee_id) AS total
  FROM employees e2
  LEFT JOIN users u2 ON u2.employee_id = e2.employee_id
  LEFT JOIN roles r2 ON r2.role_id = u2.role_id
  WHERE 1=1
  ${roleFilterCTE}
  ${employee_id ? sql `AND e2.employee_id = ${employee_id}` : sql ``}
),

dates AS (
  SELECT generate_series(
    DATE_TRUNC('month', CURRENT_DATE),
    CURRENT_DATE,
    INTERVAL '1 day'
  )::date AS attendance_date
),

daily_present AS (
  SELECT
    DATE(a.check_in) AS attendance_date,
    COUNT(DISTINCT a.employee_id) AS present
  FROM attendance a
  LEFT JOIN employees e ON e.employee_id = a.employee_id
  LEFT JOIN users u     ON u.employee_id = e.employee_id
  LEFT JOIN roles r     ON r.role_id = u.role_id
  WHERE 1=1
    ${roleFilter}
    ${employee_id ? sql `AND a.employee_id = ${employee_id}` : sql ``}
    ${dateFilter}
  GROUP BY DATE(a.check_in)
)

SELECT
  TO_CHAR(d.attendance_date, 'YYYY-MM-DD') AS date,
  COALESCE(dp.present, 0) AS present,
  (SELECT total FROM employee_total) AS total,
  ((SELECT total FROM employee_total) - COALESCE(dp.present, 0)) AS absent
FROM dates d
LEFT JOIN daily_present dp
  ON d.attendance_date = dp.attendance_date
ORDER BY d.attendance_date ASC
`;
        const total = Number(summaryData[0].total);
        const present = Number(summaryData[0].present);
        return ApiResponse.success(res, "Attendance fetched", {
            attendance: employeesAttendance,
            summary: {
                present,
                absent: total - present,
            },
            trend: trendData.map((t) => ({
                date: t.date,
                present: Number(t.present),
                total: Number(t.total),
            })),
        });
    }
    catch (error) {
        console.error(error);
        return ApiResponse.error(res, error.message || "Failed to fetch attendance", 500);
    }
};
