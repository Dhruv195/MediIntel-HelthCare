require('dotenv').config();

console.log('🔧 Checking environment variables...\n');

console.log('SMTP Configuration:');
console.log('SMTP_HOST:', process.env.SMTP_HOST || 'NOT SET');
console.log('SMTP_PORT:', process.env.SMTP_PORT || 'NOT SET');
console.log('SMTP_USER:', process.env.SMTP_USER || 'NOT SET');
console.log('SMTP_PASS:', process.env.SMTP_PASS ? '***SET***' : 'NOT SET');

console.log('\nOther Configuration:');
console.log('NODE_ENV:', process.env.NODE_ENV || 'NOT SET');
console.log('PORT:', process.env.PORT || 'NOT SET');
console.log('MONGODB_URI:', process.env.MONGODB_URI ? '***SET***' : 'NOT SET');

console.log('\n📋 Summary:');
const smtpConfigured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;
console.log('SMTP Fully Configured:', smtpConfigured ? '✅ YES' : '❌ NO');

if (!smtpConfigured) {
  console.log('\n💡 To fix SMTP configuration:');
  console.log('1. Create a .env file in the backend/ directory');
  console.log('2. Add your SMTP credentials:');
  console.log('   SMTP_HOST=smtp.mailtrap.io');
  console.log('   SMTP_PORT=587');
  console.log('   SMTP_USER=your-username');
  console.log('   SMTP_PASS=your-password');
  console.log('3. Restart the backend server');
} else {
  console.log('\n✅ SMTP is properly configured!');
}
