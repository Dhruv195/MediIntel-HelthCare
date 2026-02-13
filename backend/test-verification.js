const nodemailer = require('nodemailer');
require('dotenv').config();

// Test SMTP configuration
async function testSMTP() {
  console.log('🔧 Testing SMTP configuration...');
  console.log('SMTP_HOST:', process.env.SMTP_HOST);
  console.log('SMTP_PORT:', process.env.SMTP_PORT);
  console.log('SMTP_USER:', process.env.SMTP_USER);
  console.log('SMTP_PASS:', process.env.SMTP_PASS ? '***SET***' : 'NOT SET');
  
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('❌ SMTP configuration incomplete - will use demo mode');
    return false;
  }
  
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    
    // Verify connection
    await transporter.verify();
    console.log('✅ SMTP connection successful');
    return true;
  } catch (error) {
    console.log('❌ SMTP connection failed:', error.message);
    return false;
  }
}

// Test verification code generation
function testVerificationCode() {
  console.log('\n🔧 Testing verification code generation...');
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  console.log('Generated code:', code);
  console.log('Code length:', code.length);
  console.log('Code is numeric:', /^\d{6}$/.test(code));
  return code;
}

// Test email sending
async function testEmailSending(code) {
  console.log('\n🔧 Testing email sending...');
  
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('📧 Demo mode - verification code would be:', code);
    console.log('📧 In production, this code would be sent via email');
    return;
  }
  
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
    
    const mailOptions = {
      from: {
        name: 'MediIntel Test',
        address: process.env.SMTP_USER
      },
      to: 'test@example.com', // Replace with your test email
      subject: 'MediIntel Verification Test',
      html: `
        <h1>MediIntel Verification Test</h1>
        <p>This is a test email to verify SMTP configuration.</p>
        <p>Verification code: <strong>${code}</strong></p>
        <p>Time: ${new Date().toISOString()}</p>
      `
    };
    
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Test email sent successfully');
    console.log('Message ID:', info.messageId);
  } catch (error) {
    console.log('❌ Test email failed:', error.message);
  }
}

// Main test function
async function runTests() {
  console.log('🚀 Starting MediIntel Email Verification Tests\n');
  
  const smtpWorking = await testSMTP();
  const verificationCode = testVerificationCode();
  
  if (smtpWorking) {
    await testEmailSending(verificationCode);
  }
  
  console.log('\n📋 Test Summary:');
  console.log('- SMTP Configuration:', smtpWorking ? '✅ Working' : '❌ Not configured');
  console.log('- Verification Code Generation:', '✅ Working');
  console.log('- Email Sending:', smtpWorking ? '✅ Tested' : '❌ Demo mode only');
  
  console.log('\n💡 Next Steps:');
  if (!smtpWorking) {
    console.log('1. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in your .env file');
    console.log('2. Restart the backend server');
    console.log('3. Try registering a new user');
  } else {
    console.log('1. SMTP is working - try registering a new user');
    console.log('2. Check your email for the verification code');
  }
}

// Run tests
runTests().catch(console.error);
