import nodemailer from 'nodemailer';

let etherealTransporter = null;

async function getTransporter() {
  if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
    if (process.env.SMTP_HOST) {
      return {
        transporter: nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        }),
        isEthereal: false
      };
    }

    return {
      transporter: nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        }
      }),
      isEthereal: false
    };
  }

  // Fallback to free Ethereal test inbox when SMTP credentials are not yet configured
  if (!etherealTransporter) {
    const testAccount = await nodemailer.createTestAccount();
    etherealTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
  }

  return { transporter: etherealTransporter, isEthereal: true };
}

export async function sendOtpEmail(toEmail, otp, name) {
  const { transporter, isEthereal } = await getTransporter();
  const fromAddress = process.env.EMAIL_USER || 'no-reply@budgetbuddy.app';

  const info = await transporter.sendMail({
    from: `"Budget Buddy" <${fromAddress}>`,
    to: toEmail,
    subject: 'Your Budget Buddy Recovery OTP',
    text: `Hi ${name || 'there'},\n\nYour 6-digit recovery OTP is: ${otp}\n\nThis code expires in 10 minutes. If you did not request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #0b1120; color: #f8fafc; border-radius: 16px; border: 1px solid rgba(255,255,255,0.1);">
        <h2 style="margin: 0 0 8px; color: #a78bfa;">Budget Buddy</h2>
        <p style="margin: 0 0 20px; color: #cbd5e1;">Hi ${name || 'there'}, use the 6-digit code below to reset your password:</p>
        <div style="background: #1e293b; border: 1px solid rgba(139,92,246,0.4); border-radius: 12px; padding: 18px; text-align: center; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #ffffff;">
          ${otp}
        </div>
        <p style="margin: 20px 0 0; font-size: 13px; color: #94a3b8;">
          This code expires in <strong>10 minutes</strong>. If you did not request a password reset, please ignore this email.
        </p>
      </div>
    `
  });

  const previewUrl = isEthereal ? nodemailer.getTestMessageUrl(info) : null;
  if (previewUrl) {
    console.log('📧 Ethereal OTP Preview URL:', previewUrl);
  }
  return { previewUrl, isEthereal };
}
