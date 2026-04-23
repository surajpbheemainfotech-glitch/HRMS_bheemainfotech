import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

const test = async () => {
  const res = await sql`SELECT 1`;
  console.log(res);
};

test();