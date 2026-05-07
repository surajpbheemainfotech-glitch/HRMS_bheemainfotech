import { Request, Response } from "express";
import sql from "../../config/database.config.js";
import {
    ApiResponse, createAuditLog, validateFields,
    mail_constant_keys, sendMail,
    sendGeneralEmployeeNotificationMail, sendInterviewInvitationMail,
    sendInterviewRescheduledMail, sendJoiningInstructionsMail, sendSelectedCandidateMail,
    sendNextRoundInvitationMail, sendOfferLetterMail, sendRejectedCandidateMail,
} from "./index.js";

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

            case mail_constant_keys.NEXT_ROUND_INVITATION:
                html = await sendNextRoundInvitationMail(data.data);
                break;

            case mail_constant_keys.CANDIDATE_SELECTED:
                html = await sendSelectedCandidateMail(data.data);
                break;

            case mail_constant_keys.CANDIDATE_REJECTION:
                html = await sendRejectedCandidateMail(data.data);
                break;

            case mail_constant_keys.OFFER_LETTER:
                html = await sendOfferLetterMail(data.data);
                break;

            case mail_constant_keys.JOINING_INSTRUCTIONS:
                html = await sendJoiningInstructionsMail(data.data);
                break;

            case mail_constant_keys.GENERAL_EMPLOYEE_NOTIFICATION: {

                html = await sendGeneralEmployeeNotificationMail(data.data);

                let recipientEmails: string[] = [];

                if (data.data.recipient_mode === "individual") {

                    if (!data.to_email) {
                        return ApiResponse.error(
                            res,
                            "Recipient email is required",
                            400
                        );
                    }

                    recipientEmails = [data.to_email];
                }


                if (data.data.recipient_mode === "group") {


                    if (data.data.recipient_group === "All employees") {

                        const employees = await sql`
                            SELECT email
                            FROM employees
                            WHERE email IS NOT NULL
                        `;

                        recipientEmails = employees
                            .map((e: any) => e.email)
                            .filter(Boolean);
                    }


                    else if (
                        data.data.recipient_group === "Department-wise"
                    ) {

                        if (!data.data.department_id) {
                            return ApiResponse.error(
                                res,
                                "Department ID is required",
                                400
                            );
                        }

                        const employees = await sql`
                            SELECT email
                            FROM employees
                            WHERE department_id = ${Number(data.data.department_id)}
                            AND email IS NOT NULL
                        `;

                        recipientEmails = employees
                            .map((e: any) => e.email)
                            .filter(Boolean);
                    }

                    else if (
                        data.data.recipient_group === "New joiners"
                    ) {

                        const employees = await sql`
                            SELECT email
                            FROM employees
                            WHERE hire_date >= NOW() - INTERVAL '30 days'
                            AND email IS NOT NULL
                        `;

                        recipientEmails = employees
                            .map((e: any) => e.email)
                            .filter(Boolean);
                    }
                }

                if (!recipientEmails.length) {
                    return ApiResponse.error(
                        res,
                        "No recipients found",
                        400
                    );
                }


                await Promise.all(
                    recipientEmails.map((email) =>
                        sendMail({
                            to: email,
                            subject: data.data.subject || data.mail_type,
                            html,
                        })
                    )
                );

                await createAuditLog(
                    Access_key,
                    `Mail Sent : ${data.mail_type}`,
                    data.reference_table,
                    data.reference_id
                );

                return ApiResponse.success(
                    res,
                    "Mail send successfully",
                    {
                        total_recipients: recipientEmails.length,
                    },
                    200
                );
            }

            default:
                return ApiResponse.error(
                    res,
                    "Invalid mail type",
                    400
                );
        }

        if (
            data.mail_type !== mail_constant_keys.GENERAL_EMPLOYEE_NOTIFICATION &&
            !data.to_email
        ) {
            return ApiResponse.error(res, "Recipient email is required", 400);
        }
console.log('attachment check:', {
  has_base64: !!data.data?.offer_letter_base64,
  filename: data.data?.offer_letter_filename,
  base64_length: data.data?.offer_letter_base64?.length,
})
       await sendMail({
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


        await createAuditLog(
            Access_key,
            `Mail Sent : ${data.mail_type}`,
            data.reference_table,
            data.reference_id
        );

        return ApiResponse.success(
            res,
            "Mail send successfully",
            {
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