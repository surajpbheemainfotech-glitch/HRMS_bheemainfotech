"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const serverless_1 = require("@neondatabase/serverless");
let _sql = null;
const getSql = () => {
    if (!_sql) {
        if (!process.env.DATABASE_URL) {
            throw new Error("DATABASE_URL is not defined");
        }
        console.log("Initializing DB...");
        _sql = (0, serverless_1.neon)(process.env.DATABASE_URL);
    }
    return _sql;
};
const sql = ((strings, ...values) => {
    const instance = getSql();
    return instance(strings, ...values);
});
exports.default = sql;
