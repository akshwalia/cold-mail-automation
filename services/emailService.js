const nodemailer = require('nodemailer');
const fs = require('fs');
const generalTemplate = require('../templates/emailTemplate');
const referralTemplate = require('../templates/referralTemplate');

// Create reusable transporter
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT),
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

// Send email to a single recipient
const sendEmail = async (options) => {
  const {
    name,
    email,
    positionText,
    jobLink,
    isReferral,
    resumePath,
    resumeOriginalName
  } = options;

  try {
    const transporter = createTransporter();

    // Get personalized email content based on template type
    let emailContent;
    if (isReferral) {
      emailContent = referralTemplate.getReferralEmailContent(name, positionText, jobLink);
    } else {
      emailContent = generalTemplate.getEmailContent(name, positionText, jobLink);
    }

    const { subject, text, html } = emailContent;

    // Prepare email options
    const mailOptions = {
      from: `"${process.env.SENDER_NAME}" <${process.env.SENDER_EMAIL}>`,
      to: email,
      subject: subject,
      text: text,
      html: html,
    };

    // Attach resume if provided
    if (resumePath && fs.existsSync(resumePath)) {
      console.log(`📎 Attaching file: ${resumeOriginalName} from ${resumePath}`);
      mailOptions.attachments = [{
        filename: resumeOriginalName || 'resume.pdf',
        path: resumePath
      }];
    } else if (resumePath) {
      console.warn(`⚠️  Resume file not found at path: ${resumePath}`);
    }

    // Send email
    const info = await transporter.sendMail(mailOptions);

    console.log(`Message sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending email to ${email}:`, error);
    throw error;
  }
};

// Verify SMTP connection
const verifyConnection = async () => {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('✅ SMTP server is ready to send emails');
    return true;
  } catch (error) {
    console.error('❌ SMTP server connection failed:', error.message);
    return false;
  }
};

module.exports = {
  sendEmail,
  verifyConnection,
};
