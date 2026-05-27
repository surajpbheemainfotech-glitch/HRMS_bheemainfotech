import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRouter from "./modules/auth/auth.route.js";
import adminRouter from "./modules/admin/admin.route.js";
import hrRouter from "./modules/hr/hr.route.js";
import employeeRouter from "./modules/employee/employee.route.js";
import sharedRouter from "./modules/shared/shared.route.js";
import mailRouter from "./modules/mail/mail.route.js";
import jobRouter from "./modules/job/job.route.js";
import payrollRouter from "./modules/payroll/payroll.route.js";
import attendanceRouter from "./modules/attendance/attendance.route.js";
import bonusRouter from "./modules/bonus/bonus.route.js";
import policyRouter from "./modules/policy/policy.route.js";

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [

      "https://hrms.bheemainfotech.in",        // production frontend
      "https://api.bheemainfotech.in",  
      "https://bheemainfotech.in",               // your API domain if it calls itself
      "http://localhost:3000",                   // local dev
      "http://localhost:7000", 
      "https://hrms-bheemainfotech.vercel.app"                  // local dev (alt port)
    ];

      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    }, 
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/", (req: Request, res: Response) => {
   res.status(200).json({
    success: true,
    message: "HRMS API is running",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get("/api/debug", (req: Request, res: Response) => {
  res.json({
    headers: req.headers,
    origin: req.headers.origin,
    host: req.headers.host,
  });
});

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/hr", hrRouter);
app.use("/api/employee", employeeRouter);
app.use("/api/core", sharedRouter)
app.use("/api/mail", mailRouter)
app.use("/api/job", jobRouter)
app.use("/api/payroll", payrollRouter)
app.use("/api/attendance", attendanceRouter )
app.use("/api/bonus", bonusRouter)
app.use("/api/policy", policyRouter)

app.use("*", (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "HRMS services - Route not found",
  });
});

export default app;