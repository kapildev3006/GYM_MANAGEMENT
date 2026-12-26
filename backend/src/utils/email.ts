import nodemailer from 'nodemailer';

const getTransporter = () => {
  const emailUser = process.env.EMAIL_USER?.trim() || process.env.SMTP_USER?.trim();
  const emailPass =
    process.env.EMAIL_PASS?.replace(/\s+/g, '') || process.env.SMTP_PASS?.trim();

  if (!emailUser || !emailPass) {
    throw new Error(
      'Email credentials are not configured. Set EMAIL_USER/EMAIL_PASS or SMTP_USER/SMTP_PASS.'
    );
  }

  if (emailUser.includes('@gmail.com')) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  if (!smtpHost) {
    throw new Error('SMTP_HOST environment variable is required for non-Gmail email providers.');
  }

  return nodemailer.createTransport({
    host: smtpHost,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    auth: {
      user: emailUser,
      pass: emailPass,
    },
  });
};

const sendEmail = async (mailOptions: any) => {
  const transporter = getTransporter();
  const defaultFrom =
    process.env.EMAIL_FROM?.trim() ||
    `"Gym Management" <${process.env.EMAIL_USER?.trim() || process.env.SMTP_USER?.trim() || 'noreply@example.com'}>`;
  const info = await transporter.sendMail({
    ...mailOptions,
    from: defaultFrom,
  });
  console.log('Message sent: %s', info.messageId);
  if (process.env.SMTP_HOST === 'smtp.ethereal.email') {
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  }
};

export const sendOTP = async (email: string, otp: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Your 2FA Login Code',
    text: `Your login code is: ${otp}. It will expire in 10 minutes.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">Your Two-Factor Authentication Code</h2>
        <p>Please use the following 6-digit code to complete your login.</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #4CAF50; padding: 16px 0;">${otp}</div>
        <p style="color: #777; font-size: 14px;">This code will expire in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
};

export const sendVerificationEmail = async (email: string, code: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Verify Your Email Address',
    text: `Your verification code is: ${code}. It will expire in 10 minutes.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">Welcome to Gym Management!</h2>
        <p>Please use the following 6-digit code to verify your email address and complete your registration.</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #4CAF50; padding: 16px 0;">${code}</div>
        <p style="color: #777; font-size: 14px;">This code will expire in 10 minutes.</p>
      </div>
    `,
  });
};

export const sendPasswordResetOTP = async (email: string, otp: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Password Reset Code',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #6C5CE7; text-align: center;">Reset Your Password</h2>
        <p style="font-size: 16px; color: #333;">You requested to reset your password. Use the verification code below to complete the process.</p>
        <div style="background-color: #f4f4f4; padding: 15px; text-align: center; border-radius: 8px; margin: 20px 0;">
          <strong style="font-size: 24px; letter-spacing: 4px; color: #333;">${otp}</strong>
        </div>
        <p style="font-size: 14px; color: #666;">This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
      </div>
    `,
  });
};

export const sendPasswordResetLink = async (email: string, resetUrl: string) => {
  const safeUrl = resetUrl.replace(/"/g, '&quot;');
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Reset Your Password',
    text: `You requested to reset your password. Open this link to set a new password (valid for 15 minutes): ${resetUrl}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #6C5CE7; text-align: center; margin-top: 0;">Reset Your Password</h2>
        <p style="font-size: 15px; color: #374151; line-height: 1.6;">
          You requested to reset your password. Click the button below to choose a new password.
        </p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${safeUrl}" style="display: inline-block; background-color: #6C5CE7; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 15px; padding: 14px 28px; border-radius: 10px;">
            Reset Password
          </a>
        </div>
        <p style="font-size: 13px; color: #6b7280; word-break: break-all;">
          If the button does not work, copy and paste this link into your browser:<br />
          <a href="${safeUrl}" style="color: #6C5CE7;">${safeUrl}</a>
        </p>
        <p style="font-size: 13px; color: #6b7280;">This link is valid for 15 minutes. If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
};

export const sendWelcomeEmail = async (email: string, name: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Welcome to Gym Management!',
    text: `Welcome ${name}! Your account has been successfully verified.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">Welcome ${name}!</h2>
        <p>Your account has been successfully verified.</p>
        <p>You can now log in and set up your gym to start managing your members, staff, and classes.</p>
      </div>
    `,
  });
};

export const sendPasswordResetEmail = async (email: string, code: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Password Reset Request',
    text: `Your password reset code is: ${code}. It will expire in 15 minutes.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p>You recently requested to reset your password. Use the following 6-digit code to proceed.</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 4px; color: #4CAF50; padding: 16px 0;">${code}</div>
        <p style="color: #777; font-size: 14px;">This code will expire in 15 minutes. If you did not request a password reset, please ignore this email.</p>
      </div>
    `,
  });
};

export const sendNotificationEmail = async (email: string, subject: string, message: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: subject,
    text: message,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">${subject}</h2>
        <p>${message}</p>
      </div>
    `,
  });
};

export const sendSuspensionEmail = async (
  email: string,
  name: string,
  suspensionId: string,
  gymName?: string,
  reason?: string
) => {
  const gymText = gymName ? ` for ${gymName}` : '';
  const gymHtml = gymName ? ` for <strong>${gymName}</strong>` : '';
  const reasonLine = reason?.trim()
    ? `<p><strong>Reason:</strong> ${reason.trim()}</p>`
    : '';
  const reasonText = reason?.trim() ? ` Reason: ${reason.trim()}.` : '';

  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Action Required: Gym Owner Account Suspended',
    text: `Hello ${name}, your gym owner account${gymText} has been suspended.${reasonText} Please contact support using this Unique ID: ${suspensionId}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #d32f2f;">Account Suspended</h2>
        <p>Hello ${name},</p>
        <p>Your gym owner account${gymHtml} has been suspended due to a violation of our terms of service or an unresolved issue.</p>
        ${reasonLine}
        <p>To resolve this issue, please log into your account to access the Support portal, and provide the following Unique Suspension ID:</p>
        <div style="background-color: #f5f5f5; padding: 12px; font-family: monospace; font-size: 16px; margin: 16px 0; text-align: center; border: 1px dashed #ccc;">
          ${suspensionId}
        </div>
        <p>Our Superadmin team will assist you in restoring your account.</p>
      </div>
    `,
  });
};

export const sendReactivationEmail = async (
  email: string,
  name: string,
  gymName?: string
) => {
  const gymText = gymName ? ` (${gymName})` : '';
  const gymHtml = gymName ? ` for <strong>${gymName}</strong>` : '';

  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Suspension Revoked: Your Account Has Been Reactivated!',
    text: `Hello ${name}, good news! Your suspension has been revoked and your gym owner account${gymText} has been reactivated. You can now log in normally.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #4CAF50;">Account Reactivated</h2>
        <p>Hello ${name},</p>
        <p>Good news! The suspension on your gym owner account${gymHtml} has been revoked by the Superadmin team.</p>
        <p>You can now log into your account and resume managing your gym operations.</p>
        <p>Thank you for your patience!</p>
      </div>
    `,
  });
};

export const sendMemberWelcomeEmail = async (email: string, name: string, loginId: string, phone: string, plainPassword: string) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: 'Welcome to the Gym - Your Login Credentials',
    text: `Welcome ${name}! You can log in using either your Email (${loginId}) or Phone (${phone}). Your temporary password is ${plainPassword}.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #333;">Welcome ${name}!</h2>
        <p>Your gym membership account has been successfully created.</p>
        <p>You can log in to the Member App using either your Email or Phone number:</p>
        <div style="background-color: #f4f4f4; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0;"><strong>Login ID (Email):</strong> ${loginId}</p>
          <p style="margin: 10px 0 0 0;"><strong>Login ID (Phone):</strong> ${phone}</p>
          <p style="margin: 10px 0 0 0;"><strong>Temporary Password:</strong> ${plainPassword}</p>
        </div>
        <p style="color: #d9534f; font-weight: bold;">For your security, please change your password immediately after your first login.</p>
      </div>
    `,
  });
};

export const sendMemberSuspensionEmail = async (
  email: string,
  name: string,
  gymName: string,
  reason?: string
) => {
  const reasonLine = reason?.trim()
    ? `<p><strong>Reason:</strong> ${reason.trim()}</p>`
    : '';
  const reasonText = reason?.trim() ? ` Reason: ${reason.trim()}.` : '';

  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: `Membership Suspended — ${gymName}`,
    text: `Hello ${name}, your gym membership account at ${gymName} has been suspended.${reasonText} Please contact ${gymName} for assistance.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #d32f2f;">Membership Account Suspended</h2>
        <p>Hello ${name},</p>
        <p>Your gym membership account at <strong>${gymName}</strong> has been suspended by the gym administrator.</p>
        ${reasonLine}
        <p>While suspended, your Member App access and gym check-ins are temporarily paused. Please contact <strong>${gymName}</strong> if you have any questions or need this resolved.</p>
      </div>
    `,
  });
};

export const sendMemberReactivationEmail = async (
  email: string,
  name: string,
  gymName: string
) => {
  await sendEmail({
    from: '"Gym Management" <noreply@gymmanagement.com>',
    to: email,
    subject: `Membership Reactivated — ${gymName}`,
    text: `Hello ${name}, good news! Your suspension at ${gymName} has been revoked and your gym membership account is active again.`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
        <h2 style="color: #4CAF50;">Membership Reactivated</h2>
        <p>Hello ${name},</p>
        <p>Good news! The suspension on your gym membership account at <strong>${gymName}</strong> has been revoked.</p>
        <p>Your account access and gym services are restored — you can now log in to the Member App as usual.</p>
      </div>
    `,
  });
};
