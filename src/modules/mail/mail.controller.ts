import { Request, Response } from "express";

import ApiResponse from "../../utilis/apiResponse.js";
import { validateFields } from "../../utilis/validateFields.js";

import { mail_constant_keys }
    from "./internal/constants/templateKeys.js";

import {
    sendInterviewInvitationMail,
    sendNextRoundInvitationMail,
    sendInterviewRescheduledMail,
} from "./internal/handlers/interview.handler.js";

import {
    sendSelectedCandidateMail,
    sendRejectedCandidateMail,
} from "./internal/handlers/candidate.handler.js";

import {
    sendOfferLetterMail,
    sendJoiningInstructionsMail,
} from "./internal/handlers/process.handler.js";

import {
    sendGeneralEmployeeNotificationMail,
} from "./internal/handlers/general.handler.js";
import { sendMail } from "./mail.service.js";
import { createAuditLog } from "../../utilis/audit.logs.js";



export const sendMails = async (req: Request, res: Response) => {

    const Access_key = req.user?.user_id;

    if (!Access_key) {
        return ApiResponse.error(res, "Access denied", 402);
    }

    try {

        const body = validateFields(
            req.body,
            ["mail_type", "to_email", "data"]
        );

        if (body.error) {
            return ApiResponse.error(res, body.error, 400);
        }

        const data = body.data;

        let html = "";

        switch (data.mail_type) {


            case mail_constant_keys.INTERVIEW_INVITATION:
                html = await sendInterviewInvitationMail(data.data);
                break;

            case mail_constant_keys.INTERVIEW_RESCHEDULED:
                html = await sendInterviewRescheduledMail(data.data);
                break;


            case mail_constant_keys.CANDIDATE_SELECTED:
                html = await sendSelectedCandidateMail(data.data);
                break;


            case mail_constant_keys.CANDIDATE_REJECTION:
                html = await sendRejectedCandidateMail(data.data);
                break;


            case mail_constant_keys.NEXT_ROUND_INVITATION:
                html = await sendNextRoundInvitationMail(data.data);
                break;


            case mail_constant_keys.OFFER_LETTER:
                html = await sendOfferLetterMail(data.data);
                break;


            case mail_constant_keys.JOINING_INSTRUCTIONS:
                html = await sendJoiningInstructionsMail(data.data);
                break;

            case mail_constant_keys.GENERAL_EMPLOYEE_NOTIFICATION:
                html = await sendGeneralEmployeeNotificationMail(data.data);
                break;


            default:
                return ApiResponse.error(res, "Invalid mail type", 400);
        }


         await sendMail({
           to: data.to_email,
           subject: data.mail_type,
           html,
         });

       await createAuditLog( Access_key, `Mail Sent : ${data.mail_type}`,  data.reference_table,  data.reference_id);
       
        return ApiResponse.success(res, "Mail send successfully", {
            mail_type: data.mail_type,
            html,
        },
            200
        );

    } catch (error) {
        console.error(error);
        return ApiResponse.error(res, "Something went wrong", 500);
    }
};