import sql from "../../config/database.config.js";

export const getActiveEmployees = async () => {

    const employees = await sql`
        SELECT
            e.employee_id, e.first_name, e.last_name, e.salary,
            u.role_id,
            r.name AS role_name

        FROM employees e
        LEFT JOIN users u
            ON u.employee_id = e.employee_id

        LEFT JOIN roles r
            ON r.role_id = u.role_id

        WHERE
            e.status = 'active'
            AND r.name NOT IN (
                'super_admin',
                'admin'
            )`;

    return employees;
};