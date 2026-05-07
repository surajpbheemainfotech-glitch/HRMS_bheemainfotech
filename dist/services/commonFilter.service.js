"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildDateFilter = void 0;
const database_config_js_1 = __importDefault(require("../config/database.config.js"));
const buildDateFilter = (filter, from, to, column = "check_in", alias = "a") => {
    const colMap = {
        check_in: {
            a: (0, database_config_js_1.default) `a.check_in`,
            et: (0, database_config_js_1.default) `et.check_in`,
        },
        task_date: {
            a: (0, database_config_js_1.default) `a.task_date`,
            et: (0, database_config_js_1.default) `et.task_date`,
        },
        created_at: {
            a: (0, database_config_js_1.default) `a.created_at`,
            et: (0, database_config_js_1.default) `et.created_at`,
            l: (0, database_config_js_1.default) `l.created_at`,
        },
    };
    // ✅ SAFE ACCESS (main fix)
    const col = colMap[column][alias] ||
        colMap[column].a;
    // TODAY
    if (filter === "today") {
        return (0, database_config_js_1.default) `AND DATE(${col}) = CURRENT_DATE`;
    }
    // WEEK
    if (filter === "week") {
        return (0, database_config_js_1.default) `AND ${col} >= CURRENT_DATE - INTERVAL '7 days'`;
    }
    // MONTH
    if (filter === "month") {
        return (0, database_config_js_1.default) `
      AND DATE_TRUNC('month', ${col}) = DATE_TRUNC('month', CURRENT_DATE)
    `;
    }
    // YEAR
    if (filter === "year") {
        return (0, database_config_js_1.default) `
      AND DATE_TRUNC('year', ${col}) = DATE_TRUNC('year', CURRENT_DATE)
    `;
    }
    // RANGE
    if (filter === "range" && from && to) {
        return (0, database_config_js_1.default) `
      AND DATE(${col}) BETWEEN ${from} AND ${to}
    `;
    }
    return (0, database_config_js_1.default) ``;
};
exports.buildDateFilter = buildDateFilter;
