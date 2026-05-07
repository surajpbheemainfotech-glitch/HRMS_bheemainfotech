import { neon } from '@neondatabase/serverless';

let _sql: ReturnType<typeof neon> | null = null;

const getSql = () => {
  if (!_sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is not defined");
    }
    console.log("Initializing DB...");
    _sql = neon(process.env.DATABASE_URL);
  }
  return _sql;
};

type NeonQuery = (
  strings: TemplateStringsArray,
  ...values: any[]
) => Promise<any>;

const sql = ((strings: TemplateStringsArray, ...values: any[]) => {
  const instance = getSql();
  return instance(strings, ...values);
}) as NeonQuery;

export default sql;