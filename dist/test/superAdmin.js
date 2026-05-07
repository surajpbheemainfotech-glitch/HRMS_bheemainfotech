"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDummyEmployees = exports.getDummyEmployeesAttendance = void 0;
const getDummyEmployeesAttendance = async (req, res) => {
    try {
        const { filter, from, to, employee_id } = req.query;
        const EMPLOYEE_COUNT = 10;
        const DAYS = 30;
        let employees = Array.from({ length: EMPLOYEE_COUNT }, (_, i) => ({
            employee_id: i + 1,
            first_name: `Emp${i + 1}`,
            last_name: "Test",
        }));
        // ✅ FILTER BY EMPLOYEE_ID
        if (employee_id) {
            const empIdNum = Number(employee_id);
            employees = employees.filter((e) => e.employee_id === empIdNum);
        }
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - DAYS);
        const attendance = [];
        let presentCount = 0;
        let absentCount = 0;
        // ✅ DATE FILTER (same logic)
        const applyDateFilter = (date) => {
            const today = new Date();
            if (filter === "today") {
                return date.toDateString() === today.toDateString();
            }
            if (filter === "week") {
                const past = new Date();
                past.setDate(today.getDate() - 7);
                return date >= past;
            }
            if (filter === "month") {
                return (date.getMonth() === today.getMonth() &&
                    date.getFullYear() === today.getFullYear());
            }
            if (filter === "year") {
                return date.getFullYear() === today.getFullYear();
            }
            if (filter === "range" && from && to) {
                const fromDate = new Date(from);
                const toDate = new Date(to);
                return date >= fromDate && date <= toDate;
            }
            return true;
        };
        // 🔥 GENERATE DATA
        for (let d = 0; d < DAYS; d++) {
            const currentDate = new Date(startDate);
            currentDate.setDate(startDate.getDate() + d);
            if (!applyDateFilter(currentDate))
                continue;
            for (const emp of employees) {
                const isPresent = Math.random() > 0.3;
                if (isPresent)
                    presentCount++;
                else
                    absentCount++;
                attendance.push({
                    employee_id: emp.employee_id,
                    first_name: emp.first_name,
                    last_name: emp.last_name,
                    check_in: isPresent
                        ? new Date(new Date(currentDate).setHours(9, Math.floor(Math.random() * 30)))
                        : null,
                    check_out: isPresent
                        ? new Date(new Date(currentDate).setHours(17, Math.floor(Math.random() * 30)))
                        : null,
                    status: isPresent ? "present" : "absent",
                });
            }
        }
        // 🔥 TREND DATA
        const trendMap = {};
        attendance.forEach((a) => {
            const baseDate = a.check_in || a.check_out;
            if (!baseDate)
                return;
            const date = new Date(baseDate).toISOString().split("T")[0];
            if (!trendMap[date]) {
                trendMap[date] = {
                    date,
                    present: 0,
                    total: employees.length, // ✅ important fix
                };
            }
            if (a.status === "present") {
                trendMap[date].present++;
            }
        });
        const trend = Object.values(trendMap).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        return res.status(200).json({
            success: true,
            message: "Dummy attendance fetched",
            data: {
                attendance,
                summary: {
                    present: presentCount,
                    absent: absentCount,
                },
                trend,
            },
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch dummy attendance",
        });
    }
};
exports.getDummyEmployeesAttendance = getDummyEmployeesAttendance;
const getDummyEmployees = async (req, res) => {
    try {
        // 🔹 Step 1: Create dummy attendance first (same idea as previous API)
        const baseEmployees = Array.from({ length: 10 }, (_, i) => ({
            employee_id: i + 1,
            first_name: `Emp${i + 1}`,
            last_name: "Test"
        }));
        const attendance = [];
        for (let i = 0; i < 50; i++) {
            const emp = baseEmployees[Math.floor(Math.random() * baseEmployees.length)];
            attendance.push({
                employee_id: emp.employee_id
            });
        }
        // 🔹 Step 2: Get unique employee_ids from attendance
        const uniqueEmployeeIds = [
            ...new Set(attendance.map(a => a.employee_id))
        ];
        // 🔹 Step 3: Build employee details ONLY for those IDs
        const employees = uniqueEmployeeIds.map((id) => {
            const departments = ["HR", "IT", "Sales", "Finance"];
            const roles = ["employee", "manager"];
            return {
                employee_id: id,
                first_name: `Emp${id}`,
                last_name: "Test",
                email: `emp${id}@test.com`,
                phone: `99999${1000 + id}`,
                job_title: roles[Math.floor(Math.random() * roles.length)],
                salary: 20000 + Math.floor(Math.random() * 30000),
                status: Math.random() > 0.1 ? "active" : "inactive",
                profile_image: null,
                date_of_birth: "1995-01-01",
                hire_date: "2023-01-01",
                department_name: departments[Math.floor(Math.random() * departments.length)],
                role_name: roles[Math.floor(Math.random() * roles.length)]
            };
        });
        return res.status(200).json({
            success: true,
            message: "Dummy employees fetched successfully",
            data: employees
        });
    }
    catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch employees"
        });
    }
};
exports.getDummyEmployees = getDummyEmployees;
