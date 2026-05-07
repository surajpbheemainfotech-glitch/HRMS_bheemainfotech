"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_middleware_js_1 = require("../../middlewares/auth.middleware.js");
const checkrole_middleware_js_1 = require("../../middlewares/checkrole.middleware.js");
const employee_controller_js_1 = require("./employee.controller.js");
const employeeRouter = express_1.default.Router();
employeeRouter.use(auth_middleware_js_1.authorization, (0, checkrole_middleware_js_1.checkRole)(["employee", "intern"]));
employeeRouter.post("/apply_leave", employee_controller_js_1.applyLeave);
employeeRouter.post("/daily_task", employee_controller_js_1.createDailyTask);
employeeRouter.post("/should_be", employee_controller_js_1.createRequest);
employeeRouter.get("/leave_status", employee_controller_js_1.checkLeaveStatus);
employeeRouter.get("/leave_summary", employee_controller_js_1.getLeaveSummary);
employeeRouter.get("/attendance", employee_controller_js_1.getAttendance);
employeeRouter.get("/my_team", employee_controller_js_1.getTeamDetails);
exports.default = employeeRouter;
