import dotenv from 'dotenv';
dotenv.config();
import nodemailer from "nodemailer";
const transporter = nodemailer.createTransport({
    host: "smtp.hostinger.com",
    port: 465,
    secure: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
    },
});
export default transporter;
