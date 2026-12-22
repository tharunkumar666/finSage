// The email the owner gets for each Contact form message. Everything a visitor typed is escaped,
// so it is always shown as text and can never become a link, an image or a script.

export interface ContactMessage {
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  created_at: string;
}

const SITE = 'https://fin-sage-olive.vercel.app';
const CATEGORIES: Record<string, string> = {
  privacy: 'Privacy request or complaint',
  general: 'General inquiry',
  support: 'Technical support',
  feature: 'Feature request',
  partnership: 'Partnership',
};

export const escapeHtml = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const indianTime = (value: string): string =>
  `${new Date(value).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} IST`;

export function contactEmail(row: ContactMessage): { subject: string; text: string; html: string } {
  const about = CATEGORIES[row.category] ?? row.category;
  const sent = indianTime(row.created_at);
  const urgent = row.category === 'privacy';
  const note = urgent ? 'Your Privacy Policy promises a reply to this within one month.' : '';
  const reply = `mailto:${encodeURIComponent(row.email)}?subject=${encodeURIComponent(`Re: ${row.subject}`)}`;
  const font = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
  const fact = (label: string, value: string) =>
    `<tr><td style="${font}padding:8px 16px 8px 0;font-size:14px;color:#55625c;vertical-align:top;white-space:nowrap;">${label}</td><td style="${font}padding:8px 0;font-size:14px;color:#0c1b16;word-break:break-word;">${value}</td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>New FinSage message</title></head>
<body style="margin:0;padding:0;background:#f3f1e8;">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(row.name)}: ${escapeHtml(row.message.slice(0, 90))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1e8;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffefa;border:1px solid #d9dccf;border-radius:14px;overflow:hidden;">
  <tr><td style="background:#0c1b16;padding:20px 28px;">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="padding-right:12px;"><img src="${SITE}/finsage-email-logo.png" width="44" height="44" alt="" style="display:block;border:0;border-radius:10px;"></td>
      <td style="${font}font-size:22px;font-weight:700;color:#ffffff;">FinSage</td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:28px 28px 0;">
    <p style="${font}margin:0 0 10px;font-size:14px;color:#55625c;">New message from your Contact page</p>
    <h1 style="${font}margin:0;font-size:22px;line-height:1.35;font-weight:700;color:#0c1b16;word-break:break-word;">${escapeHtml(row.subject)}</h1>
    ${urgent ? `<p style="${font}margin:16px 0 0;padding:12px 14px;background:#fdf0dc;border-radius:8px;font-size:14px;line-height:1.5;color:#5b3a00;">${note}</p>` : ''}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;border-top:1px solid #e4e6dc;border-bottom:1px solid #e4e6dc;">
      ${fact('From', escapeHtml(row.name))}
      ${fact('Email', escapeHtml(row.email))}
      ${fact('About', escapeHtml(about))}
      ${fact('Sent', escapeHtml(sent))}
    </table>
    <h2 style="${font}margin:24px 0 8px;font-size:15px;font-weight:700;color:#0c1b16;">Message</h2>
    <div style="${font}padding:16px 18px;background:#e8f7ee;border-radius:10px;font-size:16px;line-height:1.6;color:#0c1b16;white-space:pre-wrap;word-break:break-word;">${escapeHtml(row.message).replace(/\r?\n/g, '<br>')}</div>
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 28px;"><tr><td style="background:#047a48;border-radius:10px;">
      <a href="${reply}" style="${font}display:inline-block;padding:13px 22px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">Reply to ${escapeHtml(row.name.slice(0, 40))}</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:20px 28px 24px;background:#f7f6ee;border-top:1px solid #e4e6dc;">
    <p style="${font}margin:0 0 8px;font-size:13px;line-height:1.6;color:#55625c;"><strong style="color:#0c1b16;">About FinSage:</strong> a personal-finance workspace for young investors in India, to track investments, debts and goals in rupees. For education, not financial advice.</p>
    <p style="${font}margin:0;font-size:13px;line-height:1.6;color:#55625c;">This was typed by a visitor and is not checked, so be careful with any links or requests for money or passwords. <a href="${SITE}" style="color:#0c1b16;">Open FinSage</a></p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [`New message from the FinSage Contact page`, '', `Subject: ${row.subject}`, `From: ${row.name} <${row.email}>`, `About: ${about}`, `Sent: ${sent}`, ...(note ? ['', note] : []), '', row.message, '', '--', `FinSage: ${SITE}`].join('\n');
  return { subject: `[FinSage ${row.category}] ${row.subject}`, text, html };
}
