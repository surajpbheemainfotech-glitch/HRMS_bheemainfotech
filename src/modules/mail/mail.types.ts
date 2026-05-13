export interface Attachment {
  filename: string
  content: string
  encoding: string
  contentType: string
}

export interface SendMailProps {
  to: string
  subject: string
  html: string
  attachments?: Attachment[]
}