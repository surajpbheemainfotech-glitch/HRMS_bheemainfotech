import sql from "../../config/database.config.js";
import {
  EmployeeData,
  UpdateData
} from "./hr.types.js"

export const add_as_employee = async (
  data: EmployeeData,
  Access_id: any
) => {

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

export const add_as_intern = async (
  data: EmployeeData,
  employeeId: any
) => {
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

export const mapRole = async (
  employee_type: string,
  department_id: string
) => {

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

export const switch_position = async (
  switch_to: "PAID" | "FULL_TIME",
  salary: number,
  employee_id: string
) => {
  try {

    if (switch_to === "PAID") {

      await sql`
      UPDATE interns
       SET internship_type = ${switch_to} , stipend = ${salary}
       WHERE employee_id = ${employee_id}
       RETURNING intern_id` ;

    }

    if (switch_to === "FULL_TIME") {

      let role_name = 'employee'
      const newRole = await sql`SELECT role_id FROM roles WHERE name = ${role_name}`;

      if (newRole.length === 0) {
        throw new Error("Role not found");
      }

      await sql`
      UPDATE users 
      SET role_id = ${newRole[0].role_id} 
      WHERE employee_id = ${employee_id} `;

      const updatedEmployees = await sql`
      UPDATE employees 
      SET salary = ${salary} 
      WHERE employee_id = ${employee_id} AND status = 'active'
       RETURNING employee_id `;

      if (updatedEmployees.length > 0) {
        await sql`DELETE FROM interns WHERE employee_id = ${employee_id}`
      }

    }

    return { success: true , message : ''};

  } catch (error) {
    console.log(error)
    return { success: false };
  }
}

export const updateEmployeeDetails = async (
  data: UpdateData,
  employee_id: string,
  employee_data: UpdateData
) => {
  try {

    const department_id = await sql`
    SELECT department_id 
    FROM departments 
    WHERE name = ${data.department}` ;


    const updatedData = {
      email: data.email ?? employee_data.email,
      profile_image: data.profile_image ?? employee_data.profile_image,
      profile_public_key: data.profile_public_key ?? employee_data.profile_public_key,
      job_title: data.job_title ?? employee_data.job_title,
      department_id: department_id ?? employee_data.department_id,
      salary: data.salary ?? employee_data.salary
    };

    await sql`
    UPDATE employees
    SET email = ${updatedData.email}, profile_image = ${updatedData.profile_image},
        profile_public_key = ${updatedData.profile_public_key},job_title = ${updatedData.job_title},
        department_id = ${updatedData.department_id}, salary = ${updatedData.salary} 
    WHERE employee_id = ${employee_id}`;

   return {success: true, message : ''}

  } catch (error) {
  console.log(error)
  return {success: false , message: error instanceof Error ? error.message : "Unknown error"}
  }
}