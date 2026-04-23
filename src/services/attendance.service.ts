import sql from "../config/database.config.js";

export const autoCheckIn = async (employee_id: number, ip: string) => {
  const today = new Date().toISOString().split("T")[0];

  const result = await sql`
    INSERT INTO attendance (
      employee_id,
      attendance_date,
      check_in,
      check_in_ip,
      status
    )
    VALUES (
      ${employee_id},
      ${today},
      NOW(),
      ${ip},
      'present'
    )
    ON CONFLICT (employee_id, attendance_date)
    DO UPDATE SET
      employee_id = EXCLUDED.employee_id
    RETURNING attendance_id
  `;

  return result[0];
};