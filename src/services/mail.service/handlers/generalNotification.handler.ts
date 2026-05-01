// src/services/mail/handlers/generalNotification.handler.ts

import {
  buildGeneralEmployeeNotificationTemplate
} from "../builders/index.js";



export const buildGeneralNotificationMail =
async ({
  payload,
}: any) => {

  return {

    subject:
      payload.email_title,

    html:
      buildGeneralEmployeeNotificationTemplate({

        email_category:
          payload.email_category,

        email_title:
          payload.email_title,

        employee_name:
          payload.employee_name,

        intro_message:
          payload.intro_message,

        section_title:
          payload.section_title,

        main_message:
          payload.main_message,

        button_link:
          payload.button_link,

        button_text:
          payload.button_text,

        company_name:
          payload.company_name,
      }),
  };
};