import { neon } from '@neondatabase/serverless';
let _sql = null;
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
const sql = ((strings, ...values) => {
    const instance = getSql();
    return instance(strings, ...values);
});
export default sql;
