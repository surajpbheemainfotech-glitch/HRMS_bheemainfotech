import sql from "../../config/database.config.js";
import { createAuditLog } from "../mail/index.js";
import {
  EmployeeData,
  UpdateData,
  UpdateLeaveStatusProps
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

  const roleName =
    employee_type === "INTERN"
      ? "intern"
      : "employee";

  const roleMap = await sql`
    SELECT r.role_id
    FROM department_roles dr

    JOIN roles r
      ON r.role_id = dr.role_id

    WHERE dr.department_id = ${department_id}
      AND LOWER(r.name) = LOWER(${roleName})

    LIMIT 1
  `;

  if (roleMap.length === 0) {
    throw new Error(
      `${roleName} role not mapped for this department`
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
        SET internship_type = ${switch_to}, stipend = ${salary}
        WHERE employee_id = ${employee_id}
        RETURNING intern_id
      `;
    }

    if (switch_to === "FULL_TIME") {
      const role_name = "employee";
      const newRole = await sql`SELECT role_id FROM roles WHERE name = ${role_name}`;

      if (newRole.length === 0) {
        throw new Error("Role not found");
      }

      await sql`
        UPDATE users
        SET role_id = ${newRole[0].role_id}
        WHERE employee_id = ${employee_id}
      `;

      const updatedEmployees = await sql`
        UPDATE employees
        SET salary = ${salary}
        WHERE employee_id = ${employee_id} AND status = 'active'
        RETURNING employee_id
      `;

      if (updatedEmployees.length > 0) {
        await sql`DELETE FROM interns WHERE employee_id = ${employee_id}`;
      }
    }

    return { success: true, message: "" };

  } catch (error) {
    console.log(error);
    return { success: false, message: error instanceof Error ? error.message : "Unknown error" };
  }
};


export const updateEmployeeDetails = async (
  data: UpdateData,
  employee_id: string,
  employee_data: UpdateData
) => {
  console.log("data:", data);
  console.log("employee:", employee_data);

  try {
    const updatedData = {
      profile_image: data.profile_image ?? employee_data.profile_image,
      profile_public_key: data.profile_public_key ?? employee_data.profile_public_key,
      job_title: data.job_title ?? employee_data.job_title,
      department_id: data.department_id ?? employee_data.department_id,
      salary: data.salary ?? employee_data.salary,
    };

    await sql`
      UPDATE employees
      SET
        profile_image      = ${updatedData.profile_image},
        profile_public_key = ${updatedData.profile_public_key},
        job_title          = ${updatedData.job_title},
        department_id      = ${updatedData.department_id},
        salary             = ${updatedData.salary}
      WHERE employee_id = ${employee_id}
    `;

    return { success: true, message: "" };

  } catch (error) {
    console.log(error);
    return { success: false, message: error instanceof Error ? error.message : "Unknown error" };
  }
};


export const updateStatus = async ({
  userId,
  leaveId,
  status,
}: UpdateLeaveStatusProps) => {

  // Get leave + approver employee_id
  const leaveData = await sql`
    SELECT 
      l.leave_id, l.employee_id, l.leave_type_id,
      l.total_days, l.status, l.paid_days, l.lop_days,

      u.employee_id AS approver_employee_id

    FROM leaves l
    CROSS JOIN users u
    WHERE l.leave_id = ${leaveId}
      AND u.user_id = ${userId}
    `;

  if (leaveData.length === 0) {
    throw new Error("Leave or approver not found");
  }

  const leave = leaveData[0];

  // Already processed
  if (leave.status !== "pending") {
    throw new Error("Leave already processed");
  }

  // REJECT LEAVE

  if (status === "rejected") {

    const updatedLeave = await sql`
      UPDATE leaves
      SET
        status = 'rejected',
        approved_by = ${leave.approver_employee_id},
        approved_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP

      WHERE leave_id = ${leaveId}

      RETURNING *
    `;

    await createAuditLog( userId, "REJECT_LEAVE", "leaves", leaveId);

    return {
      message: "Leave rejected successfully",
      data: {
        leave: updatedLeave[0],
      },
    };
  }

  // APPROVE LEAVE

  const balanceData = await sql`
    SELECT remaining_days
    FROM leave_balances
    WHERE employee_id = ${leave.employee_id}
      AND leave_type_id = ${leave.leave_type_id}
  `;

  const remainingDays =  balanceData.length > 0 ? Number(balanceData[0].remaining_days) : 0;

  let paidDays = 0;
  let lopDays = 0;

  // Full paid leave
  if (remainingDays >= leave.total_days) {
    paidDays = leave.total_days;
    lopDays = 0;
  }

  // Partial paid + LOP
  else if (remainingDays > 0) {
    paidDays = remainingDays;
    lopDays = leave.total_days - remainingDays;
  }

  // Full LOP
  else {
    paidDays = 0;
    lopDays = leave.total_days;
  }

  // Deduct only paid leave
  if (paidDays > 0) {
    await sql`
      UPDATE leave_balances
      SET
        remaining_days = remaining_days - ${paidDays},
        updated_at = CURRENT_TIMESTAMP

      WHERE employee_id = ${leave.employee_id}
        AND leave_type_id = ${leave.leave_type_id}
    `;
  }

  // Update leave
  const updatedLeave = await sql`
    UPDATE leaves
    SET
      status = 'approved',
      paid_days = ${paidDays},
      lop_days = ${lopDays},
      approved_by = ${leave.approver_employee_id},
      approved_at = CURRENT_TIMESTAMP,
      updated_at = CURRENT_TIMESTAMP

    WHERE leave_id = ${leaveId}

    RETURNING *
  `;

  await createAuditLog( userId, "APPROVE_LEAVE", "leaves", leaveId );

  return {
    message: "Leave approved successfully",
    data: {
      leave: updatedLeave[0],
    },
  };
};