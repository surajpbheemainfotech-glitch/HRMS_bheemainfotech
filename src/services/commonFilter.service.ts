import sql from "../config/database.config.js";

export const buildDateFilter = (
  filter?: string,
  from?: string,
  to?: string,
  column: "check_in" | "task_date" = "check_in"
) => {

  const col = column === "check_in" ? sql`a.check_in` : sql`et.task_date`;

  // TODAY
  if (filter === "today") {
    return sql`AND DATE(${col}) = CURRENT_DATE`;
  }

  // WEEK (last 7 days)
  if (filter === "week") {
    return sql`AND ${col} >= CURRENT_DATE - INTERVAL '7 days'`;
  }

  // CURRENT MONTH (FIXED)
  if (filter === "month") {
    return sql`
      AND DATE_TRUNC('month', ${col}) = DATE_TRUNC('month', CURRENT_DATE)
    `;
  }

  // CURRENT YEAR
  if (filter === "year") {
    return sql`
      AND DATE_TRUNC('year', ${col}) = DATE_TRUNC('year', CURRENT_DATE)
    `;
  }

  // 🔥 RANGE (FIXED + SAFE)
  if (filter === "range" && from && to) {
    return sql`
      AND DATE(${col}) BETWEEN ${from} AND ${to}
    `;
  }

  return sql``;
};