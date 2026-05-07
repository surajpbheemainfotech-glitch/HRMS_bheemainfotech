import { renderTemplate } from "../renderer/renderTemplate.js";

type InterviewInvitationBuilderProps = {
  candidate_name: string;
  job_title: string;
  department: string;
  start_time: string;
  duration_minutes: string;
  interview_date: string;
  interview_mode: string;
  interview_type: string;
  interviewer_name: string;
  meeting_link: string;
  location: string;
  instructions: string;
  documents_to_bring: string;
  confirmation_deadline: string;
  hr_contact: string;
};

type NextRoundInvitationBuilderProps = {
  position: string;
  candidate_name: string;
  round_number: string;
  last_interview_date: string;
  last_round_type: string;
  last_interviewer_name: string;
  new_date: string;
  duration_minutes: string;
  interview_mode: string;
  venue: string;
  documents_to_prepare: string;
  confirmation_deadline: string;
};

type InterviewRescheduledBuilderProps = {
  candidate_name: string;
  job_title: string;
  new_date: string;
  new_time: string;
  duration_minutes: string;
  interview_mode: string;
   meeting_link: string;
  reason: string;
  instructions: string;
  confirmation_deadline: string;
};



export const buildInterviewInvitationTemplate = (
  data: InterviewInvitationBuilderProps
) => {

  return renderTemplate({
    templateName: "interviewInvitation.html",

    variables: {

      candidate_name: data.candidate_name,
      job_title: data.job_title,
      department: data.department,
      start_time: data.start_time,
      duration_minutes: data.duration_minutes,
      interview_date: data.interview_date,
      interview_mode: data.interview_mode,
      interview_type: data.interview_type,
      interviewer_name: data.interviewer_name,
      meeting_link: data.meeting_link,
      location: data.location,
      instructions: data.instructions,
      documents_to_bring: data.documents_to_bring,
      confirmation_deadline: data.confirmation_deadline,
      hr_contact: data.hr_contact,
    },
  });
};

export const buildNextRoundInvitationTemplate = (
  data: NextRoundInvitationBuilderProps
) => {

  return renderTemplate({
    templateName: "nextRoundInvitation.html",

    variables: {

      position: data.position,
      candidate_name: data.candidate_name,
      round_number: data.round_number,
      last_interview_date: data.last_interview_date,
      last_round_type: data.last_round_type,
      last_interviewer_name: data.last_interviewer_name,
      new_date: data.new_date,
      duration_minutes: data.duration_minutes,
      interview_mode: data.interview_mode,
      venue: data.venue,
      documents_to_prepare: data.documents_to_prepare,
      confirmation_deadline: data.confirmation_deadline,
    },
  });
};

export const buildInterviewRescheduledTemplate = (
  data: InterviewRescheduledBuilderProps
) => {

  return renderTemplate({
    templateName: "interviewRescheduled.html",

    variables: {

      candidate_name: data.candidate_name,
      job_title: data.job_title,
      new_date: data.new_date,
      new_time: data.new_time,
      duration_minutes: data.duration_minutes,
      interview_mode: data.interview_mode,
      reason: data.reason,
      instructions: data.instructions,
      confirmation_deadline: data.confirmation_deadline,
    },
  });
};
