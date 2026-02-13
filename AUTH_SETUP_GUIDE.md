# 🔐 Authentication Enhancement Setup Guide

This guide explains how to set up and configure the enhanced authentication features for MediIntel, including email verification and Google OAuth login.

## ✨ New Features Added

### 🔹 Email Verification System
- 6-digit verification codes sent via email after registration
- Email verification page with code input and resend functionality
- Users must verify their email before accessing the application
- Automatic expiration of verification codes (10 minutes)
- Rate limiting with attempt counters

### 🔹 Google OAuth Login
- "Sign in with Google" button on the login page
- Seamless integration with Google authentication
- Automatic user creation for new Google users
- JWT token generation for Google-authenticated users

### 🔹 UI Enhancements
- Modern divider with "or continue with" text
- Styled Google sign-in button with official Google branding
- Clean email verification form with proper UX
- Resend code functionality with cooldown timer

## 🛠️ Setup Instructions

### 1. Backend Configuration

#### Environment Variables
Add these variables to your `backend/.env` file:

```env
# Email Configuration (Gmail - for Google OAuth)
GMAIL_USER=your-gmail-address@gmail.com
GMAIL_APP_PASSWORD=your-gmail-app-password

# SMTP Configuration (Mailtrap for development)
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your-mailtrap-username
SMTP_PASS=your-mailtrap-password

# Google OAuth Configuration
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Session Configuration
SESSION_SECRET=your-super-secret-session-key-change-in-production

# Frontend URL for OAuth redirects
FRONTEND_URL=http://localhost:3000
```

#### Email Configuration Options

**Option 1: Mailtrap (Recommended for Development)**
1. Create a free account at [Mailtrap.io](https://mailtrap.io/)
2. Go to Email Testing > Inboxes and select your inbox
3. Copy the SMTP credentials and add them to your `.env` file:
```env
SMTP_HOST=smtp.mailtrap.io
SMTP_PORT=587
SMTP_USER=your-mailtrap-username
SMTP_PASS=your-mailtrap-password
```
 
**Option 2: Gmail (For Production)**
1. Enable 2-Factor Authentication on your Gmail account
2. Go to Google Account Settings > Security > App passwords
3. Generate an app password for "Mail"
4. Use this app password in `GMAIL_APP_PASSWORD` (not your regular password)

#### Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing project
3. Enable the Google+ API
4. Go to Credentials > Create Credentials > OAuth 2.0 Client ID
5. Set application type to "Web application"
6. Add authorized redirect URIs:
   - `http://localhost:5000/api/v1/auth/google/callback` (development)
   - Your production backend URL + `/api/v1/auth/google/callback`
7. Copy the Client ID and Client Secret to your `.env` file

#### Install New Dependencies
The required packages are already installed:
- `passport`
- `passport-google-oauth20`
- `express-session`

### 2. Frontend Configuration

#### Environment Variables
Add this to your `frontend/.env` file:

```env
# Google OAuth Configuration
REACT_APP_GOOGLE_CLIENT_ID=your-google-client-id
```

Use the same Google Client ID from your Google Cloud Console.

### 3. Database Schema Updates

The User model has been automatically updated with new fields:
- `verified`: Boolean (default: false)
- `verificationCode`: String
- `verificationCodeExpires`: Date
- `verificationCodeAttempts`: Number

These will be added automatically when you restart your application.

## 🔄 User Flow

### Registration Flow
1. User fills out registration form
2. Account is created with `verified: false`
3. 6-digit verification code is generated and sent via email verification service
4. 6-digit confirmation code is generated and saved to user record
5. Beautiful welcome email with confirmation code is sent via Mailtrap/SMTP
6. User receives success message: "Check your email for a welcome message and confirmation code"
7. User is redirected to email verification page
8. User enters 6-digit verification code
9. On successful verification, user is marked as verified
10. User can now log in normally

### Login Flow
1. User can log in with email/password (existing functionality)
2. OR user can click "Sign in with Google"
3. Google OAuth flow handles authentication
4. New users are automatically created and marked as verified
5. Existing Google users are logged in normally
6. JWT tokens are generated for both flows

## 🎯 Demo Mode Support

The system gracefully handles demo mode:
- **Email Verification Service**: If Gmail credentials are not configured, verification codes are logged to console
- **SMTP Service**: If Mailtrap/SMTP credentials are not configured, welcome emails are logged to console with demo mode
- **Google OAuth**: If not configured, the Google sign-in button still appears but will show an error
- **Database**: Works with or without MongoDB connection

## 🧪 Testing

### Email Verification Testing
1. Register a new account
2. Check console logs for verification code if Gmail is not configured
3. Use the displayed code in the verification form
4. Test resend functionality and expiration

### Google OAuth Testing
1. Configure Google OAuth credentials
2. Click "Sign in with Google" on login page
3. Complete Google authentication
4. Verify JWT tokens are generated correctly
5. Test with both new and existing users

## 🔧 Troubleshooting

### Email Not Sending
- Check Gmail credentials in `.env`
- Ensure Gmail App Password is correct (not regular password)
- Check console logs for email service errors
- Verify 2FA is enabled on Gmail account

### Google OAuth Errors
- Verify Google Client ID/Secret are correct
- Check authorized redirect URIs in Google Console
- Ensure frontend and backend URLs match configuration
- Check browser console for JavaScript errors

### Database Issues
- Restart the application to apply schema changes
- Check MongoDB connection
- Verify user collection has new verification fields

## 📝 API Endpoints

### New Authentication Endpoints

#### `POST /api/v1/auth/verify-email`
Verify email with 6-digit code
```json
{
  "email": "user@example.com",
  "code": "123456"
}
```

#### `POST /api/v1/auth/send-code`
Resend verification code
```json
{
  "email": "user@example.com"
}
```

#### `GET /api/v1/auth/google`
Initiate Google OAuth login (redirects to Google)

#### `GET /api/v1/auth/google/callback`
Google OAuth callback (handled by Passport.js)

## 🚀 Production Deployment

### Environment Variables for Production
- Use strong, unique secrets for `JWT_SECRET`, `SESSION_SECRET`
- Use production Gmail account with app password
- Update `FRONTEND_URL` to your production frontend URL
- Update Google OAuth redirect URIs for production domain

### Security Considerations
- Verification codes expire in 10 minutes
- Maximum 5 verification attempts before requiring new code
- Google OAuth uses secure redirect flow
- Session cookies are secure in production mode
- Rate limiting applies to all endpoints

## 🎉 Features Summary

✅ **Preserves all existing functionality**  
✅ **Email verification with 6-digit codes**  
✅ **Google OAuth "Sign in with Google"**  
✅ **Modern UI with dividers and styled buttons**  
✅ **Demo mode compatibility**  
✅ **Production-ready with proper security**  
✅ **Comprehensive error handling**  
✅ **Mobile-responsive design**

The authentication system is now significantly enhanced while maintaining backward compatibility with all existing features!
