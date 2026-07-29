import nodemailer from 'nodemailer'
import dotenv from 'dotenv'

dotenv.config()

const BRAND = {
  burgundy: '#6B1C2E',
  gold: '#C4A574',
  cream: '#F7F2EA',
  charcoal: '#2C1810',
  muted: '#6B5B54',
}

let transporter = null

function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
}

function getTransporter() {
  if (!isSmtpConfigured()) return null
  if (transporter) return transporter

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })
  return transporter
}

function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function wrapEmail({ title, bodyHtml, ctaLabel, ctaUrl }) {
  const cta = ctaLabel && ctaUrl
    ? `<p style="margin:24px 0 8px;">
         <a href="${escapeHtml(ctaUrl)}"
            style="display:inline-block;background:${BRAND.burgundy};color:#fff;text-decoration:none;
                   padding:12px 22px;border-radius:10px;font-weight:600;font-size:14px;">
           ${escapeHtml(ctaLabel)}
         </a>
       </p>`
    : ''

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:${BRAND.cream};font-family:Arial,Helvetica,sans-serif;color:${BRAND.charcoal};">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.cream};padding:28px 12px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E8D5B5;">
        <tr>
          <td style="background:${BRAND.burgundy};padding:18px 24px;">
            <div style="font-size:20px;font-weight:700;color:#fff;letter-spacing:0.5px;">Eventora</div>
            <div style="font-size:12px;color:${BRAND.gold};margin-top:4px;">Smart Event Venue Booking</div>
          </td>
        </tr>
        <tr>
          <td style="padding:28px 24px;">
            <h1 style="margin:0 0 12px;font-size:20px;color:${BRAND.burgundy};">${escapeHtml(title)}</h1>
            <div style="font-size:14px;line-height:1.6;color:${BRAND.charcoal};">${bodyHtml}</div>
            ${cta}
          </td>
        </tr>
        <tr>
          <td style="background:${BRAND.cream};padding:14px 24px;font-size:11px;color:${BRAND.muted};border-top:1px solid #E8D5B5;">
            This is an automated message from Eventora. Please do not reply directly to this email.
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

/**
 * Send a real email via SMTP (Gmail). Never throws.
 */
export async function sendEmail({ to, subject, title, bodyHtml, text, ctaLabel, ctaUrl }) {
  if (!to) {
    console.warn('[email] skipped: missing recipient —', subject)
    return { skipped: true, reason: 'no-recipient' }
  }

  const html = wrapEmail({ title: title || subject, bodyHtml, ctaLabel, ctaUrl })
  const plain = text || `${title || subject}\n\n${String(bodyHtml).replace(/<[^>]+>/g, ' ')}`

  const transport = getTransporter()
  if (!transport) {
    console.error('[email] SMTP not configured. Set SMTP_USER and SMTP_PASS in server/.env')
    console.log(`[email:not-sent] To: ${to} | ${subject}`)
    return { skipped: true, reason: 'smtp-not-configured' }
  }

  try {
    const info = await transport.sendMail({
      from: process.env.SMTP_FROM || `"Eventora" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text: plain,
      html,
    })
    console.log(`[email] sent to ${to}: ${subject} (${info.messageId})`)
    return { ok: true, messageId: info.messageId }
  } catch (err) {
    console.error(`[email] failed to ${to}:`, err.message)
    return { ok: false, error: err.message }
  }
}

function appUrl(path = '') {
  const base = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export async function emailBookingToOwner({ ownerEmail, ownerName, customerName, venueName, eventDate, timeSlot, guestCount, eventType, bookingId }) {
  return sendEmail({
    to: ownerEmail,
    subject: `New booking request for ${venueName}`,
    title: 'New Booking Request',
    bodyHtml: `
      <p>Hi ${escapeHtml(ownerName || 'there')},</p>
      <p>You received a new booking request on <strong>Eventora</strong>.</p>
      <ul>
        <li><strong>Venue:</strong> ${escapeHtml(venueName)}</li>
        <li><strong>Customer:</strong> ${escapeHtml(customerName || 'Customer')}</li>
        <li><strong>Event:</strong> ${escapeHtml(eventType || 'Event')}</li>
        <li><strong>Date:</strong> ${escapeHtml(String(eventDate))}</li>
        <li><strong>Slot:</strong> ${escapeHtml(timeSlot || '')}</li>
        <li><strong>Guests:</strong> ${escapeHtml(String(guestCount || ''))}</li>
        <li><strong>Request #:</strong> ${escapeHtml(String(bookingId))}</li>
      </ul>
      <p>Please login to your Business Dashboard to <strong>accept</strong> or <strong>reject</strong> this request.</p>
    `,
    ctaLabel: 'Open Booking Requests',
    ctaUrl: appUrl('/business/bookings'),
  })
}

export async function emailBookingToCustomer({ customerEmail, customerName, venueName, status, eventDate, timeSlot }) {
  const accepted = status === 'accepted'
  const rejected = status === 'rejected'
  const title = accepted
    ? 'Booking Request Accepted'
    : rejected
      ? 'Booking Request Declined'
      : 'Booking Status Updated'
  const subject = accepted
    ? `Accepted: ${venueName}`
    : rejected
      ? `Declined: ${venueName}`
      : `Update: ${venueName} booking`

  return sendEmail({
    to: customerEmail,
    subject,
    title,
    bodyHtml: `
      <p>Hi ${escapeHtml(customerName || 'there')},</p>
      <p>Your booking request for <strong>${escapeHtml(venueName)}</strong> has been updated.</p>
      <ul>
        <li><strong>Status:</strong> ${escapeHtml(String(status).replace(/_/g, ' '))}</li>
        <li><strong>Date:</strong> ${escapeHtml(String(eventDate || ''))}</li>
        <li><strong>Slot:</strong> ${escapeHtml(timeSlot || '')}</li>
      </ul>
      ${accepted ? '<p>Great news — the venue owner accepted your request. Check My Bookings for details.</p>' : ''}
      ${rejected ? '<p>Unfortunately the venue owner declined this request. You can browse other halls and try again.</p>' : ''}
    `,
    ctaLabel: 'View My Bookings',
    ctaUrl: appUrl('/dashboard/bookings'),
  })
}

export async function emailBookingSubmittedToCustomer({ customerEmail, customerName, venueName, eventDate, timeSlot }) {
  return sendEmail({
    to: customerEmail,
    subject: `Booking submitted — ${venueName}`,
    title: 'Booking Request Submitted',
    bodyHtml: `
      <p>Hi ${escapeHtml(customerName || 'there')},</p>
      <p>Your booking request for <strong>${escapeHtml(venueName)}</strong> was submitted successfully.</p>
      <ul>
        <li><strong>Date:</strong> ${escapeHtml(String(eventDate))}</li>
        <li><strong>Slot:</strong> ${escapeHtml(timeSlot || '')}</li>
        <li><strong>Status:</strong> Pending (waiting for venue owner)</li>
      </ul>
    `,
    ctaLabel: 'Track Request',
    ctaUrl: appUrl('/dashboard/bookings'),
  })
}

export async function emailVenueAddedToAdmins({ adminEmails, businessName, venueName, ownerName, ownerEmail }) {
  await Promise.all(
    (adminEmails || []).map((to) =>
      sendEmail({
        to,
        subject: `New venue listed: ${venueName}`,
        title: 'New Venue Added',
        bodyHtml: `
          <p>A business added a new venue on Eventora.</p>
          <ul>
            <li><strong>Venue:</strong> ${escapeHtml(venueName)}</li>
            <li><strong>Business:</strong> ${escapeHtml(businessName || '')}</li>
            <li><strong>Owner:</strong> ${escapeHtml(ownerName || '')} (${escapeHtml(ownerEmail || '')})</li>
          </ul>
          <p>Review it from the Admin Panel if verification is required.</p>
        `,
        ctaLabel: 'Open Admin Panel',
        ctaUrl: appUrl('/admin/verification'),
      })
    )
  )
}

export async function emailVenueAddedToBusiness({ ownerEmail, ownerName, venueName }) {
  return sendEmail({
    to: ownerEmail,
    subject: `Venue published: ${venueName}`,
    title: 'Venue Added Successfully',
    bodyHtml: `
      <p>Hi ${escapeHtml(ownerName || 'there')},</p>
      <p>Your venue <strong>${escapeHtml(venueName)}</strong> has been added to Eventora.</p>
      <p>Customers can now discover it and send booking requests. Make sure your Business Phone and Email are up to date in Settings.</p>
    `,
    ctaLabel: 'Manage Listings',
    ctaUrl: appUrl('/business/listings'),
  })
}

export async function emailBusinessRegisteredToAdmins({ adminEmails, businessName, ownerName, ownerEmail }) {
  await Promise.all(
    (adminEmails || []).map((to) =>
      sendEmail({
        to,
        subject: `New business registration: ${businessName}`,
        title: 'New Business Registration',
        bodyHtml: `
          <p>A new business registered and may need verification.</p>
          <ul>
            <li><strong>Business:</strong> ${escapeHtml(businessName)}</li>
            <li><strong>Owner:</strong> ${escapeHtml(ownerName || '')}</li>
            <li><strong>Email:</strong> ${escapeHtml(ownerEmail || '')}</li>
          </ul>
        `,
        ctaLabel: 'Review Pending Businesses',
        ctaUrl: appUrl('/admin/verification'),
      })
    )
  )
}

export async function emailBusinessVerified({ ownerEmail, ownerName, businessName, approved }) {
  return sendEmail({
    to: ownerEmail,
    subject: approved
      ? `Business approved: ${businessName}`
      : `Business verification update: ${businessName}`,
    title: approved ? 'Business Approved' : 'Business Not Approved',
    bodyHtml: approved
      ? `<p>Hi ${escapeHtml(ownerName || 'there')},</p>
         <p>Congratulations! <strong>${escapeHtml(businessName)}</strong> has been approved by Eventora admin. Your Verified badge is now active.</p>`
      : `<p>Hi ${escapeHtml(ownerName || 'there')},</p>
         <p>Your verification request for <strong>${escapeHtml(businessName)}</strong> was not approved. Please update your profile and contact support if needed.</p>`,
    ctaLabel: approved ? 'Go to Business Dashboard' : 'Update Business Settings',
    ctaUrl: appUrl(approved ? '/business' : '/business/settings'),
  })
}
