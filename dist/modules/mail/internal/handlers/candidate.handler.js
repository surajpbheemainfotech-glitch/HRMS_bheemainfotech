import { buildCandidateSelectedTemplate, buildCandidateRejectedTemplate, } from "../../internal/builders/candidate.builder.js";
export const sendSelectedCandidateMail = async (data) => {
    const html = buildCandidateSelectedTemplate(data);
    return html;
};
export const sendRejectedCandidateMail = async (data) => {
    const html = buildCandidateRejectedTemplate(data);
    return html;
};
