import type { Request, Response } from 'express';
import nodemailer from 'nodemailer';

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export async function getNotificationStatus(_req: Request, res: Response) {
  const configured = Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
  res.json({
    configured,
    smtpHost: process.env.SMTP_HOST?.trim() || '',
    alertRecipient: process.env.ADMIN_ALERT_EMAIL?.trim() || 'net2outlawzz@gmail.com',
  });
}

export async function handleInquiryNotification(req: Request, res: Response) {
  // Honeypot spam protection
  if (typeof req.body?.websiteHoneypot === 'string' && req.body.websiteHoneypot.trim().length > 0) {
    res.status(400).json({ error: 'Spam check failed.' });
    return;
  }

  const fullName = sanitizeText(req.body?.fullName, 120);
  const email = sanitizeText(req.body?.email, 200);
  const phone = sanitizeText(req.body?.phone, 40);
  const company = sanitizeText(req.body?.company, 120);
  const serviceCategory = sanitizeText(req.body?.serviceCategory, 100);
  const budget = sanitizeText(req.body?.budget, 80);
  const timeline = sanitizeText(req.body?.timeline, 80);
  const description = sanitizeText(req.body?.description, 4000);
  const requestType = sanitizeText(req.body?.requestType, 40);
  const relatedProjectTitle = sanitizeText(req.body?.relatedProjectTitle, 160);

  if (fullName.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || description.length < 15) {
    res.status(400).json({ error: 'Invalid inquiry payload.' });
    return;
  }

  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpSecure = process.env.SMTP_SECURE === 'true';
  const recipient = process.env.ADMIN_ALERT_EMAIL?.trim() || 'net2outlawzz@gmail.com';
  const fromAddress = process.env.SMTP_FROM?.trim() || smtpUser || 'no-reply@outlawz.automation';

  if (!smtpHost || !smtpUser || !smtpPass) {
    res.json({
      validated: true,
      delivered: false,
      reason: 'SMTP credentials are not configured in server secrets.',
    });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: fromAddress,
      to: recipient,
      replyTo: email,
      subject: `[OutLawZ Inquiry] ${serviceCategory} — ${fullName}`,
      text: [
        `New Client Inquiry for OutLawZ Automation`,
        `----------------------------------------`,
        `Name: ${fullName}`,
        `Email: ${email}`,
        `Phone / WhatsApp: ${phone || 'Not provided'}`,
        `Company: ${company || 'N/A'}`,
        `Type: ${requestType === 'remix_improvement' ? 'Existing Project Remix / Improvement' : 'New Project'}`,
        relatedProjectTitle ? `Related Project: ${relatedProjectTitle}` : '',
        `Service: ${serviceCategory}`,
        `Budget: ${budget}`,
        `Timeline: ${timeline}`,
        ``,
        `Project Brief:`,
        description,
      ]
        .filter(Boolean)
        .join('\n'),
    });

    res.json({ validated: true, delivered: true });
  } catch (error) {
    console.error('SMTP delivery error:', error);
    res.json({
      validated: true,
      delivered: false,
      reason: 'Inquiry saved; email notification could not be delivered via SMTP.',
    });
  }
}
