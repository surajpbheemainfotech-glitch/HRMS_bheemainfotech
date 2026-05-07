"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendRejectedCandidateMail = exports.sendSelectedCandidateMail = void 0;
const candidate_builder_js_1 = require("../../internal/builders/candidate.builder.js");
const sendSelectedCandidateMail = async (data) => {
    const html = (0, candidate_builder_js_1.buildCandidateSelectedTemplate)(data);
    return html;
};
exports.sendSelectedCandidateMail = sendSelectedCandidateMail;
const sendRejectedCandidateMail = async (data) => {
    const html = (0, candidate_builder_js_1.buildCandidateRejectedTemplate)(data);
    return html;
};
exports.sendRejectedCandidateMail = sendRejectedCandidateMail;
