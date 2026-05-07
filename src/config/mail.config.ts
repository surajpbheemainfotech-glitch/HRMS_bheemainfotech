import dotenv from 'dotenv'
dotenv.config()
import nodemailer, {
  Transporter
} from "nodemailer";

const transporter: Transporter =
  nodemailer.createTransport({
    host: "smtp.hostinger.com",

    port: 465,

    secure: true,

    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

export default transporter;