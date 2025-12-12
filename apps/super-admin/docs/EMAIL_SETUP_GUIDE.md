# Email Setup Guide for Super Admin Portal

## Quick Start

The Super Admin Portal now supports sending emails to tenant administrators for welcome messages and password resets. Follow this guide to set up email functionality.

## Step 1: Choose an Email Provider

You can use either **Resend** (recommended) or **SendGrid**:

### Option A: Resend (Recommended)
- **Pros**: Simple setup, excellent deliverability, developer-friendly
- **Pricing**: Free tier available, pay-as-you-go
- **Setup**: Quick and easy

### Option B: SendGrid
- **Pros**: Enterprise features, high volume support, advanced analytics
- **Pricing**: Free tier available, various plans
- **Setup**: More configuration options

## Step 2: Get API Credentials

### For Resend:
1. Go to [resend.com](https://resend.com)
2. Sign up for an account
3. Verify your sending domain
4. Create an API key in the dashboard
5. Copy the API key (starts with `re_`)

### For SendGrid:
1. Go to [sendgrid.com](https://sendgrid.com)
2. Sign up for an account
3. Verify your sender identity
4. Create an API key in Settings > API Keys
5. Copy the API key (starts with `SG.`)

## Step 3: Configure Environment Variables

Add the following to your `super-admin-portal/.env` file:

### For Resend:
```env
# Email Configuration - Resend
RESEND_API_KEY="re_your_api_key_here"
RESEND_FROM_EMAIL="noreply@yourdomain.com"
RESEND_FROM_NAME="HealthAI Super Admin"
```

### For SendGrid:
```env
# Email Configuration - SendGrid
SENDGRID_API_KEY="SG.your_api_key_here"
SENDGRID_FROM_EMAIL="noreply@yourdomain.com"
SENDGRID_FROM_NAME="HealthAI Super Admin"
SENDGRID_REPLY_TO="support@yourdomain.com"
```

**Important Notes:**
- Replace `yourdomain.com` with your actual domain
- The from email must be verified with your email provider
- Keep your API keys secure and never commit them to version control

## Step 4: Test Configuration

Run the test script to verify your setup:

```bash
cd super-admin-portal
npx tsx scripts/test-email-functionality.ts
```

You should see:
- ✅ Email provider configured
- ✅ Connectivity test passed
- ✅ Email templates working

## Step 5: Verify Email Functionality

### Test Administrator Creation:
1. Go to Super Admin Portal
2. Navigate to any tenant
3. Click "Create Administrator"
4. Fill out the form and submit
5. Check that the success dialog shows "Welcome Email Sent"
6. Verify the administrator receives the welcome email

### Test Password Reset:
1. Go to tenant's administrators list
2. Click the menu for any administrator
3. Select "Reset Password"
4. Confirm the action
5. Verify the administrator receives the password reset email

## Troubleshooting

### Common Issues:

#### "No email provider configured"
- Check that environment variables are set correctly
- Restart the application after adding environment variables
- Verify variable names match exactly (case-sensitive)

#### "Failed to connect to email provider"
- Verify API key is correct and active
- Check that your account is in good standing
- Ensure network connectivity to provider APIs

#### "Email sent but not received"
- Check recipient's spam/junk folder
- Verify sender email is verified with provider
- Check provider dashboard for delivery status
- Ensure recipient email address is valid

#### "Authentication failed"
- Double-check API key is copied correctly
- Verify API key has send permissions
- Check if API key has expired

### Getting Help:

1. **Check Logs**: Look at browser console and server logs for detailed error messages
2. **Test Script**: Run the test script for diagnostic information
3. **Provider Documentation**: Check your email provider's documentation
4. **Support**: Contact your email provider's support if needed

## Email Templates

The system includes professional HTML email templates:

### Welcome Email Features:
- HealthAI branding and styling
- Clear credential presentation
- Security warnings
- Getting started guide
- Professional appearance

### Password Reset Email Features:
- Security-focused design
- Clear instructions
- Expiration information
- Warning about unauthorized access
- Step-by-step guidance

## Security Best Practices

1. **API Key Security**:
   - Store API keys in environment variables only
   - Never commit API keys to version control
   - Rotate API keys regularly
   - Use different keys for different environments

2. **Email Security**:
   - Verify sender domains with email providers
   - Use HTTPS for all login URLs in emails
   - Include security warnings in emails
   - Set appropriate password expiration times

3. **Domain Verification**:
   - Verify your sending domain with the email provider
   - Set up SPF, DKIM, and DMARC records
   - Monitor email deliverability metrics

## Production Considerations

### Before Going Live:
- [ ] Verify sender domain with email provider
- [ ] Set up proper DNS records (SPF, DKIM, DMARC)
- [ ] Test email delivery to various email providers
- [ ] Monitor email deliverability metrics
- [ ] Set up email provider webhooks for delivery tracking
- [ ] Configure proper error handling and logging

### Monitoring:
- Monitor email delivery rates
- Track bounce and complaint rates
- Set up alerts for email failures
- Regular testing of email functionality

## Cost Considerations

### Resend Pricing:
- Free tier: 3,000 emails/month
- Pay-as-you-go: $0.40 per 1,000 emails
- No monthly fees

### SendGrid Pricing:
- Free tier: 100 emails/day
- Essentials: $14.95/month for 50,000 emails
- Pro: $89.95/month for 1.5M emails

Choose based on your expected email volume and feature requirements.

## Next Steps

After setting up email functionality:

1. **Test Thoroughly**: Test both welcome and reset emails
2. **Monitor Delivery**: Keep an eye on email delivery rates
3. **User Training**: Train super admins on the new functionality
4. **Documentation**: Update your internal documentation
5. **Feedback**: Gather feedback from administrators receiving emails

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Run the diagnostic test script
3. Check your email provider's status page
4. Review server logs for detailed error messages
5. Contact your email provider's support if needed

The email functionality is designed to be robust and user-friendly, providing professional communication with tenant administrators while maintaining security best practices.