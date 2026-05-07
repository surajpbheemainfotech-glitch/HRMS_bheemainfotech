import sql from "../config/database.config.js";
export const createAuditLog = async (user_id, action, table_name, record_id) => {
    await sql `
    INSERT INTO audit_logs (user_id, action, table_name, record_id)
    VALUES (${user_id}, ${action}, ${table_name}, ${record_id})
  `;
};
