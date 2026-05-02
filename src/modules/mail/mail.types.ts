export type MailAttachment = {
  filename: string;
  path: string;
};

export type SendMailProps = {
  to: string;
  subject: string;
  html: string;
  attachments?: MailAttachment[];
};