import nodemailer from 'nodemailer';

export const isSmtpConfigured = () => {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
};

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  if (!isSmtpConfigured()) {
    return { delivered: false, reason: 'SMTP not configured' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || 'Smart College Canteen <noreply@canteen.edu>',
    to,
    subject: 'Password Reset — Smart College Canteen',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #1e293b;">
        <h2 style="color: #ea580c;">Smart College Canteen</h2>
        <p>Hi ${name},</p>
        <p>We received a request to reset your password. Click the button below to choose a new password (valid for 15 minutes):</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="background:#ea580c;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a>
        </p>
        <p style="font-size: 13px; color: #64748b;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true };
};
