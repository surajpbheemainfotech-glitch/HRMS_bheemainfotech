import { renderTemplate } from "../renderer/renderTemplate.js";

type CandidateSelectedBuilderProps = {
  candidate_name: string;
  position: string;
  department: string;
  next_steps: string;
  documents_required: string;
  poc: string;
  response_deadline: string;
};


type CandidateRejectedBuilderProps = {
  candidate_name: string;
  position: string;
  optional_feedback: string;
};

export const buildCandidateSelectedTemplate = (
  data: CandidateSelectedBuilderProps
) => {

  return renderTemplate({
    templateName: "candidateSelected.html",

    variables: {
      candidate_name: data.candidate_name,
      position: data.position,
      department: data.department,
      next_steps: data.next_steps,
      documents_required : data.documents_required,
      poc : data.poc,
      response_deadline : data.response_deadline
    },
  });
};


export const buildCandidateRejectedTemplate = (
  data: CandidateRejectedBuilderProps
) => {

  return renderTemplate({
    templateName: "candidateRejected.html",

    variables: {
      candidate_name: data.candidate_name,
      position: data.position,
      optional_feedback: data.optional_feedback,
    },
  });
};