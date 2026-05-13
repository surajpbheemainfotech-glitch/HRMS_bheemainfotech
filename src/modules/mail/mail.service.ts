import transporter  from "../../config/mail.config.js";
import { SendMailProps } from "./mail.types.js";

export const sendMail = async ({
  to,
  subject,
  html,
  attachments = [],
}: SendMailProps) => {

  return await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject,
    html,
    attachments,
  });
};