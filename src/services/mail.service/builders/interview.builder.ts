import { renderTemplate } from "../renderer/renderTemplate.js";

type InterviewInvitationBuilderProps = {
  company_logo: string;
  candidate_name: string;
  job_title: string;
  company_name: string;
  interview_date: string;
  interview_mode: string;
  interviewer_name: string;
  duration: string;
  confirmation_link: string;
};

type NextRoundInvitationBuilderProps = {
  company_logo: string;
  candidate_name: string;
  company_name: string;
  job_title: string;
  interview_date: string;
  interview_mode: string;
  interviewer_name: string;
  meeting_link: string;
};

export const buildInterviewInvitationTemplate = (
  data: InterviewInvitationBuilderProps
) => {

  return renderTemplate({
    templateName: "interviewInvitation.html",

    variables: {
      company_logo: data.company_logo,
      candidate_name: data.candidate_name,
      job_title: data.job_title,
      company_name: data.company_name,
      interview_date: data.interview_date,
      interview_mode: data.interview_mode,
      interviewer_name: data.interviewer_name,
      duration: data.duration,
      confirmation_link: data.confirmation_link,
    },
  });
};


export const buildNextRoundInvitationTemplate = (
  data: NextRoundInvitationBuilderProps
) => {

  return renderTemplate({
    templateName: "nextRoundInvitation.html",

    variables: {
      company_logo: data.company_logo,
      candidate_name: data.candidate_name,
      company_name: data.company_name,
      job_title: data.job_title,
      interview_date: data.interview_date,
      interview_mode: data.interview_mode,
      interviewer_name: data.interviewer_name,
      meeting_link: data.meeting_link,
    },
  });
};