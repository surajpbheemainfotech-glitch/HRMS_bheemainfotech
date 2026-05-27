import { Request, Response } from "express"
import { ApiResponse } from "../mail/index.js"
import { generatePayroll } from "./payroll.service.js"
import sql from "../../config/database.config.js"

export const runPayroll = async(req: Request, res : Response) => {
    try {

        const result  = await generatePayroll()

        return ApiResponse.success(res,"All tasks run successfully .",result, 200 )
        
    } catch (error: any) {
        
        console.error('Payroll generation error:',error);
        return ApiResponse.error(res, error.message, 500)
    }
}

export const getAllPayrolls = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.user_id;
    const { month, year } = req.query;

    if (!userId) {
      return ApiResponse.error(res, "Unauthorized", 401);
    }


    const payrolls = await sql`
      SELECT 
        p.payroll_id,
        p.employee_id,
        e.first_name,
        e.phone,
        p.month,
        p.year,
        p.base_salary,
        p.bonus,
        p.deductions,
        p.net_salary,
        p.generated_at
      FROM payroll p
      JOIN employees e ON p.employee_id = e.employee_id
      WHERE 
        (${month}::int IS NULL OR p.month = ${month})
        AND (${year}::int IS NULL OR p.year = ${year})
      ORDER BY p.year DESC, p.month DESC
    `;

    return ApiResponse.success(res, "Payrolls fetched successfully", payrolls);

  } catch (error) {
    console.error(error);
    return ApiResponse.error(res, "Server error", 500);
  }
};