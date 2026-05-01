// src/services/mail/handlers/candidateSelected.handler.ts

import sql from "../../../config/db.config.js";

import {
  buildCandidateSelectedTemplate
} from "../builders/index.js";



export const buildCandidateSelectedMail =
async ({
  interview_id,
  payload,
}: any) => {

  const interview = await sql`
    SELECT
      i.*,
      j.title AS job_title

    FROM interviews i

    LEFT JOIN jobs j
    ON i.job_id = j.job_id

    WHERE i.interview_id =
    ${interview_id}
  `;



  if (interview.length === 0) {
    throw new Error(
      "Interview not found"
    );
  }

  const data = interview[0];



  return {

    subject:
      `Congratulations - ${data.job_title}`,

    html:
      buildCandidateSelectedTemplate({

        candidate_name:
          data.candidate_name,

        company_name:
          payload.company_name,

        job_title:
          data.job_title,

        offer_link:
          payload.offer_link,
      }),
  };
};