"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.mapRole = exports.add_as_intern = exports.add_as_employee = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const add_as_employee = async (data, Access_id) => {
    const emp = await (0, database_config_js_1.default) `
      INSERT INTO employees (
        first_name, last_name, email, phone, hire_date,
        job_title, department_id, salary, manager_id, profile_image, profile_public_key, date_of_birth
      )
      VALUES (
        ${data.first_name}, ${data.last_name}, ${data.email}, ${data.phone}, ${data.hire_date},
        ${data.job_title}, ${data.department_id}, ${data.salary}, ${Access_id}, ${data.profile_image},
         ${data.profile_public_key}, ${data.date_of_birth}
      )
      RETURNING employee_id
    `;
    return emp[0].employee_id;
};
exports.add_as_employee = add_as_employee;
const add_as_intern = async (data, employeeId) => {
    const emp = await (0, database_config_js_1.default) `
      INSERT INTO interns (
        employee_id, stipend, internship_type
      )
      VALUES (
        ${employeeId}, ${data.stipend}, ${data.internship_type}
      )
      RETURNING intern_id
    `;
    return emp[0].intern_id;
};
exports.add_as_intern = add_as_intern;
const mapRole = async (employee_type, department_id) => {
    if (employee_type === "INTERN") {
        const internRole = await (0, database_config_js_1.default) `
      SELECT role_id
      FROM roles
      WHERE name = 'intern'
      LIMIT 1
    `;
        if (internRole.length === 0) {
            throw new Error("Intern role not found");
        }
        return internRole[0].role_id;
    }
    const roleMap = await (0, database_config_js_1.default) `
    SELECT r.role_id, r.name
    FROM department_roles dr

    JOIN roles r
      ON r.role_id = dr.role_id
    WHERE dr.department_id = ${department_id}
    LIMIT 1
  `;
    if (roleMap.length === 0) {
        throw new Error("No role mapped for this department");
    }
    return roleMap[0].role_id;
};
exports.mapRole = mapRole;
