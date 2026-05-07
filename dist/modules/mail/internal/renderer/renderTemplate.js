import fs from "fs";
import path from "path";
export const renderTemplate = ({ templateName, variables, }) => {
    const filePath = path.join(process.cwd(), "src/modules/mail/internal/templates", templateName);
    let template = fs.readFileSync(filePath, "utf8");
    for (const [key, value] of Object.entries(variables)) {
        template = template.replace(new RegExp(`{{${key}}}`, "g"), String(value));
    }
    return template;
};
