"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateFields = void 0;
const validateFields = (data, fields) => {
    const missing = [];
    const cleaned = {};
    for (const field of fields) {
        if (!data[field]) {
            missing.push(field);
        }
        else {
            cleaned[field] = data[field];
        }
    }
    if (missing.length > 0) {
        return { error: `Missing fields: ${missing.join(", ")}` };
    }
    return { error: null, data: cleaned };
};
exports.validateFields = validateFields;
