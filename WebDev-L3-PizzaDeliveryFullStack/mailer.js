const nodemailer = require('nodemailer');

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_PORT === '465',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      })
    : nodemailer.createTransport({ jsonTransport: true });   // dev: nothing is really sent
  return transporter;
}

async function sendMail({ to, subject, text }) {
  const info = await getTransporter().sendMail({
    from: process.env.MAIL_FROM || 'Pizza App <no-reply@localhost>', to, subject, text,
  });
  if (!process.env.SMTP_HOST) console.log(`\n[DEV EMAIL] To: ${to}\nSubject: ${subject}\n${text}\n`);
  return info;
}

module.exports = { sendMail };