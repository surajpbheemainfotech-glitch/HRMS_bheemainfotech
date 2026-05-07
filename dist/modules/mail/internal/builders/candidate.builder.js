import { renderTemplate } from "../renderer/renderTemplate.js";
export const buildCandidateSelectedTemplate = (data) => {
    return renderTemplate({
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
export const buildCandidateRejectedTemplate = (data) => {
    return renderTemplate({
        templateName: "candidateRejected.html",
        variables: {
            candidate_name: data.candidate_name,
            position: data.position,
            optional_feedback: data.optional_feedback,
        },
    });
};
