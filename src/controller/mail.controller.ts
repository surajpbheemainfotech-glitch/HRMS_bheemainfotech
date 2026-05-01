import { Request, Response } from "express";
import ApiResponse from "../utilis/apiResponse.js";
import { buildMailByTemplate } from "../services/mail/handlers/index.js";
import { sendMail } from "../services/mail.service/service/mail.service.js";
import { validateFields } from "../utilis/validateFields.js";


export const handleMail = async ( req: Request, res: Response ) => {

  try {

    const Access_id =
      req.user?.user_id;

    if (!Access_id) {
      return ApiResponse.error( res, "Access denied", 401);
    }

 const body = validateFields(req.body, ["template_key", "to", "interview_id", "payload", "attachments"])

    if (body.error) {
      return ApiResponse.error( res, body.error, 400);
    }
    const data = body.data
    const mail = await buildMailByTemplate({
        data.template_key,
        data.interview_id,
        data.payload,
      });

    await sendMail({
      data.to,
      subject: mail.subject,
      html: mail.html,
data.attachments,
    });



    return ApiResponse.success(
      res,
      "Mail sent successfully",
      200
    );

  } catch (error) {
    console.log(error);
    return ApiResponse.error(
      res,
      error instanceof Error
        ? error.message
        : "Internal server error",
      500
    );
  }
};