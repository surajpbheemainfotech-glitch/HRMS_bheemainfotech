import sql from "../../config/database.config.js";

export const autoCheckIn = async (employee_id: number, ip: string) => {
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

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
      NOW() AT TIME ZONE 'Asia/Kolkata',
      ${ip},
      'present'
    )
    ON CONFLICT (employee_id, attendance_date)
    DO UPDATE SET
      check_in = COALESCE(attendance.check_in, NOW()),
      check_in_ip = EXCLUDED.check_in_ip,
      status = 'present'
    RETURNING check_in
  `;

  return result[0].check_in;
};

export const autoCheckOut = async (employee_id: number, ip: string, totalHoursDecimal: Number) => {
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });

  const result = await sql`
    UPDATE attendance
    SET
      check_out = NOW() AT TIME ZONE 'Asia/Kolkata',
      check_out_ip = ${ip},
      total_hours = ${totalHoursDecimal}
    WHERE employee_id = ${employee_id}
      AND attendance_date = ${today}
      AND check_in IS NOT NULL
    RETURNING attendance_id
  `;

  if (result.length === 0) {
    throw new Error("Check-in not found for today");
  }

  return result[0];
};