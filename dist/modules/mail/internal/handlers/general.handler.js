"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendGeneralEmployeeNotificationMail = void 0;
const general_builder_js_1 = require("../../internal/builders/general.builder.js");
const sendGeneralEmployeeNotificationMail = async (data) => {
    const html = (0, general_builder_js_1.buildGeneralEmployeeNotificationTemplate)({
        employee_id: data.employee_id,
        recipient_mode: data.recipient_mode,
        recipient_group: data.recipient_group || "",
        categories: data.categories,
        subject: data.subject,
        body: data.body,
        attachment_note: data.attachment_note || "",
        action_required: data.action_required || "",
        closing_remarks: data.closing_remarks || "",
    });
    return html;
};
exports.sendGeneralEmployeeNotificationMail = sendGeneralEmployeeNotificationMail;
