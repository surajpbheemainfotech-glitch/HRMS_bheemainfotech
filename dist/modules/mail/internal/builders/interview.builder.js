"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildInterviewRescheduledTemplate = exports.buildNextRoundInvitationTemplate = exports.buildInterviewInvitationTemplate = void 0;
const renderTemplate_js_1 = require("../renderer/renderTemplate.js");
const buildInterviewInvitationTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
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
exports.buildInterviewInvitationTemplate = buildInterviewInvitationTemplate;
const buildNextRoundInvitationTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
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
exports.buildNextRoundInvitationTemplate = buildNextRoundInvitationTemplate;
const buildInterviewRescheduledTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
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
exports.buildInterviewRescheduledTemplate = buildInterviewRescheduledTemplate;
