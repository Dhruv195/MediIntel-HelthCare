const axios = require('axios');

// TRAI DLT Compliant SMS Templates
const SMS_TEMPLATES = {
  TOKEN_GENERATED: {
    id: 'TOKEN_001',
    template: 'Token #{token} generated for {name}. Expected wait: {time} mins. {clinicName}',
    dltId: '1234567890' // Replace with actual DLT template ID
  },
  APPOINTMENT_REMINDER: {
    id: 'REMINDER_001',
    template: 'Reminder: Your appointment is tomorrow at {time}. Token #{token}. {clinicName}',
    dltId: '1234567891'
  },
  VISIT_COMPLETE: {
    id: 'COMPLETE_001',
    template: 'Thank you for visiting {clinicName}. Next follow-up: {date}. Get well soon!',
    dltId: '1234567892'
  },
  YOUR_TURN: {
    id: 'TURN_001',
    template: 'Your turn! Please proceed to {doctorName}. Token #{token}. {clinicName}',
    dltId: '1234567893'
  }
};

class SMSService {
  constructor() {
    this.apiKey = process.env.SMS_API_KEY;
    this.senderId = process.env.SMS_SENDER_ID || 'MEDINL';
    this.baseUrl = process.env.SMS_API_URL || 'https://api.textlocal.in';
    this.isEnabled = process.env.SMS_ENABLED === 'true';
    
    // Log SMS configuration
    console.log('📱 SMS Service:', this.isEnabled ? 'Enabled' : 'Disabled (Mock Mode)');
  }

  async sendSMS(phone, message, templateId) {
    try {
      // Ensure phone number is in correct format
      const formattedPhone = this.formatPhoneNumber(phone);
      
      if (!this.isEnabled) {
        console.log('📱 [MOCK SMS] To:', formattedPhone);
        console.log('📱 [MOCK SMS] Message:', message);
        console.log('📱 [MOCK SMS] Template:', templateId);
        return {
          success: true,
          mock: true,
          messageId: `MOCK_${Date.now()}`
        };
      }

      // Send actual SMS via API
      const response = await axios.post(`${this.baseUrl}/send/`, {
        apikey: this.apiKey,
        numbers: formattedPhone,
        message: message,
        sender: this.senderId,
        template_id: templateId
      });

      return {
        success: response.data.status === 'success',
        messageId: response.data.message_id,
        balance: response.data.balance,
        cost: response.data.cost
      };
    } catch (error) {
      console.error('❌ SMS sending failed:', error.message);
      throw new Error('Failed to send SMS');
    }
  }

  formatPhoneNumber(phone) {
    // Remove all non-digits
    const cleaned = phone.replace(/\D/g, '');
    
    // Get last 10 digits
    const last10 = cleaned.slice(-10);
    
    // Add 91 prefix for India
    return `91${last10}`;
  }

  async sendTokenGenerated(visit, clinic) {
    try {
      const patient = visit.patient;
      if (!patient.consent.sms || !patient.phone) {
        return { success: false, reason: 'No SMS consent or phone' };
      }

      const message = SMS_TEMPLATES.TOKEN_GENERATED.template
        .replace('{token}', visit.tokenNumber)
        .replace('{name}', patient.name)
        .replace('{time}', Math.round(visit.waitingTime || 15))
        .replace('{clinicName}', clinic.name || 'the clinic');

      return await this.sendSMS(
        patient.phone,
        message,
        SMS_TEMPLATES.TOKEN_GENERATED.dltId
      );
    } catch (error) {
      console.error('Token SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendAppointmentReminder(appointment, clinic) {
    try {
      const patient = appointment.patient;
      if (!patient.consent.sms || !patient.phone) {
        return { success: false, reason: 'No SMS consent or phone' };
      }

      const appointmentTime = new Date(appointment.visitDate);
      const timeStr = appointmentTime.toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });

      const message = SMS_TEMPLATES.APPOINTMENT_REMINDER.template
        .replace('{time}', timeStr)
        .replace('{token}', appointment.tokenNumber)
        .replace('{clinicName}', clinic.name || 'the clinic');

      return await this.sendSMS(
        patient.phone,
        message,
        SMS_TEMPLATES.APPOINTMENT_REMINDER.dltId
      );
    } catch (error) {
      console.error('Reminder SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendVisitComplete(visit) {
    try {
      const patient = visit.patient;
      if (!patient.consent.sms || !patient.phone) {
        return { success: false, reason: 'No SMS consent or phone' };
      }

      let followUpText = 'Please take care';
      if (visit.followUp?.required && visit.followUp?.suggestedDate) {
        const followUpDate = new Date(visit.followUp.suggestedDate);
        followUpText = followUpDate.toLocaleDateString('en-IN');
      }

      const message = SMS_TEMPLATES.VISIT_COMPLETE.template
        .replace('{clinicName}', 'our clinic')
        .replace('{date}', followUpText);

      return await this.sendSMS(
        patient.phone,
        message,
        SMS_TEMPLATES.VISIT_COMPLETE.dltId
      );
    } catch (error) {
      console.error('Visit complete SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  async sendYourTurn(visit, doctor, clinic) {
    try {
      const patient = visit.patient;
      if (!patient.consent.sms || !patient.phone) {
        return { success: false, reason: 'No SMS consent or phone' };
      }

      const message = SMS_TEMPLATES.YOUR_TURN.template
        .replace('{doctorName}', `Dr. ${doctor.name}`)
        .replace('{token}', visit.tokenNumber)
        .replace('{clinicName}', clinic.name || 'the clinic');

      return await this.sendSMS(
        patient.phone,
        message,
        SMS_TEMPLATES.YOUR_TURN.dltId
      );
    } catch (error) {
      console.error('Your turn SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  // Bulk SMS for daily summaries
  async sendDailySummary(doctors, summaryData) {
    const results = [];
    
    for (const doctor of doctors) {
      if (doctor.notificationPreferences?.dailySummary?.sms && doctor.phone) {
        try {
          const message = `Today's Summary: ${summaryData.totalPatients} patients, ` +
                         `Revenue: ₹${summaryData.revenue}. Check dashboard for details.`;
          
          const result = await this.sendSMS(doctor.phone, message, 'SUMMARY_001');
          results.push({ doctorId: doctor._id, ...result });
        } catch (error) {
          results.push({ doctorId: doctor._id, success: false, error: error.message });
        }
      }
    }
    
    return results;
  }

  // Get SMS balance
  async getBalance() {
    if (!this.isEnabled) {
      return { balance: 'N/A (Mock Mode)', credits: 0 };
    }

    try {
      const response = await axios.get(`${this.baseUrl}/balance/`, {
        params: { apikey: this.apiKey }
      });

      return {
        balance: response.data.balance,
        credits: response.data.credits
      };
    } catch (error) {
      console.error('Balance check error:', error);
      throw new Error('Failed to check SMS balance');
    }
  }
}

// Create singleton instance
const smsService = new SMSService();

module.exports = smsService;
