// src/services/mail/handlers/joiningInstructions.handler.ts

import {
  buildJoiningInstructionsTemplate
} from "../builders/index.js";



export const buildJoiningInstructionsMail =
async ({
  payload,
}: any) => {

  return {

    subject:
      "Joining Instructions",

    html:
      buildJoiningInstructionsTemplate({

        company_name:
          payload.company_name,

        employee_name:
          payload.employee_name,

        job_title:
          payload.job_title,

        joining_date:
          payload.joining_date,

        reporting_time:
          payload.reporting_time,

        office_location:
          payload.office_location,

        reporting_manager:
          payload.reporting_manager,

        required_documents:
          payload.required_documents,

        onboarding_link:
          payload.onboarding_link,
      }),
  };
};