
import {
  buildCandidateSelectedTemplate,
  buildCandidateRejectedTemplate,
} from "../../internal/builders/candidate.builder.js";



export const sendSelectedCandidateMail = async (data: {
  candidate_name: string;
  position: string;
  department: string;
  next_steps: string;
  documents_required: string;
  poc: string;
  response_deadline: string;
}) => {

  const html = buildCandidateSelectedTemplate(data);
  return html;
};


export const sendRejectedCandidateMail = async (data: {
  candidate_name: string;
  position: string;
  optional_feedback: string;
}) => {

  const html = buildCandidateRejectedTemplate(data);
  return html;
};