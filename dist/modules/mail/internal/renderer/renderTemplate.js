"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderTemplate = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const renderTemplate = ({ templateName, variables, }) => {
    const filePath = path_1.default.join(process.cwd(), "src/modules/mail/internal/templates", templateName);
    let template = fs_1.default.readFileSync(filePath, "utf8");
    for (const [key, value] of Object.entries(variables)) {
        template = template.replace(new RegExp(`{{${key}}}`, "g"), String(value));
    }
    return template;
};
exports.renderTemplate = renderTemplate;
