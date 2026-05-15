import cron from "node-cron";
import sql from "../config/database.config.js";
export const autoCheckOutCron = () => {
    cron.schedule("0 20 * * *", async () => {
        try {
            console.log("Running Auto Checkout Cron...");
            const today = new Date().toLocaleDateString("en-CA", {
                timeZone: "Asia/Kolkata",
            });
            const attendances = await sql `
        SELECT
          attendance_id,
          employee_id,
          check_in
        FROM attendance
        WHERE attendance_date = ${today}
        AND check_in IS NOT NULL
        AND check_out IS NULL
      `;
            for (const attendance of attendances) {
                const checkInTime = new Date(attendance.check_in);
                const checkOutTime = new Date();
                const totalMilliseconds = checkOutTime.getTime() - checkInTime.getTime();
                const totalHoursDecimal = Number((totalMilliseconds / (1000 * 60 * 60)).toFixed(2));
                await sql `
          UPDATE attendance
          SET
            check_out = NOW() AT TIME ZONE 'Asia/Kolkata',
            check_out_ip = 'AUTO_CRON',
            total_hours = ${totalHoursDecimal},
            status = 'AUTO_CHECKOUT'
          WHERE attendance_id = ${attendance.attendance_id}
        `;
            }
            console.log("Auto checkout completed");
        }
        catch (error) {
            console.error("Auto Checkout Cron Error:", error);
        }
    }, {
        timezone: "Asia/Kolkata"
    });
};
