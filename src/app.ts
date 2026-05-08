import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRouter from "./modules/auth/auth.route.js";
import adminRouter from "./modules/admin/admin.route.js";
import hrRouter from "./modules/hr/hr.route.js";
import employeeRouter from "./modules/employee/employee.route.js";
import sharedRouter from "./modules/shared/shared.route.js";

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = [
      "https://hrms.bheemainfotech.in",        // production frontend
      "https://api.bheemainfotech.in",          // your API domain if it calls itself
      "http://localhost:3000",                   // local dev
      "http://localhost:7000",                   // local dev (alt port)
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

app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/hr", hrRouter);
app.use("/api/employee", employeeRouter);
app.use("/api/core", sharedRouter)

export default app;
