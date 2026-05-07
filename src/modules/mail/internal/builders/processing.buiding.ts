// src/services/mail/builders/offerLetter.builder.ts

import { renderTemplate }
from "../renderer/renderTemplate.js";

type OfferLetterBuilderProps = {
  candidate_name: string;
  job_title: string;
  department: string;
  salary_package: string;
  joining_date: string;
  work_location: string;
  employment_type: string;
  work_mode: string;
  acceptance_deadline: string;
  terms_conditions: string;
  documents_to_submit: string;
  offer_letter_note: string;
  hr_contact: string;
};

type JoiningInstructionsBuilderProps = {
  company_name: string;
  employee_id: string;
  job_designation: string;
  department: string;
  joining_date: string;
  reporting_time: string;
  office_location: string;
  manager_contact:string;
  reporting_manager: string;
  documents_to_bring: string;
  day1_instructions: string;
  hr_contact: string;
};

export const buildOfferLetterTemplate = (
  data: OfferLetterBuilderProps
) => {

  return renderTemplate({
    templateName: "offerLetter.html",

    variables: {

      candidate_name: data.candidate_name,
      job_title: data.job_title,
      department: data.department,
      salary_package: data.salary_package,
      joining_date: data.joining_date,
      work_location: data.work_location,
      employment_type: data.employment_type,
      work_mode: data.work_mode,
      acceptance_deadline: data.acceptance_deadline,
      terms_conditions: data.terms_conditions,
      documents_to_submit: data.documents_to_submit,
      offer_letter_note: data.offer_letter_note,
      hr_contact: data.hr_contact,
    },
  });
};

export const buildJoiningInstructionsTemplate = (
  data: JoiningInstructionsBuilderProps
) => {

  return renderTemplate({
    templateName: "joiningInstructions.html",

    variables: {

      company_name: data.company_name,
      employee_id: data.employee_id,
      job_designation: data.job_designation,
      department: data.department,
      joining_date: data.joining_date,
      reporting_time: data.reporting_time,
      office_location: data.office_location,
      manager_contact: data.manager_contact,
      reporting_manager: data.reporting_manager,
      documents_to_bring: data.documents_to_bring,
      day1_instructions: data.day1_instructions,
      hr_contact: data.hr_contact,
    },
  });
};
