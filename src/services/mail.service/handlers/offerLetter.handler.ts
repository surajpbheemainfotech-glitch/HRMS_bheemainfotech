// src/services/mail/handlers/offerLetter.handler.ts

import {
  buildOfferLetterTemplate
} from "../builders/index.js";



export const buildOfferLetterMail =
async ({
  payload,
}: any) => {

  return {

    subject:
      "Offer Letter",

    html:
      buildOfferLetterTemplate({

        candidate_name:
          payload.candidate_name,

        company_name:
          payload.company_name,

        job_title:
          payload.job_title,

        department:
          payload.department,

        joining_date:
          payload.joining_date,

        work_location:
          payload.work_location,

        salary_package:
          payload.salary_package,

        offer_letter_link:
          payload.offer_letter_link,

        acceptance_deadline:
          payload.acceptance_deadline,
      }),
  };
};