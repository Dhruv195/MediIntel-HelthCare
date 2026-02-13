const twilio = require('twilio');
const sgMail = require('@sendgrid/mail');

class TwilioService {
  constructor() {
    // Twilio configuration
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.phoneNumber = process.env.TWILIO_PHONE_NUMBER;
    this.whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER;
    
    // SendGrid configuration
    this.sendGridApiKey = process.env.SENDGRID_API_KEY;
    this.fromEmail = process.env.FROM_EMAIL || 'noreply@mediintel.com';
    
    // Initialize clients
    this.twilioClient = null;
    this.isEmailEnabled = false;
    this.isSmsEnabled = false;
    this.isWhatsAppEnabled = false;
    
    this.initializeServices();
  }

  initializeServices() {
    try {
      // Initialize Twilio client for SMS and WhatsApp
      if (this.accountSid && this.authToken) {
        this.twilioClient = twilio(this.accountSid, this.authToken);
        
        if (this.phoneNumber) {
          this.isSmsEnabled = true;
          console.log('📱 Twilio SMS service initialized');
        }
        
        if (this.whatsappNumber) {
          this.isWhatsAppEnabled = true;
          console.log('📱 Twilio WhatsApp service initialized');
        }
      } else {
        console.log('📱 Twilio SMS/WhatsApp: Disabled (Missing credentials)');
      }

      // Initialize SendGrid for email
      if (this.sendGridApiKey) {
        sgMail.setApiKey(this.sendGridApiKey);
        this.isEmailEnabled = true;
        console.log('📧 SendGrid email service initialized');
      } else {
        console.log('📧 SendGrid email: Disabled (Missing API key)');
      }
    } catch (error) {
      console.error('❌ Error initializing Twilio services:', error);
    }
  }

  // Email notification using SendGrid
  async sendEmail({ to, subject, html, text }) {
    if (!this.isEmailEnabled) {
      console.log('📧 Email service disabled - Mock sending email');
      console.log(`To: ${to}, Subject: ${subject}`);
      return { success: true, mock: true };
    }

    try {
      const msg = {
        to,
        from: this.fromEmail,
        subject,
        text: text || this.stripHtml(html),
        html: html || `<p>${text}</p>`
      };

      await sgMail.send(msg);
      console.log(`📧 Email sent successfully to ${to}`);
      return { success: true, messageId: 'sendgrid-sent' };
    } catch (error) {
      console.error('❌ Email sending failed:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  // SMS notification using Twilio
  async sendSMS({ to, message }) {
    if (!this.isSmsEnabled) {
      console.log('📱 SMS service disabled - Mock sending SMS');
      console.log(`To: ${to}, Message: ${message}`);
      return { success: true, mock: true };
    }

    try {
      // Ensure phone number is in international format
      const formattedPhone = this.formatPhoneNumber(to);
      
      const result = await this.twilioClient.messages.create({
        body: message,
        from: this.phoneNumber,
        to: formattedPhone
      });

      console.log(`📱 SMS sent successfully to ${to} (SID: ${result.sid})`);
      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('❌ SMS sending failed:', error);
      throw new Error(`Failed to send SMS: ${error.message}`);
    }
  }

  // WhatsApp notification using Twilio
  async sendWhatsApp({ to, message }) {
    if (!this.isWhatsAppEnabled) {
      console.log('📱 WhatsApp service disabled - Mock sending WhatsApp');
      console.log(`To: ${to}, Message: ${message}`);
      return { success: true, mock: true };
    }

    try {
      // Ensure phone number is in international format
      const formattedPhone = this.formatPhoneNumber(to);
      
      const result = await this.twilioClient.messages.create({
        body: message,
        from: `whatsapp:${this.whatsappNumber}`,
        to: `whatsapp:${formattedPhone}`
      });

      console.log(`📱 WhatsApp sent successfully to ${to} (SID: ${result.sid})`);
      return { success: true, messageId: result.sid };
    } catch (error) {
      console.error('❌ WhatsApp sending failed:', error);
      throw new Error(`Failed to send WhatsApp: ${error.message}`);
    }
  }

  // Send appointment confirmation (all channels)
  async sendAppointmentConfirmation({ 
    patientEmail, 
    patientPhone, 
    patientName, 
    doctorName, 
    appointmentDate, 
    appointmentTime, 
    queueToken, 
    clinicName,
    clinicAddress,
    appointmentId,
    queuePosition = null,
    estimatedWaitTime = null,
    forceNotification = false // New parameter to force notifications regardless of consent
  }) {
    const results = [];

    // Calculate tentative time slot based on queue position and estimated wait time
    let tentativeTimeSlot = '';
    let timeSlotMessage = '';
    let shortTimeSlot = '';
    
    if (queuePosition && estimatedWaitTime) {
      // Use provided queue position and wait time
      const now = new Date();
      const estimatedTime = new Date(now.getTime() + estimatedWaitTime * 60000); // estimatedWaitTime in minutes
      const timeString = estimatedTime.toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      tentativeTimeSlot = timeString;
      timeSlotMessage = `Expected appointment time: Around ${timeString} (Position ${queuePosition} in queue)`;
      shortTimeSlot = `Expected: ~${timeString}`;
    } else if (appointmentTime && appointmentTime !== 'TBD') {
      // Use scheduled appointment time
      tentativeTimeSlot = appointmentTime;
      timeSlotMessage = `Scheduled appointment time: ${appointmentTime}`;
      shortTimeSlot = `Scheduled: ${appointmentTime}`;
    } else {
      // Default estimation based on queue token (assuming 15 minutes per patient)
      const tokenNumber = parseInt(queueToken) || 1;
      const estimatedMinutes = (tokenNumber - 1) * 15; // 15 minutes per patient before you
      const now = new Date();
      const estimatedTime = new Date(now.getTime() + estimatedMinutes * 60000);
      const timeString = estimatedTime.toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      tentativeTimeSlot = timeString;
      timeSlotMessage = `Expected appointment time: Around ${timeString} (Token ${queueToken} - estimated)`;
      shortTimeSlot = `Expected: ~${timeString}`;
    }

    // Prepare message content with spam-friendly subject line
    const emailSubject = `${clinicName} - Your Appointment is Confirmed`;
    const shortMessage = `Hi ${patientName}! Your appointment with Dr. ${doctorName} is confirmed for ${appointmentDate}. Queue Token: ${queueToken}. ${timeSlotMessage}. Please arrive 15 minutes early.`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Appointment Confirmed</h1>
          <p style="margin: 5px 0; opacity: 0.9;">${clinicName}</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <h2 style="color: #333; margin-bottom: 20px;">Hello ${patientName}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #555;">
            Your appointment has been successfully confirmed. Here are your appointment details:
          </p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea;">
            <h3 style="color: #333; margin-top: 0;">📋 Appointment Details</h3>
            <p><strong>👨‍⚕️ Doctor:</strong> Dr. ${doctorName}</p>
            <p><strong>📅 Date:</strong> ${appointmentDate}</p>
            <p><strong>🕐 Expected Time:</strong> <span style="color: #28a745; font-weight: bold;">${tentativeTimeSlot}</span></p>
            <p><strong>🎫 Queue Token:</strong> <span style="background: #667eea; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;">${queueToken}</span></p>
            <p><strong>🏥 Clinic:</strong> ${clinicName}</p>
            ${clinicAddress ? `<p><strong>📍 Address:</strong> ${clinicAddress}</p>` : ''}
          </div>
          
          <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ffc107;">
            <h4 style="color: #856404; margin-top: 0;">⏰ Timing Information</h4>
            <p style="color: #856404; margin: 0;">
              ${timeSlotMessage}<br>
              <small style="opacity: 0.8;"><em>*This is an estimated time. Actual consultation time may vary based on queue movement.</em></small>
            </p>
          </div>
          
          <div style="background: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="color: #1976d2; margin-top: 0;">📝 Important Instructions:</h4>
            <ul style="color: #555; margin: 0; padding-left: 20px;">
              <li>Please arrive 15 minutes before your expected appointment time</li>
              <li>Bring your Queue Token number for reference: <strong>${queueToken}</strong></li>
              <li>Carry a valid ID and any previous medical records</li>
              <li>If you're running late, please inform the reception</li>
              <li>Contact us if you need to reschedule or have any questions</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin-top: 30px;">
            <p style="color: #888; font-size: 14px;">
              If you have any questions, please contact our reception desk.
            </p>
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 15px; text-align: center; font-size: 12px;">
          <p style="margin: 0;">This is an automated message from ${clinicName}</p>
          <p style="margin: 5px 0; opacity: 0.7;">Appointment ID: ${appointmentId}</p>
        </div>
      </div>
    `;

    try {
      if (forceNotification) {
        console.log(`🚨 FORCE NOTIFICATION MODE: Sending to all channels regardless of consent`);
      }

      // Send Email (always if forceNotification is true or if patient has email)
      if (patientEmail) {
        try {
          const emailResult = await this.sendEmail({
            to: patientEmail,
            subject: emailSubject,
            html: emailHtml
          });
          results.push({ type: 'email', success: true, result: emailResult });
          console.log(`📧 ${forceNotification ? 'FORCED' : 'REGULAR'} email sent to ${patientEmail}`);
        } catch (error) {
          results.push({ type: 'email', success: false, error: error.message });
          console.error(`❌ ${forceNotification ? 'FORCED' : 'REGULAR'} email failed for ${patientEmail}:`, error.message);
        }
      }

      // Send SMS (always if forceNotification is true or if patient has phone)
      if (patientPhone) {
        try {
          const smsResult = await this.sendSMS({
            to: patientPhone,
            message: shortMessage
          });
          results.push({ type: 'sms', success: true, result: smsResult });
          console.log(`📱 ${forceNotification ? 'FORCED' : 'REGULAR'} SMS sent to ${patientPhone}`);
        } catch (error) {
          results.push({ type: 'sms', success: false, error: error.message });
          console.error(`❌ ${forceNotification ? 'FORCED' : 'REGULAR'} SMS failed for ${patientPhone}:`, error.message);
        }
      }

      // Send WhatsApp (always if forceNotification is true or if patient has phone)
      if (patientPhone) {
        try {
          const whatsappResult = await this.sendWhatsApp({
            to: patientPhone,
            message: shortMessage
          });
          results.push({ type: 'whatsapp', success: true, result: whatsappResult });
          console.log(`📱 ${forceNotification ? 'FORCED' : 'REGULAR'} WhatsApp sent to ${patientPhone}`);
        } catch (error) {
          results.push({ type: 'whatsapp', success: false, error: error.message });
          console.error(`❌ ${forceNotification ? 'FORCED' : 'REGULAR'} WhatsApp failed for ${patientPhone}:`, error.message);
        }
      }

    } catch (error) {
      console.error('❌ Error in appointment confirmation:', error);
    }

    return results;
  }

  // Send welcome email for organization registration
  async sendOrganizationWelcomeEmail({ 
    adminEmail, 
    adminName, 
    organizationName, 
    temporaryPassword, 
    loginUrl = 'https://mediintel.com/login' 
  }) {
    const emailSubject = `Welcome to MediIntel - ${organizationName} Setup Complete!`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid #4CAF50; border-radius: 15px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%); color: white; padding: 30px; text-align: center;">
          <h1 style="margin: 0; font-size: 32px;">🎉 Welcome to MediIntel!</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">Your clinic management system is ready</p>
        </div>
        
        <div style="padding: 40px; background: #f9f9f9;">
          <h2 style="color: #333; margin-bottom: 20px;">Hello ${adminName}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #555; margin-bottom: 25px;">
            Congratulations! Your organization <strong>${organizationName}</strong> has been successfully registered with MediIntel. 
            You now have access to our comprehensive clinic management platform.
          </p>
          
          <div style="background: white; padding: 25px; border-radius: 10px; margin: 25px 0; border-left: 5px solid #4CAF50; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h3 style="color: #333; margin-top: 0; display: flex; align-items: center;">
              🔐 Your Login Credentials
            </h3>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; font-family: monospace;">
              <p style="margin: 5px 0;"><strong>Email:</strong> ${adminEmail}</p>
              <p style="margin: 5px 0;"><strong>Temporary Password:</strong> <span style="background: #e8f5e8; padding: 2px 6px; border-radius: 4px; color: #2e7d32; font-weight: bold;">${temporaryPassword}</span></p>
              <p style="margin: 5px 0;"><strong>Login URL:</strong> <a href="${loginUrl}" style="color: #4CAF50; text-decoration: none;">${loginUrl}</a></p>
            </div>
          </div>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 5px solid #ffc107;">
            <h4 style="color: #856404; margin-top: 0;">🚨 Important Security Notice:</h4>
            <ul style="color: #856404; margin: 0; padding-left: 20px;">
              <li>This is a <strong>temporary password</strong> for security</li>
              <li>You'll be prompted to change it on first login</li>
              <li>Please keep this email confidential</li>
              <li>Contact support if you face any login issues</li>
            </ul>
          </div>
          
          <div style="background: #e3f2fd; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 5px solid #2196F3;">
            <h4 style="color: #1976d2; margin-top: 0;">🎯 What You Can Do Now:</h4>
            <ul style="color: #1976d2; margin: 0; padding-left: 20px;">
              <li>Set up your clinic profile and preferences</li>
              <li>Invite doctors, nurses, and reception staff</li>
              <li>Start registering patients and managing appointments</li>
              <li>Access powerful analytics and reporting tools</li>
              <li>Configure automated patient notifications</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginUrl}" style="background: #4CAF50; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block; box-shadow: 0 4px 15px rgba(76, 175, 80, 0.3);">
              🚀 Login to MediIntel Now
            </a>
          </div>
          
          <div style="border-top: 2px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              Need help getting started? Our support team is here to assist you.<br>
              <a href="mailto:support@mediintel.com" style="color: #4CAF50;">support@mediintel.com</a> | 
              <a href="tel:+911234567890" style="color: #4CAF50;">+91 123 456 7890</a>
            </p>
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 20px; text-align: center;">
          <h3 style="margin: 0; color: #4CAF50;">🏥 Welcome to the Future of Healthcare Management!</h3>
          <p style="margin: 10px 0 0 0; opacity: 0.8; font-size: 14px;">MediIntel - Intelligent Healthcare Solutions</p>
        </div>
      </div>
    `;

    try {
      const result = await this.sendEmail({
        to: adminEmail,
        subject: emailSubject,
        html: emailHtml
      });
      
      console.log(`📧 Welcome email sent to organization admin: ${adminEmail}`);
      return { success: true, result };
    } catch (error) {
      console.error(`❌ Failed to send welcome email to ${adminEmail}:`, error.message);
      throw new Error(`Failed to send welcome email: ${error.message}`);
    }
  }

  // Send welcome email for user invitation
  async sendUserInvitationEmail({ 
    userEmail, 
    userName, 
    inviterName, 
    organizationName, 
    userRole, 
    temporaryPassword, 
    loginUrl = 'https://mediintel.com/login' 
  }) {
    const emailSubject = `You're Invited to Join ${organizationName} on MediIntel!`;
    
    const roleDisplayNames = {
      'doctor': 'Doctor',
      'nurse': 'Nurse', 
      'receptionist': 'Receptionist',
      'admin': 'Administrator'
    };
    
    const roleDisplay = roleDisplayNames[userRole] || userRole;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid #2196F3; border-radius: 15px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #2196F3 0%, #1976D2 100%); color: white; padding: 30px; text-align: center;">
          <h1 style="margin: 0; font-size: 28px;">🎉 You're Invited!</h1>
          <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">Join ${organizationName} on MediIntel</p>
        </div>
        
        <div style="padding: 40px; background: #f9f9f9;">
          <h2 style="color: #333; margin-bottom: 20px;">Hello ${userName}!</h2>
          
          <p style="font-size: 16px; line-height: 1.6; color: #555; margin-bottom: 25px;">
            <strong>${inviterName}</strong> has invited you to join <strong>${organizationName}</strong> as a <strong>${roleDisplay}</strong> on the MediIntel platform.
          </p>
          
          <div style="background: white; padding: 25px; border-radius: 10px; margin: 25px 0; border-left: 5px solid #2196F3; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
            <h3 style="color: #333; margin-top: 0;">🔐 Your Account Details</h3>
            <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; font-family: monospace;">
              <p style="margin: 5px 0;"><strong>Organization:</strong> ${organizationName}</p>
              <p style="margin: 5px 0;"><strong>Role:</strong> ${roleDisplay}</p>
              <p style="margin: 5px 0;"><strong>Email:</strong> ${userEmail}</p>
              <p style="margin: 5px 0;"><strong>Temporary Password:</strong> <span style="background: #e3f2fd; padding: 2px 6px; border-radius: 4px; color: #1976d2; font-weight: bold;">${temporaryPassword}</span></p>
            </div>
          </div>
          
          <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 5px solid #ffc107;">
            <h4 style="color: #856404; margin-top: 0;">🔒 Security Information:</h4>
            <ul style="color: #856404; margin: 0; padding-left: 20px;">
              <li>This is a temporary password for your first login</li>
              <li>You'll need to set a new password after logging in</li>
              <li>Keep your login credentials secure</li>
              <li>Contact your administrator if you need assistance</li>
            </ul>
          </div>
          
          <div style="background: #e8f5e8; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 5px solid #4CAF50;">
            <h4 style="color: #2e7d32; margin-top: 0;">🎯 Your Role Permissions:</h4>
            ${this.getRolePermissionsHtml(userRole)}
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginUrl}" style="background: #2196F3; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block; box-shadow: 0 4px 15px rgba(33, 150, 243, 0.3);">
              🚀 Accept Invitation & Login
            </a>
          </div>
          
          <div style="border-top: 2px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center;">
            <p style="color: #666; font-size: 14px; margin: 0;">
              Questions about your invitation? Contact <strong>${inviterName}</strong> or our support team.<br>
              <a href="mailto:support@mediintel.com" style="color: #2196F3;">support@mediintel.com</a>
            </p>
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 20px; text-align: center;">
          <h3 style="margin: 0; color: #2196F3;">🏥 Welcome to ${organizationName}!</h3>
          <p style="margin: 10px 0 0 0; opacity: 0.8; font-size: 14px;">Powered by MediIntel - Intelligent Healthcare Solutions</p>
        </div>
      </div>
    `;

    try {
      const result = await this.sendEmail({
        to: userEmail,
        subject: emailSubject,
        html: emailHtml
      });
      
      console.log(`📧 User invitation email sent to: ${userEmail} (${roleDisplay} at ${organizationName})`);
      return { success: true, result };
    } catch (error) {
      console.error(`❌ Failed to send invitation email to ${userEmail}:`, error.message);
      throw new Error(`Failed to send invitation email: ${error.message}`);
    }
  }

  // Send OTP for verification (EMAIL ONLY for account verification)
  async sendOTP({ 
    email, 
    phone, 
    otp, 
    purpose = 'verification', 
    organizationName = 'MediIntel',
    expiryMinutes = 10 
  }) {
    const results = [];
    
    const purposes = {
      'verification': 'Account Verification',
      'password_reset': 'Password Reset',
      'login': 'Login Verification',
      'admin_verification': 'Admin Verification'
    };
    
    const purposeDisplay = purposes[purpose] || 'Verification';
    
    // Prepare OTP messages with spam-friendly subject lines
    const subjectMap = {
      'verification': `${organizationName} - Account Verification Required`,
      'password_reset': `${organizationName} - Password Reset Request`,
      'login': `${organizationName} - Login Verification`,
      'admin_verification': `${organizationName} - Admin Access Verification`
    };
    const emailSubject = subjectMap[purpose] || `${organizationName} - ${purposeDisplay} Required`;
    const smsMessage = `Your ${organizationName} ${purposeDisplay.toLowerCase()} code is: ${otp}. Valid for ${expiryMinutes} minutes. Do not share this code.`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; border: 3px solid #FF5722; border-radius: 15px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #FF5722 0%, #E64A19 100%); color: white; padding: 25px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">🔐 Verification Code</h1>
          <p style="margin: 10px 0 0 0; opacity: 0.9;">${purposeDisplay}</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9; text-align: center;">
          <h2 style="color: #333; margin-bottom: 20px;">Your verification code is:</h2>
          
          <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 4px 15px rgba(0,0,0,0.1); border: 2px dashed #FF5722;">
            <div style="font-size: 36px; font-weight: bold; color: #FF5722; letter-spacing: 8px; font-family: monospace;">
              ${otp}
            </div>
          </div>
          
          <div style="background: #fff3e0; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 5px solid #FF5722;">
            <p style="color: #bf360c; margin: 0; font-weight: bold;">
              ⏰ This code expires in ${expiryMinutes} minutes
            </p>
          </div>
          
          <div style="background: #ffebee; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="color: #c62828; margin-top: 0;">🛡️ Security Notice:</h4>
            <ul style="color: #c62828; margin: 0; padding-left: 20px; text-align: left;">
              <li>Never share this code with anyone</li>
              <li>MediIntel staff will never ask for this code</li>
              <li>If you didn't request this, contact support immediately</li>
            </ul>
          </div>
        </div>
        
        <div style="background: #333; color: white; padding: 15px; text-align: center;">
          <p style="margin: 0; font-size: 12px; opacity: 0.8;">
            ${organizationName} - Secure ${purposeDisplay}
          </p>
        </div>
      </div>
    `;

    try {
      // Send OTP via Email
      if (email) {
        try {
          const emailResult = await this.sendEmail({
            to: email,
            subject: emailSubject,
            html: emailHtml
          });
          results.push({ type: 'email', success: true, result: emailResult });
          console.log(`📧 OTP email sent to ${email} for ${purpose}`);
        } catch (error) {
          results.push({ type: 'email', success: false, error: error.message });
          console.error(`❌ Failed to send OTP email to ${email}:`, error.message);
        }
      }

      // Send OTP via SMS ONLY for password reset, NOT for verification
      if (phone && purpose === 'password_reset') {
        try {
          const smsResult = await this.sendSMS({
            to: phone,
            message: smsMessage
          });
          results.push({ type: 'sms', success: true, result: smsResult });
          console.log(`📱 OTP SMS sent to ${phone} for ${purpose}`);
        } catch (error) {
          results.push({ type: 'sms', success: false, error: error.message });
          console.error(`❌ Failed to send OTP SMS to ${phone}:`, error.message);
        }
      } else if (phone && purpose === 'verification') {
        console.log(`📱 SMS skipped for ${purpose} - email-only verification`);
      }

    } catch (error) {
      console.error('❌ Error in OTP sending:', error);
    }

    return results;
  }

  // Send combined welcome + verification OTP (EMAIL ONLY)
  async sendWelcomeVerificationEmail({ 
    email, 
    name,
    otp, 
    organizationName = 'MediIntel',
    userType = 'organization', // 'organization' or 'individual'
    expiryMinutes = 24 * 60 
  }) {
    try {
      // Spam-friendly subject lines
      const emailSubject = `Welcome to ${organizationName} - Verify Your Account`;
      
      const isOrganization = userType === 'organization';
      const welcomeTitle = isOrganization ? 
        `🎉 Welcome to MediIntel!` : 
        `🎉 Welcome to MediIntel, Dr. ${name}!`;
      
      const welcomeSubtitle = isOrganization ?
        'Your clinic management system is ready' :
        'Your practice management platform awaits';
        
      const setupMessage = isOrganization ?
        'Your organization has been successfully registered with MediIntel. You now have access to our comprehensive clinic management platform.' :
        'Your individual practice has been successfully registered with MediIntel. You now have access to our comprehensive practice management platform.';
        
      const features = isOrganization ? [
        'Set up your clinic profile and preferences',
        'Invite doctors, nurses, and reception staff', 
        'Start registering patients and managing appointments',
        'Access powerful analytics and reporting tools',
        'Configure automated patient notifications'
      ] : [
        'Set up your practice profile and preferences',
        'Start registering patients and managing appointments', 
        'Access AI-powered diagnostic tools',
        'Manage your consultation schedule',
        'Configure automated patient notifications'
      ];
      
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 3px solid #4CAF50; border-radius: 15px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%); color: white; padding: 30px; text-align: center;">
            <h1 style="margin: 0; font-size: 28px;">${welcomeTitle}</h1>
            <p style="margin: 10px 0 0 0; font-size: 18px; opacity: 0.9;">${welcomeSubtitle}</p>
          </div>
          
          <div style="padding: 40px; background: #f9f9f9;">
            <h2 style="color: #333; margin-bottom: 20px;">Hello ${name}!</h2>
            
            <p style="font-size: 16px; line-height: 1.6; color: #555; margin-bottom: 25px;">
              ${setupMessage}
            </p>
            
            <div style="background: white; padding: 25px; border-radius: 10px; margin: 25px 0; border-left: 5px solid #FF5722; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h3 style="color: #333; margin-top: 0;">🔐 First, Verify Your Account</h3>
              <p style="color: #555; margin-bottom: 15px;">To complete your registration and access your account, please enter this verification code:</p>
              
              <div style="background: #f5f5f5; padding: 20px; border-radius: 10px; margin: 20px 0; text-align: center; border: 2px dashed #FF5722;">
                <div style="font-size: 36px; font-weight: bold; color: #FF5722; letter-spacing: 8px; font-family: monospace;">
                  ${otp}
                </div>
                <p style="margin: 10px 0 0 0; color: #666; font-size: 14px;">Enter this 6-digit code</p>
              </div>
              
              <div style="background: #fff3e0; padding: 15px; border-radius: 8px; margin: 15px 0;">
                <p style="color: #bf360c; margin: 0; font-weight: bold; font-size: 14px;">
                  ⏰ This code expires in ${Math.floor(expiryMinutes / 60)} hours
                </p>
              </div>
            </div>
            
            <div style="background: #e3f2fd; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 5px solid #2196F3;">
              <h4 style="color: #1976d2; margin-top: 0;">🎯 What You Can Do After Verification:</h4>
              <ul style="color: #1976d2; margin: 0; padding-left: 20px;">
                ${features.map(feature => `<li>${feature}</li>`).join('')}
              </ul>
            </div>
            
            <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 5px solid #ffc107;">
              <h4 style="color: #856404; margin-top: 0;">🚨 Important Security Notice:</h4>
              <ul style="color: #856404; margin: 0; padding-left: 20px;">
                <li>Never share this verification code with anyone</li>
                <li>MediIntel staff will never ask for this code</li>
                <li>If you didn't request this, please ignore this email</li>
                <li>Contact support if you face any login issues</li>
              </ul>
            </div>
            
            <div style="border-top: 2px solid #eee; padding-top: 20px; margin-top: 30px; text-align: center;">
              <p style="color: #666; font-size: 14px; margin: 0;">
                Need help getting started? Our support team is here to assist you.<br>
                <a href="mailto:support@mediintel.com" style="color: #4CAF50;">support@mediintel.com</a> | 
                <a href="tel:+911234567890" style="color: #4CAF50;">+91 123 456 7890</a>
              </p>
            </div>
          </div>
          
          <div style="background: #333; color: white; padding: 20px; text-align: center;">
            <h3 style="margin: 0; color: #4CAF50;">🏥 Welcome to the Future of Healthcare Management!</h3>
            <p style="margin: 10px 0 0 0; opacity: 0.8; font-size: 14px;">MediIntel - Intelligent Healthcare Solutions</p>
          </div>
        </div>
      `;

      const result = await this.sendEmail({
        to: email,
        subject: emailSubject,
        html: emailHtml
      });
      
      console.log(`📧 Combined welcome + verification email sent to ${email} (${userType})`);
      return { success: true, result };
    } catch (error) {
      console.error(`❌ Failed to send welcome verification email to ${email}:`, error.message);
      throw new Error(`Failed to send welcome verification email: ${error.message}`);
    }
  }

  // Send verification OTP (EMAIL ONLY) - Legacy method for specific use cases
  async sendVerificationOTP({ 
    email, 
    otp, 
    organizationName = 'MediIntel',
    expiryMinutes = 15 
  }) {
    try {
      const emailSubject = `${organizationName} - Account Verification Required`;
      
      const emailHtml = `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; border: 3px solid #4CAF50; border-radius: 15px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%); color: white; padding: 25px; text-align: center;">
            <h1 style="margin: 0; font-size: 24px;">🔐 Account Verification</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Complete your registration</p>
          </div>
          
          <div style="padding: 30px; background: #f9f9f9; text-align: center;">
            <h2 style="color: #333; margin-bottom: 20px;">Enter this verification code:</h2>
            
            <div style="background: white; padding: 20px; border-radius: 10px; margin: 20px 0; box-shadow: 0 4px 15px rgba(0,0,0,0.1); border: 2px dashed #4CAF50;">
              <div style="font-size: 36px; font-weight: bold; color: #4CAF50; letter-spacing: 8px; font-family: monospace;">
                ${otp}
              </div>
            </div>
            
            <div style="background: #e8f5e8; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 5px solid #4CAF50;">
              <p style="color: #2e7d32; margin: 0; font-weight: bold;">
                ⏰ This code expires in ${expiryMinutes} minutes
              </p>
            </div>
          </div>
          
          <div style="background: #333; color: white; padding: 15px; text-align: center;">
            <p style="margin: 0; font-size: 12px; opacity: 0.8;">
              ${organizationName} - Account Verification
            </p>
          </div>
        </div>
      `;

      const result = await this.sendEmail({
        to: email,
        subject: emailSubject,
        html: emailHtml
      });
      
      console.log(`📧 Verification OTP sent to ${email} (EMAIL ONLY)`);
      return { success: true, result };
    } catch (error) {
      console.error(`❌ Failed to send verification OTP to ${email}:`, error.message);
      throw new Error(`Failed to send verification OTP: ${error.message}`);
    }
  }

  // Helper method for role permissions HTML
  getRolePermissionsHtml(role) {
    const permissions = {
      'admin': [
        'Full access to organization settings',
        'Manage all users and their permissions',
        'View comprehensive analytics and reports',
        'Configure system settings and integrations'
      ],
      'doctor': [
        'Manage your patient appointments',
        'Access patient records and medical history',
        'Update patient notes and prescriptions',
        'View your consultation queue'
      ],
      'nurse': [
        'Assist with patient management',
        'Update patient vitals and notes',
        'Manage appointment schedules',
        'Access patient basic information'
      ],
      'receptionist': [
        'Register new patients',
        'Schedule and manage appointments',
        'Handle patient check-ins',
        'Manage front desk operations'
      ]
    };

    const rolePermissions = permissions[role] || ['Access granted based on role assignment'];
    
    return `
      <ul style="color: #2e7d32; margin: 0; padding-left: 20px;">
        ${rolePermissions.map(permission => `<li>${permission}</li>`).join('')}
      </ul>
    `;
  }

  // Send appointment reminder (1 day before)
  async sendAppointmentReminder({ 
    patientEmail, 
    patientPhone, 
    patientName, 
    doctorName, 
    appointmentDate, 
    appointmentTime, 
    queueToken,
    clinicName 
  }) {
    const results = [];
    
    const emailSubject = `${clinicName} - Appointment Reminder for Tomorrow`;
    const shortMessage = `Reminder: Your appointment with Dr. ${doctorName} is tomorrow (${appointmentDate}) at ${appointmentTime}. Queue Token: ${queueToken}. See you at ${clinicName}!`;
    
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: linear-gradient(135deg, #ff9a56 0%, #ff6b6b 100%); color: white; padding: 20px; text-align: center;">
          <h1 style="margin: 0;">Appointment Reminder</h1>
          <p style="margin: 5px 0; opacity: 0.9;">Tomorrow at ${appointmentTime}</p>
        </div>
        
        <div style="padding: 30px; background: #f9f9f9;">
          <h2 style="color: #333;">Hi ${patientName}!</h2>
          <p style="font-size: 16px; line-height: 1.6; color: #555;">
            This is a friendly reminder about your upcoming appointment tomorrow.
          </p>
          
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #ff6b6b;">
            <h3 style="color: #333; margin-top: 0;">Tomorrow's Appointment</h3>
            <p><strong>Doctor:</strong> Dr. ${doctorName}</p>
            <p><strong>Date:</strong> ${appointmentDate}</p>
            <p><strong>Time:</strong> ${appointmentTime}</p>
            <p><strong>Queue Token:</strong> <span style="background: #ff6b6b; color: white; padding: 4px 8px; border-radius: 4px; font-weight: bold;">${queueToken}</span></p>
            <p><strong>Clinic:</strong> ${clinicName}</p>
          </div>
          
          <div style="background: #fff3e0; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="color: #ef6c00; margin-top: 0;">Don't Forget:</h4>
            <ul style="color: #555; margin: 0; padding-left: 20px;">
              <li>Arrive 15 minutes early</li>
              <li>Bring your Queue Token: ${queueToken}</li>
              <li>Carry ID and medical records</li>
            </ul>
          </div>
        </div>
      </div>
    `;

    try {
      // Send Email Reminder
      if (patientEmail) {
        try {
          const emailResult = await this.sendEmail({
            to: patientEmail,
            subject: emailSubject,
            html: emailHtml
          });
          results.push({ type: 'email', success: true, result: emailResult });
        } catch (error) {
          results.push({ type: 'email', success: false, error: error.message });
        }
      }

      // Send SMS Reminder
      if (patientPhone) {
        try {
          const smsResult = await this.sendSMS({
            to: patientPhone,
            message: shortMessage
          });
          results.push({ type: 'sms', success: true, result: smsResult });
        } catch (error) {
          results.push({ type: 'sms', success: false, error: error.message });
        }
      }

    } catch (error) {
      console.error('❌ Error in appointment reminder:', error);
    }

    return results;
  }

  // Utility methods
  formatPhoneNumber(phone) {
    // Remove any non-digit characters
    const cleaned = phone.replace(/\D/g, '');
    
    // If it's an Indian number (10 digits), add +91
    if (cleaned.length === 10 && cleaned.match(/^[6-9]/)) {
      return `+91${cleaned}`;
    }
    
    // If it already has country code, use as is
    if (cleaned.length > 10) {
      return `+${cleaned}`;
    }
    
    return phone; // Return original if format unclear
  }

  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  // Service status check
  getServiceStatus() {
    return {
      email: this.isEmailEnabled,
      sms: this.isSmsEnabled,
      whatsapp: this.isWhatsAppEnabled,
      credentials: {
        twilio: !!(this.accountSid && this.authToken),
        sendgrid: !!this.sendGridApiKey
      }
    };
  }
}

module.exports = new TwilioService();
