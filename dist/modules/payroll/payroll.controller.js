"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runPayroll = void 0;
const index_js_1 = require("../mail/index.js");
const payroll_service_js_1 = require("./payroll.service.js");
const runPayroll = async (req, res) => {
    try {
        const result = await (0, payroll_service_js_1.generatePayroll)();
        return index_js_1.ApiResponse.success(res, "All tasks run successfully .", result, 200);
    }
    catch (error) {
        console.error('Payroll generation error:', error);
        return index_js_1.ApiResponse.error(res, error.message, 500);
    }
};
exports.runPayroll = runPayroll;
