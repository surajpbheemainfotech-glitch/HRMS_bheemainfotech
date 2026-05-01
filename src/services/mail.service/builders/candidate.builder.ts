import { renderTemplate } from "../renderer/renderTemplate.js";

type CandidateSelectedBuilderProps = {
  company_logo: string;
  candidate_name: string;
  company_name: string;
  job_title: string;
  offer_link: string;
};


type CandidateRejectedBuilderProps = {
  company_logo: string;
  candidate_name: string;
  company_name: string;
  job_title: string;
};

export const buildCandidateSelectedTemplate = (
  data: CandidateSelectedBuilderProps
) => {

  return renderTemplate({
    templateName: "candidateSelected.html",

    variables: {
      company_logo: data.company_logo,
      candidate_name: data.candidate_name,
      company_name: data.company_name,
      job_title: data.job_title,
      offer_link: data.offer_link,
    },
  });
};


export const buildCandidateRejectedTemplate = (
  data: CandidateRejectedBuilderProps
) => {

  return renderTemplate({
    templateName: "candidateRejected.html",

    variables: {
      company_logo: data.company_logo,
      candidate_name: data.candidate_name,
      company_name: data.company_name,
      job_title: data.job_title,
    },
  });
};