"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const payroll_controller_js_1 = require("./payroll.controller.js");
const payrollRouter = express_1.default.Router();
payrollRouter.post("/test", payroll_controller_js_1.runPayroll);
exports.default = payrollRouter;
