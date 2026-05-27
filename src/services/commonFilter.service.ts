import sql from "../config/database.config.js";

export const buildDateFilter = (
  filter?: string,
  from?: string,
  to?: string,
  column: "check_in" | "task_date" | "created_at" = "check_in",
  alias: "a" | "et" | "b" |"l" = "a"
) => {

  const colMap = {
    check_in: {
      a: sql`a.check_in`,
      et: sql`et.check_in`,
    },
    task_date: {
      a: sql`a.task_date`,
      et: sql`et.task_date`,
    },
    created_at: {
      a: sql`a.created_at`,
      et: sql`et.created_at`,
      l: sql`l.created_at`,
      b: sql`b.created_at`
    },
  };

  // ✅ SAFE ACCESS (main fix)
  const col =
    colMap[column][alias as keyof typeof colMap[typeof column]] ||
    colMap[column].a;

  // TODAY
  if (filter === "today") {
    return sql`AND DATE(${col}) = CURRENT_DATE`;
  }

  // WEEK
  if (filter === "week") {
    return sql`AND ${col} >= CURRENT_DATE - INTERVAL '7 days'`;
  }

  // MONTH
  if (filter === "month") {
    return sql`
      AND DATE_TRUNC('month', ${col}) = DATE_TRUNC('month', CURRENT_DATE)
    `;
  }

  // YEAR
  if (filter === "year") {
    return sql`
      AND DATE_TRUNC('year', ${col}) = DATE_TRUNC('year', CURRENT_DATE)
    `;
  }

  // RANGE
  if (filter === "range" && from && to) {
    return sql`
      AND DATE(${col}) BETWEEN ${from} AND ${to}
    `;
  }

  return sql``;
};