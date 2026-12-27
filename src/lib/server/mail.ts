import nodemailer from 'nodemailer';
import { SMTP_FROM, SMTP_HOST, SMTP_PASS, SMTP_PORT, SMTP_USER } from '$app/env/private';
import { appOrigin } from '#lib/server/appOrigin.js';

const transporter = SMTP_HOST
	? nodemailer.createTransport({
			host: SMTP_HOST,
			port: Number(SMTP_PORT),
			secure: Number(SMTP_PORT) === 465,
			auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined
		})
	: null;

// Album and display names are free text, so they must not reach an email as markup.
function escapeHtml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

// Inline styles and no images: the look has to survive every mail client, and loading anything
// from the server would tell it when the email was opened.
function layout(content: string): string {
	return `<div style="font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#1b1f26;max-width:30em">${content}</div>`;
}

function button(href: string, label: string): string {
	return `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:#1b1f26;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:12px">${label}</a></p>`;
}

export async function sendMagicLinkEmail(
	email: string,
	token: string,
	code: string
): Promise<void> {
	const link = `${appOrigin}/login/verify?token=${token}`;

	if (!transporter) {
		// No SMTP configured (local dev) - print the link and code instead of sending them.
		console.log(`[mail] magic link for ${email}: ${link} (code: ${code})`);
		return;
	}

	await transporter.sendMail({
		from: SMTP_FROM,
		to: email,
		subject: `Your Yangle login code: ${code}`,
		text: `Sign in to Yangle: ${link}\n\nOr enter this code where you asked for it: ${code}\n\nThe link and the code work once and expire in 15 minutes. If you didn't ask for them, you can ignore this email.`,
		html: layout(
			`<p>Enter this code where you asked for it:</p><p style="margin:16px 0;font-size:32px;font-weight:700;letter-spacing:0.18em">${code}</p><p>Or sign in on this device:</p>${button(link, 'Sign in to Yangle')}<p style="color:#5c6470;font-size:14px">The link and the code work once and expire in 15 minutes. If you didn't ask for them, you can ignore this email.</p>`
		)
	});
}

// Notifies someone they've been given (email-based) access to an album - just a heads-up, not
// itself the access grant (the `album_shares` row is already written by the time this is called).
// The link leads to the album, through the sign-in if necessary.
export async function sendAlbumShareEmail(
	email: string,
	album: { id: number; name: string },
	inviterName: string
): Promise<void> {
	const link = `${appOrigin}/albums/${album.id}`;
	const about = `${appOrigin}/about`;

	if (!transporter) {
		console.log(`[mail] "${album.name}" shared with ${email} by ${inviterName}: ${link}`);
		return;
	}

	await transporter.sendMail({
		from: SMTP_FROM,
		to: email,
		subject: `${inviterName} shared "${album.name}" with you on Yangle`,
		text: `${inviterName} shared the photo album "${album.name}" with you and would like you to help sort it.\n\nOpen the album: ${link}\nYou sign in with this email address. There is no password.\n\nWhat Yangle is and what happens to your data: ${about}`,
		html: layout(
			`<p><strong>${escapeHtml(inviterName)}</strong> shared the photo album <strong>${escapeHtml(album.name)}</strong> with you and would like you to help sort it.</p>${button(link, 'Open the album')}<p>You sign in with this email address. There is no password.</p><p style="color:#5c6470;font-size:14px">Never heard of Yangle? <a href="${about}" style="color:#5c6470">What it is and what happens to your data</a>.</p>`
		)
	});
}
