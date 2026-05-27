import sql from "../../config/database.config.js";
import { getActiveEmployees } from "../employee/employee.service.js";

type Policies = {
  pfPercentage: number;
  paidLeaves: number;
  casualLeaves: number;
};

const fetchPolicies = async (): Promise<Policies> => {

  try {
    const rows = await sql`
        SELECT
            policy_key,
            policy_value
        FROM policies
        WHERE is_active = true
        `;

    const policies: Record<string, string> = {};
    for (const row of rows) {

      policies[row.policy_key] =
        row.policy_value;
    }

    return {

      pfPercentage:
        parseFloat((policies['PF POLICY'] || '0').replace('%', '')),

      paidLeaves:
        parseInt(policies['Employee Paid Leave Policy'] || '0'),

      casualLeaves:
        parseInt(policies['EMPLOYEE Casual LEAVE POLICY'] || '0')
    };

  } catch (error: any) {
    console.error('Get policies error:', error);
    throw error;

  }
}

const fetchYearlyLeavesByEmployee = async (employeeId: number) => {
  const result = await sql`
    SELECT
      COALESCE(SUM(total_days), 0) AS yearly_leaves,
      COALESCE(SUM(paid_days), 0)  AS yearly_paid,
      COALESCE(SUM(lop_days), 0)   AS yearly_lop
    FROM leaves
    WHERE employee_id = ${employeeId}
      AND status = 'approved'
      AND EXTRACT(YEAR FROM start_date) = EXTRACT(YEAR FROM CURRENT_DATE)
  `;

  return {
    yearlyLeaves: Number(result[0]?.yearly_leaves || 0),
    yearlyPaid: Number(result[0]?.yearly_paid || 0),
    yearlyLop: Number(result[0]?.yearly_lop || 0),
  }
}

const fetchBonus = async (employeeId: number, month: number, year: number) => {
  const result = await sql`
    SELECT COALESCE(amount, 0) AS bonus
    FROM bonuses
    WHERE employee_id = ${employeeId}
      AND month = ${month}
      AND year  = ${year}
  `
  return Number(result[0]?.bonus || 0)
}

export const generatePayroll = async () => {
  const policies = await fetchPolicies()
  const employees = await getActiveEmployees()

  const month = new Date().getMonth() + 1
  const year = new Date().getFullYear()

  for (const employee of employees) {
    const { yearlyLop } = await fetchYearlyLeavesByEmployee(employee.employee_id)
    const bonus = await fetchBonus(employee.employee_id, month, year)

    const lopDeduction = yearlyLop * (Number(employee.salary) / 30)
    const pfDeduction = Number(employee.salary) * policies.pfPercentage / 100

    const totalDeductions = pfDeduction + lopDeduction
    const netSalary = Number(employee.salary) - totalDeductions + bonus

    await sql`
      INSERT INTO payroll (
        employee_id, month, year,
        base_salary, bonus,
        pf_deduction, lop_deduction, lop_days,
        deductions, net_salary
      )
      VALUES (
        ${employee.employee_id},
        EXTRACT(MONTH FROM CURRENT_DATE),
        EXTRACT(YEAR FROM CURRENT_DATE),
        ${employee.salary},
        ${0},
        ${pfDeduction},
        ${lopDeduction},
        ${yearlyLop},
        ${totalDeductions},
        ${netSalary}
      )
      ON CONFLICT (employee_id, month, year)
      DO NOTHING
    `
  }

  return { success: true, message: "Payroll generated successfully" }
}