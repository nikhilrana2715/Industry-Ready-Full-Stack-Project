const nodemailer = require('nodemailer');
const { logger } = require('../../../../packages/shared');

/**
 * Email Service
 * Handles transactional email delivery via configurable SMTP transport.
 * Falls back to Ethereal test accounts in development for easy testing.
 */

let transporter = null;

/**
 * Initialize the email transporter
 * Uses configured SMTP settings or creates an Ethereal test account for development
 * @returns {Promise<void>}
 */
const initializeTransporter = async () => {
  if (transporter) return;

  try {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      // Use configured SMTP settings
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT, 10) || 587,
        secure: parseInt(process.env.SMTP_PORT, 10) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      logger.info('Email transporter initialized with configured SMTP settings');
    } else {
      // Fall back to Ethereal for development
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      logger.info(`Email transporter initialized with Ethereal test account: ${testAccount.user}`);
    }

    // Verify connection
    await transporter.verify();
    logger.info('Email transporter connection verified successfully');
  } catch (error) {
    logger.error('Failed to initialize email transporter', { error: error.message });
    transporter = null;
  }
};

/**
 * Send a transactional email
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML body
 * @returns {Promise<object|null>} Nodemailer send result or null on failure
 */
const sendEmail = async (to, subject, html) => {
  try {
    await initializeTransporter();

    if (!transporter) {
      logger.warn('Email transporter not available, skipping email send', { to, subject });
      return null;
    }

    const fromName = process.env.EMAIL_FROM_NAME || 'ShopVerse';
    const fromAddress = process.env.EMAIL_FROM_ADDRESS || 'noreply@shopverse.com';

    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromAddress}>`,
      to,
      subject,
      html,
    });

    logger.info('Email sent successfully', {
      messageId: info.messageId,
      to,
      subject,
      previewUrl: nodemailer.getTestMessageUrl(info) || undefined,
    });

    return info;
  } catch (error) {
    logger.error('Failed to send email', {
      to,
      subject,
      error: error.message,
    });
    return null;
  }
};

// ──────────────────────────────────────────────
// Email Templates
// ──────────────────────────────────────────────

/**
 * Base HTML wrapper for all email templates
 * @param {string} content - Inner HTML content
 * @returns {string} Complete HTML email
 */
const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f4f4f7; }
    .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; }
    .header { background-color: #4F46E5; padding: 30px; text-align: center; }
    .header h1 { color: #ffffff; margin: 0; font-size: 28px; }
    .content { padding: 30px; color: #333333; line-height: 1.6; }
    .content h2 { color: #4F46E5; margin-top: 0; }
    .footer { background-color: #f4f4f7; padding: 20px; text-align: center; color: #999999; font-size: 12px; }
    .button { display: inline-block; background-color: #4F46E5; color: #ffffff; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 15px 0; font-weight: bold; }
    .info-box { background-color: #f0f0ff; padding: 15px; border-radius: 5px; margin: 15px 0; border-left: 4px solid #4F46E5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>ShopVerse</h1>
    </div>
    <div class="content">
      ${content}
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} ShopVerse. All rights reserved.</p>
      <p>This is a transactional email from ShopVerse.</p>
    </div>
  </div>
</body>
</html>
`;

/**
 * Welcome email template for newly registered users
 * @param {object} data - { name, email }
 * @returns {object} { subject, html }
 */
const welcomeTemplate = (data) => ({
  subject: 'Welcome to ShopVerse! 🎉',
  html: baseTemplate(`
    <h2>Welcome, ${data.name || 'Valued Customer'}!</h2>
    <p>Thank you for joining ShopVerse. We're thrilled to have you as part of our community.</p>
    <p>With your new account, you can:</p>
    <ul>
      <li>Browse thousands of products</li>
      <li>Track your orders in real-time</li>
      <li>Save favorites to your wishlist</li>
      <li>Enjoy exclusive member deals</li>
    </ul>
    <div class="info-box">
      <strong>Your account email:</strong> ${data.email}
    </div>
    <p>Start exploring our catalog today!</p>
  `),
});

/**
 * Order confirmation email template
 * @param {object} data - { orderId, items, totalAmount, shippingAddress }
 * @returns {object} { subject, html }
 */
const orderConfirmationTemplate = (data) => ({
  subject: `Order Confirmed - #${data.orderId || 'N/A'}`,
  html: baseTemplate(`
    <h2>Order Confirmed! ✅</h2>
    <p>Your order has been placed successfully.</p>
    <div class="info-box">
      <strong>Order ID:</strong> ${data.orderId || 'N/A'}<br>
      <strong>Total Amount:</strong> $${(data.totalAmount || 0).toFixed(2)}<br>
      <strong>Items:</strong> ${data.itemCount || (data.items ? data.items.length : 0)} item(s)
    </div>
    ${data.shippingAddress ? `<p><strong>Shipping to:</strong> ${data.shippingAddress}</p>` : ''}
    <p>We'll notify you when your order ships. You can track your order status anytime from your account.</p>
  `),
});

/**
 * Order shipped email template
 * @param {object} data - { orderId, trackingNumber, estimatedDelivery, status }
 * @returns {object} { subject, html }
 */
const orderShippedTemplate = (data) => ({
  subject: `Your Order #${data.orderId || 'N/A'} Has Shipped! 📦`,
  html: baseTemplate(`
    <h2>Your Order is On Its Way! 📦</h2>
    <p>Great news! Your order has been shipped.</p>
    <div class="info-box">
      <strong>Order ID:</strong> ${data.orderId || 'N/A'}<br>
      ${data.trackingNumber ? `<strong>Tracking Number:</strong> ${data.trackingNumber}<br>` : ''}
      ${data.estimatedDelivery ? `<strong>Estimated Delivery:</strong> ${data.estimatedDelivery}<br>` : ''}
      <strong>Status:</strong> ${data.status || 'Shipped'}
    </div>
    <p>You can track your package using the tracking number above.</p>
  `),
});

/**
 * Payment success email template
 * @param {object} data - { orderId, amount, paymentMethod, transactionId }
 * @returns {object} { subject, html }
 */
const paymentSuccessTemplate = (data) => ({
  subject: `Payment Successful - Order #${data.orderId || 'N/A'}`,
  html: baseTemplate(`
    <h2>Payment Successful! 💳</h2>
    <p>Your payment has been processed successfully.</p>
    <div class="info-box">
      <strong>Order ID:</strong> ${data.orderId || 'N/A'}<br>
      <strong>Amount Paid:</strong> $${(data.amount || 0).toFixed(2)}<br>
      ${data.paymentMethod ? `<strong>Payment Method:</strong> ${data.paymentMethod}<br>` : ''}
      ${data.transactionId ? `<strong>Transaction ID:</strong> ${data.transactionId}<br>` : ''}
    </div>
    <p>Thank you for your purchase!</p>
  `),
});

/**
 * Payment failed email template
 * @param {object} data - { orderId, amount, reason }
 * @returns {object} { subject, html }
 */
const paymentFailedTemplate = (data) => ({
  subject: `Payment Failed - Order #${data.orderId || 'N/A'}`,
  html: baseTemplate(`
    <h2>Payment Failed ❌</h2>
    <p>Unfortunately, we were unable to process your payment.</p>
    <div class="info-box">
      <strong>Order ID:</strong> ${data.orderId || 'N/A'}<br>
      <strong>Amount:</strong> $${(data.amount || 0).toFixed(2)}<br>
      ${data.reason ? `<strong>Reason:</strong> ${data.reason}<br>` : ''}
    </div>
    <p>Please verify your payment details and try again. If the issue persists, contact our support team.</p>
  `),
});

/**
 * Password reset email template
 * @param {object} data - { name, resetToken, resetUrl }
 * @returns {object} { subject, html }
 */
const passwordResetTemplate = (data) => ({
  subject: 'Password Reset Request - ShopVerse',
  html: baseTemplate(`
    <h2>Password Reset Request</h2>
    <p>Hi ${data.name || 'there'},</p>
    <p>We received a request to reset your password. Click the button below to set a new password:</p>
    ${data.resetUrl ? `<p style="text-align: center;"><a href="${data.resetUrl}" class="button">Reset Password</a></p>` : ''}
    <p>If you didn't request a password reset, you can safely ignore this email. Your password will remain unchanged.</p>
    <p><small>This link will expire in 10 minutes for security reasons.</small></p>
  `),
});

/**
 * Order cancelled email template
 * @param {object} data - { orderId, reason, refundAmount }
 * @returns {object} { subject, html }
 */
const orderCancelledTemplate = (data) => ({
  subject: `Order Cancelled - #${data.orderId || 'N/A'}`,
  html: baseTemplate(`
    <h2>Order Cancelled</h2>
    <p>Your order has been cancelled.</p>
    <div class="info-box">
      <strong>Order ID:</strong> ${data.orderId || 'N/A'}<br>
      ${data.reason ? `<strong>Reason:</strong> ${data.reason}<br>` : ''}
      ${data.refundAmount ? `<strong>Refund Amount:</strong> $${data.refundAmount.toFixed(2)}<br>` : ''}
    </div>
    <p>If a refund is applicable, it will be processed within 5-10 business days.</p>
  `),
});

/**
 * Payment refunded email template
 * @param {object} data - { orderId, refundAmount, transactionId }
 * @returns {object} { subject, html }
 */
const paymentRefundedTemplate = (data) => ({
  subject: `Refund Processed - Order #${data.orderId || 'N/A'}`,
  html: baseTemplate(`
    <h2>Refund Processed 💰</h2>
    <p>Your refund has been processed successfully.</p>
    <div class="info-box">
      <strong>Order ID:</strong> ${data.orderId || 'N/A'}<br>
      <strong>Refund Amount:</strong> $${(data.refundAmount || 0).toFixed(2)}<br>
      ${data.transactionId ? `<strong>Transaction ID:</strong> ${data.transactionId}<br>` : ''}
    </div>
    <p>The refund will appear in your account within 5-10 business days depending on your bank.</p>
  `),
});

// Template registry for easy lookup by event type
const templates = {
  welcome: welcomeTemplate,
  orderConfirmation: orderConfirmationTemplate,
  orderShipped: orderShippedTemplate,
  paymentSuccess: paymentSuccessTemplate,
  paymentFailed: paymentFailedTemplate,
  passwordReset: passwordResetTemplate,
  orderCancelled: orderCancelledTemplate,
  paymentRefunded: paymentRefundedTemplate,
};

/**
 * Send a templated email
 * @param {string} to - Recipient email address
 * @param {string} templateName - Template key from the templates registry
 * @param {object} data - Data to populate the template
 * @returns {Promise<object|null>} Send result
 */
const sendTemplatedEmail = async (to, templateName, data) => {
  const templateFn = templates[templateName];
  if (!templateFn) {
    logger.warn(`Email template '${templateName}' not found, skipping`, { to });
    return null;
  }

  const { subject, html } = templateFn(data);
  return sendEmail(to, subject, html);
};

module.exports = {
  initializeTransporter,
  sendEmail,
  sendTemplatedEmail,
  templates,
};
