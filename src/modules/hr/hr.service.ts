import sql from "../../config/database.config.js";
import { ApiResponse } from "../mail/index.js";
import { EmployeeData } from "./hr.types.js"

export const add_as_employee = async(data : EmployeeData, Access_id:any ) =>{

    const emp = await sql`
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
}

export const add_as_intern = async(data : EmployeeData, employeeId:any ) =>{
     const emp = await sql`
      INSERT INTO interns (
        employee_id, stipend, internship_type
      )
      VALUES (
        ${employeeId}, ${data.stipend}, ${data.internship_type}
      )
      RETURNING intern_id
    `;

     return emp[0].intern_id;
}

export const mapRole = async ( employee_type: string, department_id: string ) => {

  if (employee_type === "INTERN") {

    const internRole = await sql`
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

  const roleMap = await sql`
    SELECT r.role_id, r.name
    FROM department_roles dr

    JOIN roles r
      ON r.role_id = dr.role_id
    WHERE dr.department_id = ${department_id}
    LIMIT 1
  `;

  if (roleMap.length === 0) {
    throw new Error(
      "No role mapped for this department"
    );
  }

  return roleMap[0].role_id;
};