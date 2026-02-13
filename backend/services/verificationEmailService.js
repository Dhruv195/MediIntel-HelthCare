const nodemailer = require('nodemailer');

class VerificationEmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  initializeTransporter() {
    try {
      // Use SMTP configuration instead of Gmail
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      // Verify connection configuration
      this.transporter.verify((error, success) => {
        if (error) {
          console.log('⚠️  Email service not configured properly:', error.message);
          console.log('📧 Email verification will be simulated in demo mode');
        } else {
          console.log('✅ Email service is ready to send messages');
        }
      });
    } catch (error) {
      console.log('⚠️  Email service initialization failed:', error.message);
      console.log('📧 Email verification will be simulated in demo mode');
    }
  }

  async sendVerificationCode(email, name, code) {
    // If in demo mode or email service not configured, return simulated success
    if (!this.transporter || !process.env.SMTP_HOST || !process.env.SMTP_USER) {
      console.log(`📧 [DEMO MODE] Verification code for ${email}: ${code}`);
      return {
        success: true,
        messageId: 'demo-' + Date.now(),
        isDemo: true
      };
    }

    try {
      const mailOptions = {
        from: {
          name: 'MediIntel',
          address: process.env.SMTP_USER
        },
        to: email,
        subject: 'Verify Your MediIntel Account',
        html: this.generateVerificationEmailTemplate(name, code)
      };

      const info = await this.transporter.sendMail(mailOptions);
      
      return {
        success: true,
        messageId: info.messageId,
        isDemo: false
      };
    } catch (error) {
      console.error('Email sending failed:', error);
      
      // Fall back to demo mode
      console.log(`📧 [FALLBACK DEMO] Verification code for ${email}: ${code}`);
      return {
        success: true,
        messageId: 'fallback-demo-' + Date.now(),
        isDemo: true,
        fallback: true
      };
    }
  }

  generateVerificationEmailTemplate(name, code) {
    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Verify Your MediIntel Account</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f9fafb;
          }
          .container {
            background: white;
            border-radius: 8px;
            padding: 40px;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
          }
          .logo {
            font-size: 28px;
            font-weight: bold;
            color: #2563eb;
            margin-bottom: 10px;
          }
          .code-container {
            background: #f3f4f6;
            border: 2px dashed #2563eb;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            margin: 30px 0;
          }
          .code {
            font-size: 32px;
            font-weight: bold;
            letter-spacing: 8px;
            color: #2563eb;
            font-family: 'Courier New', monospace;
          }
          .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            color: #6b7280;
            font-size: 14px;
          }
          .warning {
            background: #fef3cd;
            border: 1px solid #fbbf24;
            border-radius: 6px;
            padding: 15px;
            margin: 20px 0;
            color: #92400e;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo">❤️ MediIntel</div>
            <h1 style="color: #1f2937; margin: 0;">Welcome to MediIntel!</h1>
            <p style="color: #6b7280; margin: 10px 0 0 0;">Please verify your email address to complete your registration</p>
          </div>
          
          <p>Hello ${name},</p>
          
          <p>Thank you for registering with MediIntel! To complete your account setup, please enter the verification code below in the app:</p>
          
          <div class="code-container">
            <div class="code">${code}</div>
            <p style="margin: 10px 0 0 0; color: #6b7280; font-size: 14px;">Enter this 6-digit code</p>
          </div>
          
          <div class="warning">
            <strong>⚠️ Important:</strong> This code will expire in 10 minutes for security reasons. If you didn't request this verification, please ignore this email.
          </div>
          
          <p>If you're having trouble with the verification process, please contact our support team.</p>
          
          <div class="footer">
            <p>Best regards,<br>The MediIntel Team</p>
            <p style="margin-top: 15px;">
              This is an automated message. Please do not reply to this email.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}

module.exports = new VerificationEmailService();
