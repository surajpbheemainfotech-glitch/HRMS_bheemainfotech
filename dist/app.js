"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const cors_1 = __importDefault(require("cors"));
const auth_route_js_1 = __importDefault(require("./modules/auth/auth.route.js"));
const admin_route_js_1 = __importDefault(require("./modules/admin/admin.route.js"));
const hr_route_js_1 = __importDefault(require("./modules/hr/hr.route.js"));
const employee_route_js_1 = __importDefault(require("./modules/employee/employee.route.js"));
const shared_route_js_1 = __importDefault(require("./modules/shared/shared.route.js"));
const mail_route_js_1 = __importDefault(require("./modules/mail/mail.route.js"));
const job_route_js_1 = __importDefault(require("./modules/job/job.route.js"));
const payroll_route_js_1 = __importDefault(require("./modules/payroll/payroll.route.js"));
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: (origin, callback) => {
        const allowedOrigins = [
            "http://localhost:3000",
            "http://10.119.112.145:3000",
            "http://192.168.29.115:3000",
            "http://localhost:7000",
            "http://localhost:5173"
        ];
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        }
        else {
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true,
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.use((0, cookie_parser_1.default)());
app.get("/", (req, res) => {
    res.json({
        status: "🚀 LIVE & KICKING",
        message: "Tezjjaaa system activated ⚡",
        vibe: "😎 chill + 💻 code + 🔥 chaos",
        server: "running like a cheetah 🐆",
        database: "connected 🤝",
        mood: "don’t touch me, I’m deploying 😤🚀",
        hrms: "ready to manage humans & their drama 💼😂",
        bugs: "hiding in fear 👀🐛",
        quote: "Ship fast, fix faster ⚡🔥"
    });
});
app.use("/api/auth", auth_route_js_1.default);
app.use("/api/admin", admin_route_js_1.default);
app.use("/api/hr", hr_route_js_1.default);
app.use("/api/employee", employee_route_js_1.default);
app.use("/api/core", shared_route_js_1.default);
app.use("/api/mail", mail_route_js_1.default);
app.use("/api/job", job_route_js_1.default);
app.use("/api/payroll", payroll_route_js_1.default);
exports.default = app;
