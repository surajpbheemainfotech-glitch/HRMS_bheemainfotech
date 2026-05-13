import { buildGeneralEmployeeNotificationTemplate }
from "../../internal/builders/general.builder.js";


export const sendGeneralEmployeeNotificationMail = async (data: {
  employee_id: string;
  recipient_mode: string;
  recipient_group: string | null;
  categories: string[];
  subject: string;
  body: string;
  attachment_note?: string;
  action_required?: string;
  closing_remarks?: string;
}) => {

  const html = buildGeneralEmployeeNotificationTemplate({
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