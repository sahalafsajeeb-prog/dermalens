// One look for every DermaLens email. Tables and inline styles, because mail apps ignore modern CSS.
// supabase/templates/*.html are generated from this file: npm run emails

const FONT = "'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = "#22291a";
const MUTED = "#5b6350";
const GREEN = "#435a22";

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export const paragraph = (html: string) =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:26px;color:${INK};">${html}</p>`;

export const codeBox = (code: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td align="center" bgcolor="#eef2e2" style="padding:24px 12px;border-radius:16px;font-family:Consolas,'Courier New',monospace;font-size:36px;line-height:44px;font-weight:700;letter-spacing:8px;color:${INK};">${code}</td></tr></table>`;

export const button = (label: string, url: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 24px;"><tr><td bgcolor="${GREEN}" style="border-radius:28px;"><a href="${escapeHtml(url)}" style="display:inline-block;padding:15px 32px;font-family:${FONT};font-size:16px;line-height:20px;font-weight:700;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a></td></tr></table>`;

export interface EmailParts {
  /** The grey preview line mail apps show beside the subject. */
  preview: string;
  title: string;
  /** Trusted HTML built from the helpers above. */
  content: string;
  footer: string;
  siteUrl: string;
}

export function emailHtml({ preview, title, content, footer, siteUrl }: EmailParts): string {
  const small = `font-family:${FONT};font-size:13px;line-height:20px;color:${MUTED};`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f4ea;">
<div style="display:none;max-height:0;overflow:hidden;">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f1f4ea">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#2b3520" style="padding:22px 32px;border-radius:20px 20px 0 0;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
<td style="padding-right:12px;"><img src="${siteUrl}/email-logo.png" width="36" height="36" alt="" style="display:block;border:0;"></td>
<td style="font-family:${FONT};font-size:20px;line-height:36px;font-weight:700;color:#ffffff;">DermaLens</td>
</tr></table>
</td></tr>
<tr><td bgcolor="#ffffff" style="padding:36px 32px 20px;">
<h1 style="margin:0 0 16px;font-family:${FONT};font-size:26px;line-height:34px;font-weight:700;color:${INK};">${title}</h1>
${content}
</td></tr>
<tr><td bgcolor="#ffffff" style="padding:20px 32px 28px;border-top:1px solid #e3e8d6;border-radius:0 0 20px 20px;${small}">${footer}</td></tr>
<tr><td align="center" style="padding:20px 32px 0;${small}">DermaLens gives general cosmetic guidance. It does not diagnose.<br><a href="${siteUrl}" style="color:${GREEN};">${siteUrl.replace(/^https?:\/\//, "")}</a></td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}
