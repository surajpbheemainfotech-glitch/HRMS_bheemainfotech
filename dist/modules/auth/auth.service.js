"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.autoCheckOut = exports.autoCheckIn = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const autoCheckIn = async (employee_id, ip) => {
    const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
    });
    const result = await (0, database_config_js_1.default) `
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
exports.autoCheckIn = autoCheckIn;
const autoCheckOut = async (employee_id, ip, totalHoursDecimal) => {
    const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
    });
    const result = await (0, database_config_js_1.default) `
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
exports.autoCheckOut = autoCheckOut;
