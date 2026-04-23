import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined");
}

const sql = neon(process.env.DATABASE_URL);

export const db = {
  query: async (strings: TemplateStringsArray, ...values: any[]) => {
    try {
      return await sql(strings, ...values);
    } catch (error: any) {
      console.error("DB Error:", error.message);
      throw error;
    }
  }
};

export default sql;