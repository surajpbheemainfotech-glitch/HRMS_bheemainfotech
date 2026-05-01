// src/services/mail/builders/offerLetter.builder.ts

import { renderTemplate }
from "../renderer/renderTemplate.js";

type OfferLetterBuilderProps = {
  company_logo: string;
  candidate_name: string;
  company_name: string;
  job_title: string;
  department: string;
  joining_date: string;
  work_location: string;
  salary_package: string;
  offer_letter_link: string;
  acceptance_deadline: string;
};

type JoiningInstructionsBuilderProps = {
  company_logo: string;
  company_name: string;
  employee_name: string;
  job_title: string;
  joining_date: string;
  reporting_time: string;
  office_location: string;
  reporting_manager: string;
  required_documents: string;
  onboarding_link: string;
};

export const buildOfferLetterTemplate = (
  data: OfferLetterBuilderProps
) => {

  return renderTemplate({
    templateName: "offerLetter.html",

    variables: {
      company_logo: data.company_logo,
      candidate_name: data.candidate_name,
      company_name: data.company_name,
      job_title: data.job_title,
      department: data.department,
      joining_date: data.joining_date,
      work_location: data.work_location,
      salary_package: data.salary_package,
      offer_letter_link: data.offer_letter_link,
      acceptance_deadline: data.acceptance_deadline,
    },
  });
};

export const buildJoiningInstructionsTemplate = (
  data: JoiningInstructionsBuilderProps
) => {

  return renderTemplate({
    templateName: "joiningInstructions.html",

    variables: {
      company_logo: data.company_logo,
      company_name: data.company_name,
      employee_name: data.employee_name,
      job_title: data.job_title,
      joining_date: data.joining_date,
      reporting_time: data.reporting_time,
      office_location: data.office_location,
      reporting_manager: data.reporting_manager,
      required_documents: data.required_documents,
      onboarding_link: data.onboarding_link,
    },
  });
};