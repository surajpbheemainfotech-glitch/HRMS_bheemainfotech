"use strict";
// src/services/mail/builders/offerLetter.builder.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildJoiningInstructionsTemplate = exports.buildOfferLetterTemplate = void 0;
const renderTemplate_js_1 = require("../renderer/renderTemplate.js");
const buildOfferLetterTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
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
exports.buildOfferLetterTemplate = buildOfferLetterTemplate;
const buildJoiningInstructionsTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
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
exports.buildJoiningInstructionsTemplate = buildJoiningInstructionsTemplate;
