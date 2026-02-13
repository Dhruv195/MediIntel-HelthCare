const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    // Default to mock mode
    this.mockMode = true;
    // Configure email transporter
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });

    // Verify connection configuration
    try {
      // Default to mock mode until verified
      this.mockMode = true;
      
      // Only attempt verification if credentials are provided
      if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
        this.transporter.verify()
          .then(() => {
            console.log('✅ Email service ready for message delivery');
            this.mockMode = false;
          })
          .catch((error) => {
            console.log('❌ Email service configuration error:', error.message);
            console.log('📧 Email notifications will use mock mode');
          });
      } else {
        console.log('📧 No email credentials found. Email notifications will use mock mode');
      }
    } catch (error) {
      console.log('❌ Email service initialization error:', error.message);
      console.log('📧 Email notifications will use mock mode');
    }
  }

  async sendEmail(to, subject, htmlContent, textContent = '') {
    try {
      if (this.mockMode) {
        // Mock email sending for development
        console.log('\n📧 MOCK EMAIL SENT:');
        console.log('To:', to);
        console.log('Subject:', subject);
        console.log('Content:', textContent || htmlContent.replace(/<[^>]*>/g, ''));
        console.log('-------------------\n');
        return { success: true, messageId: 'mock-' + Date.now() };
      }

      const mailOptions = {
        from: `"MediIntel Health" <${process.env.EMAIL_FROM || 'noreply@mediintel.com'}>`,
        to,
        subject,
        html: htmlContent,
        text: textContent
      };

      const result = await this.transporter.sendMail(mailOptions);
      console.log('✅ Email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };

    } catch (error) {
      console.error('❌ Email sending failed:', error.message);
      return { success: false, error: error.message };
    }
  }

  // Appointment confirmation email
  async sendAppointmentConfirmation(appointment, patient, doctor) {
    const subject = 'Appointment Confirmation - MediIntel';
    
    const appointmentDate = new Date(appointment.date);
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const timeStr = appointmentDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Appointment Confirmation</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #3B82F6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
          .appointment-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3B82F6; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 14px; }
          .status-badge { display: inline-block; padding: 4px 12px; background: #FEF3C7; color: #92400E; border-radius: 20px; font-size: 12px; font-weight: bold; }
          .important { background: #FEF2F2; border: 1px solid #FECACA; border-radius: 6px; padding: 15px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🏥 MediIntel Health</h1>
            <h2>Appointment Confirmation</h2>
          </div>
          
          <div class="content">
            <p>Dear ${patient.name},</p>
            
            <p>Your appointment has been successfully scheduled! Here are the details:</p>
            
            <div class="appointment-card">
              <h3>📅 Appointment Details</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Doctor:</td>
                  <td style="padding: 8px 0;">Dr. ${doctor.name}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Date:</td>
                  <td style="padding: 8px 0;">${dateStr}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Time:</td>
                  <td style="padding: 8px 0;">${timeStr}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Duration:</td>
                  <td style="padding: 8px 0;">${appointment.duration || 30} minutes</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Type:</td>
                  <td style="padding: 8px 0;">${appointment.type || 'Consultation'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Status:</td>
                  <td style="padding: 8px 0;"><span class="status-badge">${appointment.status?.toUpperCase() || 'SCHEDULED'}</span></td>
                </tr>
              </table>
            </div>

            ${appointment.urgency === 'emergency' ? `
              <div class="important">
                <strong>🚨 Emergency Appointment</strong><br>
                This is marked as an emergency appointment. Please arrive 15 minutes early and bring any relevant medical documents.
              </div>
            ` : ''}

            ${appointment.timeWindow && appointment.timeWindow !== 'flexible' ? `
              <p><strong>Preferred Time Window:</strong> ${appointment.timeWindow} 
              ${!appointment.time ? '<br><em>Final time confirmation will be sent separately within your preferred window.</em>' : ''}</p>
            ` : ''}

            <h3>📋 Next Steps:</h3>
            <ul>
              <li>Save this confirmation for your records</li>
              <li>Arrive 15 minutes before your appointment time</li>
              <li>Bring a valid ID and insurance card</li>
              <li>Prepare any questions you want to discuss</li>
              ${appointment.symptoms ? '<li>Your symptom analysis has been shared with the doctor</li>' : ''}
            </ul>

            <h3>📞 Need to Change or Cancel?</h3>
            <p>Please contact us at least 24 hours in advance:</p>
            <ul>
              <li>Phone: (555) 123-4567</li>
              <li>Email: appointments@mediintel.com</li>
              <li>Online: Log into your patient portal</li>
            </ul>
          </div>
          
          <div class="footer">
            <p>Thank you for choosing MediIntel Health!</p>
            <p>This is an automated message. Please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    const textContent = `
      APPOINTMENT CONFIRMATION - MediIntel Health
      
      Dear ${patient.name},
      
      Your appointment has been confirmed:
      
      Doctor: Dr. ${doctor.name}
      Date: ${dateStr}
      Time: ${timeStr}
      Duration: ${appointment.duration || 30} minutes
      Type: ${appointment.type || 'Consultation'}
      Status: ${appointment.status?.toUpperCase() || 'SCHEDULED'}
      
      Please arrive 15 minutes early and bring a valid ID and insurance card.
      
      To change or cancel, contact us at (555) 123-4567 or appointments@mediintel.com
      
      Thank you for choosing MediIntel Health!
    `;

    return await this.sendEmail(patient.email, subject, htmlContent, textContent);
  }

  // Doctor notification email
  async sendDoctorNotification(appointment, patient, doctor) {
    const subject = `New Appointment Scheduled - ${patient.name}`;
    
    const appointmentDate = new Date(appointment.date);
    const dateStr = appointmentDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const timeStr = appointmentDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>New Appointment Scheduled</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #10B981; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
          .patient-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #10B981; }
          .urgent { border-left-color: #EF4444; background: #FEF2F2; }
          .symptoms { background: #EEF2FF; border: 1px solid #C7D2FE; border-radius: 6px; padding: 15px; margin: 15px 0; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🩺 MediIntel Health</h1>
            <h2>New Appointment Scheduled</h2>
          </div>
          
          <div class="content">
            <p>Dear Dr. ${doctor.name},</p>
            
            <p>A new appointment has been scheduled with you:</p>
            
            <div class="patient-card ${appointment.urgency === 'emergency' ? 'urgent' : ''}">
              <h3>👤 Patient Information</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Name:</td>
                  <td style="padding: 8px 0;">${patient.name}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Email:</td>
                  <td style="padding: 8px 0;">${patient.email}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Age:</td>
                  <td style="padding: 8px 0;">${patient.age || 'Not specified'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Gender:</td>
                  <td style="padding: 8px 0;">${patient.gender || 'Not specified'}</td>
                </tr>
              </table>
              
              <h3>📅 Appointment Details</h3>
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Date:</td>
                  <td style="padding: 8px 0;">${dateStr}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Time:</td>
                  <td style="padding: 8px 0;">${timeStr}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Duration:</td>
                  <td style="padding: 8px 0;">${appointment.duration || 30} minutes</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Type:</td>
                  <td style="padding: 8px 0;">${appointment.type || 'Consultation'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Urgency:</td>
                  <td style="padding: 8px 0;"><strong style="color: ${appointment.urgency === 'emergency' ? '#EF4444' : appointment.urgency === 'urgent' ? '#F59E0B' : '#10B981'}">${appointment.urgency?.toUpperCase() || 'ROUTINE'}</strong></td>
                </tr>
                ${appointment.timeWindow ? `
                <tr>
                  <td style="padding: 8px 0; font-weight: bold;">Preferred Window:</td>
                  <td style="padding: 8px 0;">${appointment.timeWindow}</td>
                </tr>
                ` : ''}
              </table>
            </div>

            ${appointment.symptoms ? `
              <div class="symptoms">
                <h3>🔍 Reported Symptoms</h3>
                <p>${appointment.symptoms}</p>
                ${appointment.diagnosticReportId ? '<p><em>AI symptom analysis available in patient portal.</em></p>' : ''}
              </div>
            ` : ''}

            ${appointment.notes ? `
              <div style="background: #F3F4F6; padding: 15px; border-radius: 6px; margin: 15px 0;">
                <h3>📝 Additional Notes</h3>
                <p>${appointment.notes}</p>
              </div>
            ` : ''}

            <p><strong>Action Required:</strong></p>
            <ul>
              <li>Review patient information and symptoms</li>
              <li>Confirm or reschedule the appointment time</li>
              <li>Prepare for the consultation</li>
              ${appointment.urgency === 'emergency' ? '<li><strong>EMERGENCY:</strong> Contact patient immediately if needed</li>' : ''}
            </ul>
          </div>
        </div>
      </body>
      </html>
    `;

    const textContent = `
      NEW APPOINTMENT SCHEDULED - MediIntel Health
      
      Dear Dr. ${doctor.name},
      
      Patient: ${patient.name} (${patient.email})
      Date: ${dateStr}
      Time: ${timeStr}
      Type: ${appointment.type || 'Consultation'}
      Urgency: ${appointment.urgency?.toUpperCase() || 'ROUTINE'}
      
      ${appointment.symptoms ? `Symptoms: ${appointment.symptoms}` : ''}
      ${appointment.notes ? `Notes: ${appointment.notes}` : ''}
      
      Please confirm or reschedule via the doctor portal.
    `;

    return await this.sendEmail(doctor.email, subject, htmlContent, textContent);
  }

  // Appointment reminder email
  async sendAppointmentReminder(appointment, patient, doctor) {
    const subject = 'Appointment Reminder - Tomorrow';
    
    const appointmentDate = new Date(appointment.date);
    const timeStr = appointmentDate.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Appointment Reminder</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #F59E0B; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 8px 8px; }
          .reminder-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #F59E0B; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⏰ Appointment Reminder</h1>
            <h2>MediIntel Health</h2>
          </div>
          
          <div class="content">
            <p>Dear ${patient.name},</p>
            
            <p>This is a friendly reminder about your upcoming appointment:</p>
            
            <div class="reminder-card">
              <h3>📅 Tomorrow's Appointment</h3>
              <p><strong>Doctor:</strong> Dr. ${doctor.name}</p>
              <p><strong>Time:</strong> ${timeStr}</p>
              <p><strong>Duration:</strong> ${appointment.duration || 30} minutes</p>
            </div>

            <h3>📋 Reminders:</h3>
            <ul>
              <li>Arrive 15 minutes early</li>
              <li>Bring your ID and insurance card</li>
              <li>Bring a list of current medications</li>
              <li>Prepare any questions you want to ask</li>
            </ul>

            <p>Need to reschedule? Contact us at (555) 123-4567</p>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail(patient.email, subject, htmlContent);
  }
}

module.exports = new EmailService();