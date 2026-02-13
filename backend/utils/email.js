const nodemailer = require('nodemailer');

const sendWelcomeEmail = async (email, name, confirmationCode) => {
  try {
    // Check if SMTP credentials are configured
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log(`📧 [DEMO MODE] Welcome email would be sent to ${email}`);
      console.log(`📧 [DEMO MODE] Confirmation code: ${confirmationCode}`);
      console.log(`📧 [DEMO MODE] User name: ${name}`);
      return { 
        success: true, 
        isDemo: true,
        message: 'Email sent in demo mode (check console logs)'
      };
    }

    // Create transporter with Mailtrap credentials
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    // Modern HTML template
    const htmlTemplate = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>Welcome to MediIntel</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f9f9f9;
            margin: 0;
            padding: 0;
          }
          .container {
            max-width: 600px;
            margin: 40px auto;
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
            overflow: hidden;
          }
          .header {
            background: #4f46e5;
            color: white;
            text-align: center;
            padding: 24px;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
          }
          .header .icon {
            font-size: 32px;
            margin-bottom: 8px;
          }
          .content {
            padding: 24px;
            line-height: 1.6;
            color: #333;
          }
          .code-box {
            margin: 20px 0;
            background: #f3f4f6;
            border: 2px dashed #4f46e5;
            border-radius: 8px;
            text-align: center;
            padding: 16px;
            font-size: 24px;
            font-weight: bold;
            letter-spacing: 4px;
            color: #4f46e5;
            font-family: 'Courier New', monospace;
          }
          .highlight {
            color: #4f46e5;
            font-weight: bold;
          }
          .footer {
            text-align: center;
            font-size: 12px;
            color: #888;
            padding: 16px;
            background-color: #f8fafc;
          }
          .features {
            background: #f0f9ff;
            border-radius: 8px;
            padding: 16px;
            margin: 20px 0;
          }
          .features h3 {
            margin-top: 0;
            color: #1e40af;
          }
          .features ul {
            margin: 8px 0;
            padding-left: 20px;
          }
          .features li {
            margin: 4px 0;
            color: #374151;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="icon">❤️</div>
            <h1>Welcome to MediIntel!</h1>
          </div>
          <div class="content">
            <p>Hi <b>${name}</b>,</p>
            <p>Thank you for joining <span class="highlight">MediIntel</span>! We're excited to have you onboard our intelligent medical platform.</p>
            
            <div class="features">
              <h3>🚀 What's Next?</h3>
              <ul>
                <li>Complete your email verification</li>
                <li>Set up your medical profile</li>
                <li>Book your first appointment</li>
                <li>Explore our AI-powered diagnostics</li>
              </ul>
            </div>
            
            <p>Please use the following confirmation code to complete your registration:</p>
            <div class="code-box">${confirmationCode}</div>
            
            <p><strong>⚠️ Important:</strong> This code is valid for 10 minutes. If you need a new code, you can request one from the verification page.</p>
            
            <p>If you didn't create this account, you can safely ignore this email.</p>
            
            <p>Welcome to the future of healthcare!</p>
            
            <p>Best Regards,<br/>
            <span class="highlight">The MediIntel Team</span></p>
          </div>
          <div class="footer">
            <p>© ${new Date().getFullYear()} MediIntel. All rights reserved.</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email
    const info = await transporter.sendMail({
      from: `"MediIntel" <no-reply@mediintel.com>`,
      to: email,
      subject: "Welcome to MediIntel - Confirm Your Account",
      html: htmlTemplate,
    });

    console.log(`✅ Welcome email sent to ${email} - Message ID: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
    
  } catch (error) {
    console.error("❌ Error sending welcome email:", error);
    return { success: false, error: error.message };
  }
};

// Alternative function for cases where SMTP is not configured (demo mode)
const sendWelcomeEmailDemo = (email, name, confirmationCode) => {
  console.log(`📧 [DEMO MODE] Welcome email for ${email}:`);
  console.log(`   Name: ${name}`);
  console.log(`   Confirmation Code: ${confirmationCode}`);
  console.log(`   Message: Welcome to MediIntel! Please use the code above to verify your account.`);
  return { success: true, messageId: 'demo-' + Date.now(), isDemo: true };
};

// Main function that handles both real and demo modes
const sendWelcomeEmailSafe = async (email, name, confirmationCode) => {
  // Check if SMTP is configured
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log('⚠️  SMTP not configured, using demo mode for welcome email');
    return sendWelcomeEmailDemo(email, name, confirmationCode);
  }

  try {
    return await sendWelcomeEmail(email, name, confirmationCode);
  } catch (error) {
    console.error('❌ SMTP failed, falling back to demo mode:', error.message);
    return sendWelcomeEmailDemo(email, name, confirmationCode);
  }
};

module.exports = {
  sendWelcomeEmail: sendWelcomeEmailSafe,
  sendWelcomeEmailDirect: sendWelcomeEmail,
  sendWelcomeEmailDemo
};
