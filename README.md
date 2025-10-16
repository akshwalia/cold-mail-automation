# SMTP Email Automation & Scheduling

An Express.js application that schedules and sends personalized emails at specified times.

## Features

- 📧 **Personalized Emails**: Each recipient gets an email with their name
- ⏰ **Time-based Scheduling**: Schedule emails to be sent at any future date/time
- 🎯 **Batch Processing**: Send to multiple recipients in a single request
- 📊 **Job Management**: View and cancel scheduled jobs
- ✅ **Error Handling**: Robust error handling and validation

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` with your SMTP credentials:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-specific-password
SENDER_NAME=Aksh Walia
SENDER_EMAIL=akshwalia20@gmail.com
PORT=3000
```

#### For Gmail Users:

1. Enable 2-Factor Authentication on your Google account
2. Generate an App-Specific Password:
   - Go to Google Account → Security → 2-Step Verification → App passwords
   - Create a new app password for "Mail"
   - Use this password in `SMTP_PASS`

#### For Other Email Providers:

- **Outlook/Hotmail**: `smtp.office365.com`, port `587`
- **Yahoo**: `smtp.mail.yahoo.com`, port `587`
- **Custom SMTP**: Use your provider's SMTP settings

### 3. Start the Server

```bash
# Production
npm start

# Development (with auto-reload)
npm run dev
```

Server will start on `http://localhost:3000`

## API Endpoints

### 1. Schedule Emails

**POST** `/schedule-emails`

Schedule emails to be sent at a specific time.

**Request Body:**
```json
{
  "time": "2025-10-17T14:30:00Z",
  "people": [
    {
      "name": "Alice Johnson",
      "email": "alice.johnson@example.com"
    },
    {
      "name": "Bob Smith",
      "email": "bob.smith@example.com"
    }
  ]
}
```

**Response:**
```json
{
  "message": "Emails scheduled successfully",
  "jobId": "1729123456789-abc123def",
  "scheduledTime": "2025-10-17T14:30:00.000Z",
  "recipientCount": 2,
  "recipients": [
    { "name": "Alice Johnson", "email": "alice.johnson@example.com" },
    { "name": "Bob Smith", "email": "bob.smith@example.com" }
  ]
}
```

### 2. View Scheduled Jobs

**GET** `/scheduled-jobs`

Get all currently scheduled jobs.

**Response:**
```json
{
  "totalJobs": 1,
  "jobs": [
    {
      "jobId": "1729123456789-abc123def",
      "scheduledTime": "2025-10-17T14:30:00.000Z",
      "recipientCount": 2,
      "people": [...]
    }
  ]
}
```

### 3. Cancel Scheduled Job

**DELETE** `/scheduled-jobs/:jobId`

Cancel a scheduled job before it executes.

**Response:**
```json
{
  "message": "Scheduled job cancelled successfully",
  "jobId": "1729123456789-abc123def"
}
```

### 4. Send Immediately (Testing)

**POST** `/send-now`

Send emails immediately without scheduling (useful for testing).

**Request Body:**
```json
{
  "people": [
    {
      "name": "Test User",
      "email": "test@example.com"
    }
  ]
}
```

### 5. Health Check

**GET** `/health`

Check server status.

**Response:**
```json
{
  "status": "OK",
  "scheduledJobs": 1,
  "message": "Email scheduling service is running"
}
```

## Usage Examples

### Using cURL

```bash
# Schedule emails
curl -X POST http://localhost:3000/schedule-emails \
  -H "Content-Type: application/json" \
  -d '{
    "time": "2025-10-17T14:30:00Z",
    "people": [
      {
        "name": "Alice Johnson",
        "email": "alice.johnson@example.com"
      }
    ]
  }'

# View scheduled jobs
curl http://localhost:3000/scheduled-jobs

# Cancel a job
curl -X DELETE http://localhost:3000/scheduled-jobs/1729123456789-abc123def
```

### Using JavaScript (fetch)

```javascript
// Schedule emails
const response = await fetch('http://localhost:3000/schedule-emails', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    time: '2025-10-17T14:30:00Z',
    people: [
      { name: 'Alice Johnson', email: 'alice.johnson@example.com' }
    ]
  })
});

const result = await response.json();
console.log(result);
```

## Email Template

The email template is located in `templates/emailTemplate.js` and includes:
- Personalized greeting with recipient's name
- Professional formatting
- Both HTML and plain text versions
- Responsive design

To customize the template, edit the `getEmailContent()` function in `templates/emailTemplate.js`.

## Project Structure

```
smtp-automation/
├── server.js                 # Main Express server
├── services/
│   └── emailService.js       # Email sending logic
├── templates/
│   └── emailTemplate.js      # Email template
├── .env                      # Environment variables (not in git)
├── .env.example              # Example environment variables
├── package.json              # Dependencies
└── README.md                 # Documentation
```

## How It Works

1. **Scheduling**: Uses `node-schedule` to schedule jobs at specific times
2. **Email Sending**: Uses `nodemailer` to send emails via SMTP
3. **Personalization**: Replaces `{name}` placeholder with recipient's actual name
4. **Job Management**: Tracks all scheduled jobs in memory for monitoring

## Important Notes

- ⚠️ Scheduled jobs are stored in memory. If the server restarts, scheduled jobs will be lost.
- ⚠️ For production use, consider using a persistent queue system like Bull/BullMQ with Redis
- ⚠️ Make sure your scheduled time is in the future and uses ISO 8601 format
- ⚠️ The server must be running continuously for scheduled emails to be sent

## Troubleshooting

### "Invalid login" error
- Make sure you're using an app-specific password (not your regular email password)
- Enable "Less secure app access" if using Gmail (not recommended) or use app passwords

### Emails not being sent
- Check your SMTP credentials in `.env`
- Verify your SMTP server settings (host, port)
- Check console logs for detailed error messages

### Scheduled jobs not executing
- Make sure the server is running at the scheduled time
- Verify the time is in the future
- Check that the time format is ISO 8601 (e.g., `2025-10-17T14:30:00Z`)

## License

ISC

