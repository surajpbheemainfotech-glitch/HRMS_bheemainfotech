import sql from "../../../config/db.config.js";

import {
  buildInterviewInvitationTemplate
} from "../builders/index.js";



export const buildInterviewInvitationMail =
async ({
  interview_id,
  payload,
}: any) => {

  const interview = await sql`
    SELECT
      i.*,
      j.title AS job_title,
      e.first_name,
      e.last_name

    FROM interviews i

    LEFT JOIN jobs j
    ON i.job_id = j.job_id

    LEFT JOIN employees e
    ON i.interviewer_id = e.employee_id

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
      `Interview Invitation - ${data.job_title}`,

    html:
      buildInterviewInvitationTemplate({

        candidate_name:
          data.candidate_name,

        company_name:
          payload.company_name,

        job_title:
          data.job_title,

        interview_date:
          String(data.scheduled_at),

        interview_mode:
          data.interview_mode,

        interviewer_name:
          `${data.first_name} ${data.last_name}`,

        duration:
          payload.duration,

        confirmation_link:
          payload.confirmation_link,
      }),
  };
};