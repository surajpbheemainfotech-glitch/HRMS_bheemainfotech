"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildCandidateRejectedTemplate = exports.buildCandidateSelectedTemplate = void 0;
const renderTemplate_js_1 = require("../renderer/renderTemplate.js");
const buildCandidateSelectedTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
        templateName: "candidateSelected.html",
        variables: {
            candidate_name: data.candidate_name,
            position: data.position,
            department: data.department,
            next_steps: data.next_steps,
            documents_required: data.documents_required,
            poc: data.poc,
            response_deadline: data.response_deadline
        },
    });
};
exports.buildCandidateSelectedTemplate = buildCandidateSelectedTemplate;
const buildCandidateRejectedTemplate = (data) => {
    return (0, renderTemplate_js_1.renderTemplate)({
        templateName: "candidateRejected.html",
        variables: {
            candidate_name: data.candidate_name,
            position: data.position,
            optional_feedback: data.optional_feedback,
        },
    });
};
exports.buildCandidateRejectedTemplate = buildCandidateRejectedTemplate;
