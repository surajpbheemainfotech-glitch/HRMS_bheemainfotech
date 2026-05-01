import { renderTemplate } from "../renderer/renderTemplate.js";

type GeneralEmployeeNotificationBuilderProps = {
  company_logo: string;
  email_category: string;
  email_title: string;
  employee_name: string;
  intro_message: string;
  section_title: string;
  main_message: string;
  button_link?: string;
  button_text?: string;
  company_name: string;
};

export const buildGeneralEmployeeNotificationTemplate = (
  data: GeneralEmployeeNotificationBuilderProps
) => {

  return renderTemplate({
    templateName:
      "generalEmployeeNotification.html",

    variables: {
      company_logo: data.company_logo,
      email_category: data.email_category,
      email_title: data.email_title,
      employee_name: data.employee_name,
      intro_message: data.intro_message,
      section_title: data.section_title,
      main_message: data.main_message,
      button_link: data.button_link || "",
      button_text: data.button_text || "",
      company_name: data.company_name,
    },
  });
};