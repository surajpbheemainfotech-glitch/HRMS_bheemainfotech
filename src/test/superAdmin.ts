import { Request, Response } from "express";
import sql from "../config/database.config.js";
import bcrypt from "bcryptjs";

export const registerSuperAdmin = async (req: Request, res: Response) => {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      hire_date,
      job_title,
      department_id,
      salary,
      password
    } = req.body;

    console.log(req.body)
    // ✅ validation
    if (
      !first_name || !last_name || !email || !phone ||
      !hire_date || !job_title ||department_id === undefined ||
  salary === undefined|| !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing fields"
      });
    }

    // 🔍 check existing employee
    const existing = await sql`
      SELECT employee_id FROM employees WHERE email = ${email}
    `;

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Email already exists"
      });
    }

    // 🔐 hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 1️⃣ insert employee
    const emp = await sql`
      INSERT INTO employees (
        first_name, last_name, email, phone,
        hire_date, job_title, department_id, salary
      )
      VALUES (
        ${first_name}, ${last_name}, ${email}, ${phone},
        ${hire_date}, ${job_title}, ${department_id}, ${salary}
      )
      RETURNING employee_id
    `;

    const employeeId = emp[0].employee_id;

    // 2️⃣ get super_admin role
    const role = await sql`
      SELECT role_id FROM roles WHERE name = 'admin'
    `;

    if (role.length === 0) {
      return res.status(500).json({
        success: false,
        message: "super_admin role not found (seed roles first)"
      });
    }

    const roleId = role[0].role_id;

    await sql`
      INSERT INTO users (employee_id, email, password_hash, role_id)
      VALUES (${employeeId}, ${email}, ${hashedPassword}, ${roleId})
    `;

    return res.status(201).json({
      success: true,
      message: "Super Admin Registered",
      employee_id: employeeId
    });

  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: err.message
    });
  }
};