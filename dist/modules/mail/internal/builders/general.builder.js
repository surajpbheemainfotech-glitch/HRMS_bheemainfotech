import { renderTemplate } from "../renderer/renderTemplate.js";
export const buildGeneralEmployeeNotificationTemplate = (data) => {
    return renderTemplate({
        templateName: "generalEmployeeNotification.html",
        variables: {
            employee_id: data.employee_id,
            recipient_mode: data.recipient_mode,
            recipient_group: data.recipient_group || "",
            categories: Array.isArray(data.categories)
                ? data.categories.join(",")
                : "",
            subject: data.subject,
            body: data.body,
            attachment_note: data.attachment_note || "",
            action_required: data.action_required || "",
            closing_remarks: data.closing_remarks || "",
        },
    });
};
