import { ApiResponse } from "../mail/index.js";
import { generatePayroll } from "./payroll.service.js";
export const runPayroll = async (req, res) => {
    try {
        const result = await generatePayroll();
        return ApiResponse.success(res, "All tasks run successfully .", result, 200);
    }
    catch (error) {
        console.error('Payroll generation error:', error);
        return ApiResponse.error(res, error.message, 500);
    }
};
