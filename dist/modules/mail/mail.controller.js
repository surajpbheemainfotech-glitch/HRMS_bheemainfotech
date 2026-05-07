"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMails = void 0;
const database_config_js_1 = __importDefault(require("../../config/database.config.js"));
const index_js_1 = require("./index.js");
const sendMails = async (req, res) => {
    const Access_key = req.user?.user_id;
    if (!Access_key) {
        return index_js_1.ApiResponse.error(res, "Access denied", 402);
    }
    try {
        const body = (0, index_js_1.validateFields)(req.body, ["mail_type", "to_email", "data"]);
        if (body.error) {
            return index_js_1.ApiResponse.error(res, body.error, 400);
        }
        const data = body.data;
        let html = "";
        switch (data.mail_type) {
            case index_js_1.mail_constant_keys.INTERVIEW_INVITATION:
                html = await (0, index_js_1.sendInterviewInvitationMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.INTERVIEW_RESCHEDULED:
                html = await (0, index_js_1.sendInterviewRescheduledMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.NEXT_ROUND_INVITATION:
                html = await (0, index_js_1.sendNextRoundInvitationMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.CANDIDATE_SELECTED:
                html = await (0, index_js_1.sendSelectedCandidateMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.CANDIDATE_REJECTION:
                html = await (0, index_js_1.sendRejectedCandidateMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.OFFER_LETTER:
                html = await (0, index_js_1.sendOfferLetterMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.JOINING_INSTRUCTIONS:
                html = await (0, index_js_1.sendJoiningInstructionsMail)(data.data);
                break;
            case index_js_1.mail_constant_keys.GENERAL_EMPLOYEE_NOTIFICATION: {
                html = await (0, index_js_1.sendGeneralEmployeeNotificationMail)(data.data);
                let recipientEmails = [];
                if (data.data.recipient_mode === "individual") {
                    if (!data.to_email) {
                        return index_js_1.ApiResponse.error(res, "Recipient email is required", 400);
                    }
                    recipientEmails = [data.to_email];
                }
                if (data.data.recipient_mode === "group") {
                    if (data.data.recipient_group === "All employees") {
                        const employees = await (0, database_config_js_1.default) `
                            SELECT email
                            FROM employees
                            WHERE email IS NOT NULL
                        `;
                        recipientEmails = employees
                            .map((e) => e.email)
                            .filter(Boolean);
                    }
                    else if (data.data.recipient_group === "Department-wise") {
                        if (!data.data.department_id) {
                            return index_js_1.ApiResponse.error(res, "Department ID is required", 400);
                        }
                        const employees = await (0, database_config_js_1.default) `
                            SELECT email
                            FROM employees
                            WHERE department_id = ${Number(data.data.department_id)}
                            AND email IS NOT NULL
                        `;
                        recipientEmails = employees
                            .map((e) => e.email)
                            .filter(Boolean);
                    }
                    else if (data.data.recipient_group === "New joiners") {
                        const employees = await (0, database_config_js_1.default) `
                            SELECT email
                            FROM employees
                            WHERE hire_date >= NOW() - INTERVAL '30 days'
                            AND email IS NOT NULL
                        `;
                        recipientEmails = employees
                            .map((e) => e.email)
                            .filter(Boolean);
                    }
                }
                if (!recipientEmails.length) {
                    return index_js_1.ApiResponse.error(res, "No recipients found", 400);
                }
                await Promise.all(recipientEmails.map((email) => (0, index_js_1.sendMail)({
                    to: email,
                    subject: data.data.subject || data.mail_type,
                    html,
                })));
                await (0, index_js_1.createAuditLog)(Access_key, `Mail Sent : ${data.mail_type}`, data.reference_table, data.reference_id);
                return index_js_1.ApiResponse.success(res, "Mail send successfully", {
                    total_recipients: recipientEmails.length,
                }, 200);
            }
            default:
                return index_js_1.ApiResponse.error(res, "Invalid mail type", 400);
        }
        if (data.mail_type !== index_js_1.mail_constant_keys.GENERAL_EMPLOYEE_NOTIFICATION &&
            !data.to_email) {
            return index_js_1.ApiResponse.error(res, "Recipient email is required", 400);
        }
        console.log('attachment check:', {
            has_base64: !!data.data?.offer_letter_base64,
            filename: data.data?.offer_letter_filename,
            base64_length: data.data?.offer_letter_base64?.length,
        });
        await (0, index_js_1.sendMail)({
            to: data.to_email,
            subject: data.data?.subject || data.mail_type,
            html,
            attachments: data.data?.offer_letter_base64 ? [
                {
                    filename: data.data.offer_letter_filename ?? 'offer_letter.pdf',
                    content: data.data.offer_letter_base64,
                    encoding: 'base64',
                    contentType: data.data.offer_letter_mimetype ?? 'application/pdf',
                }
            ] : []
        });
        await (0, index_js_1.createAuditLog)(Access_key, `Mail Sent : ${data.mail_type}`, data.reference_table, data.reference_id);
        return index_js_1.ApiResponse.success(res, "Mail send successfully", {
            mail_type: data.mail_type,
            html,
        }, 200);
    }
    catch (error) {
        console.error(error);
        return index_js_1.ApiResponse.error(res, "Something went wrong", 500);
    }
};
exports.sendMails = sendMails;
