import sql from "../../config/database.config.js";
export const addBonusData = async (data, manager_id) => {
    const m = data.month ?? new Date().getMonth() + 1;
    const y = data.year ?? new Date().getFullYear();
    const result = await sql `
    INSERT INTO bonuses (employee_id, month, year, amount, reason, given_by)
    VALUES (${data.employee_id}, ${m}, ${y}, ${data.amount}, ${data.reason}, ${manager_id})
    ON CONFLICT (employee_id, month, year)
    DO UPDATE SET
      amount     = EXCLUDED.amount,
      reason     = EXCLUDED.reason,
      given_by   = EXCLUDED.given_by,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *
  `;
    return result[0];
};
