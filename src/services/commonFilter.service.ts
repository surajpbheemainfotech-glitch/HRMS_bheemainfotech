import sql from "../config/database.config.js";

export const buildDateFilter = (
  filter?: string,
  from?: string,
  to?: string,
  column: "check_in" | "task_date" = "check_in"
) => {

  if (column === "check_in") {
    if (filter === "today") {
      return sql`AND DATE(a.check_in) = CURRENT_DATE`;
    }
    if (filter === "week") {
      return sql`AND a.check_in >= CURRENT_DATE - INTERVAL '7 days'`;
    }
    if (filter === "month") {
      return sql`AND a.check_in >= CURRENT_DATE - INTERVAL '1 month'`;
    }
    if (filter === "year") {
      return sql`AND a.check_in >= CURRENT_DATE - INTERVAL '1 year'`;
    }
    if (filter === "range" && from && to) {
      return sql`AND DATE(a.check_in) BETWEEN ${from} AND ${to}`;
    }
  }

  if (column === "task_date") {
    if (filter === "today") {
      return sql`AND DATE(et.task_date) = CURRENT_DATE`;
    }
    if (filter === "week") {
      return sql`AND et.task_date >= CURRENT_DATE - INTERVAL '7 days'`;
    }
    if (filter === "month") {
      return sql`AND et.task_date >= CURRENT_DATE - INTERVAL '1 month'`;
    }
    if (filter === "year") {
      return sql`AND et.task_date >= CURRENT_DATE - INTERVAL '1 year'`;
    }
    if (filter === "range" && from && to) {
      return sql`AND et.task_date BETWEEN ${from} AND ${to}`;
    }
  }

  return sql``;
};