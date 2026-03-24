import { logger } from '../utils/logger.js';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(options: EmailOptions): Promise<boolean> {
  const { SENDGRID_API_KEY, EMAIL_FROM, EMAIL_FROM_NAME } = process.env;

  if (!SENDGRID_API_KEY) {
    logger.warn('SENDGRID_API_KEY not configured, skipping email');
    return false;
  }

  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: options.to }] }],
        from: {
          email: EMAIL_FROM || 'noreply@buildingsservice.co.il',
          name: EMAIL_FROM_NAME || 'Buildings Service',
        },
        subject: options.subject,
        content: [
          { type: 'text/html', value: options.html },
          ...(options.text ? [{ type: 'text/plain', value: options.text }] : []),
        ],
      }),
    });

    if (!response.ok) {
      logger.warn(`SendGrid API returned ${response.status}`);
      return false;
    }

    return true;
  } catch (err: any) {
    logger.error(`Email send error: ${err.message}`);
    return false;
  }
}

export function buildPaymentReceiptEmail(params: {
  name: string;
  amount: number;
  date: string;
  description: string;
}): string {
  return `
    <div style="font-family: 'Rubik', Arial, sans-serif; direction: rtl; max-width: 600px; margin: 0 auto;">
      <div style="background: #1976d2; padding: 20px; text-align: center;">
        <h1 style="color: white; margin: 0;">ניהול בניינים</h1>
      </div>
      <div style="padding: 30px; background: white;">
        <h2>שלום ${params.name},</h2>
        <p>תשלום בסך <strong>${params.amount} ₪</strong> התקבל בהצלחה.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">תיאור:</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${params.description}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">סכום:</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${params.amount} ₪</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">תאריך:</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${params.date}</td>
          </tr>
        </table>
        <p>תודה רבה!</p>
      </div>
      <div style="background: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #999;">
        Buildings Service - ניהול בניינים
      </div>
    </div>
  `;
}

export function buildPaymentReminderEmail(params: {
  name: string;
  amount: number;
  dueDate: string;
  description: string;
}): string {
  return `
    <div style="font-family: 'Rubik', Arial, sans-serif; direction: rtl; max-width: 600px; margin: 0 auto;">
      <div style="background: #1976d2; padding: 20px; text-align: center;">
        <h1 style="color: white; margin: 0;">ניהול בניינים</h1>
      </div>
      <div style="padding: 30px; background: white;">
        <h2>שלום ${params.name},</h2>
        <p>ברצוננו להזכיר לך על תשלום ממתין:</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">תיאור:</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${params.description}</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">סכום:</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${params.amount} ₪</td>
          </tr>
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">תאריך יעד:</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${params.dueDate}</td>
          </tr>
        </table>
        <p>אנא דאג לביצוע התשלום בהקדם.</p>
      </div>
      <div style="background: #f5f5f5; padding: 15px; text-align: center; font-size: 12px; color: #999;">
        Buildings Service - ניהול בניינים
      </div>
    </div>
  `;
}
