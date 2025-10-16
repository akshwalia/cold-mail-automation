require('dotenv').config();
const express = require('express');
const multer = require('multer');
const schedule = require('node-schedule');
const fs = require('fs');
const path = require('path');
const emailService = require('./services/emailService');
const { parseCSV } = require('./utils/csvParser');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Middleware
app.use(express.json());

// Store scheduled jobs for tracking
const scheduledJobs = new Map();

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    scheduledJobs: scheduledJobs.size,
    message: 'Email scheduling service is running' 
  });
});

// POST endpoint to schedule emails with form-data support
app.post('/schedule-emails', upload.fields([
  { name: 'resume', maxCount: 1 },
  { name: 'people_csv', maxCount: 1 }
]), async (req, res) => {
  let csvFile = null;
  try {
    const { time, people: peopleJson, position_text, job_link, is_referral } = req.body;
    const resumeFile = req.files?.resume?.[0];
    csvFile = req.files?.people_csv?.[0];

    // Parse people - either from JSON or CSV
    let people;
    
    if (csvFile) {
      // Parse from CSV
      try {
        people = await parseCSV(csvFile.path);
        console.log(`📊 Parsed ${people.length} recipients from CSV`);
      } catch (error) {
        if (csvFile) fs.unlinkSync(csvFile.path);
        if (resumeFile) fs.unlinkSync(resumeFile.path);
        return res.status(400).json({ 
          error: error.message 
        });
      }
    } else if (peopleJson) {
      // Parse from JSON
      try {
        people = JSON.parse(peopleJson);
      } catch (e) {
        if (resumeFile) fs.unlinkSync(resumeFile.path);
        return res.status(400).json({ 
          error: 'Invalid people JSON format' 
        });
      }
    } else {
      if (resumeFile) fs.unlinkSync(resumeFile.path);
      return res.status(400).json({ 
        error: 'Please provide either people JSON or people_csv file' 
      });
    }

    // Clean up CSV file after parsing
    if (csvFile) {
      fs.unlinkSync(csvFile.path);
      csvFile = null;
    }

    // Validation
    if (!time || !people || !Array.isArray(people) || people.length === 0) {
      // Clean up uploaded file
      if (resumeFile) fs.unlinkSync(resumeFile.path);
      return res.status(400).json({ 
        error: 'Invalid request. Required: time, people array' 
      });
    }

    // Validate time format
    const scheduledTime = new Date(time);
    if (isNaN(scheduledTime.getTime())) {
      if (resumeFile) fs.unlinkSync(resumeFile.path);
      return res.status(400).json({ 
        error: 'Invalid time format. Use ISO 8601 format (e.g., 2025-10-17T14:30:00Z)' 
      });
    }

    // Check if time is in the future
    if (scheduledTime <= new Date()) {
      if (resumeFile) fs.unlinkSync(resumeFile.path);
      return res.status(400).json({ 
        error: 'Scheduled time must be in the future' 
      });
    }

    // Validate people array (CSV is already validated in parseCSV)
    if (!csvFile) {
      for (const person of people) {
        if (!person.name || !person.email) {
          if (resumeFile) fs.unlinkSync(resumeFile.path);
          return res.status(400).json({ 
            error: 'Each person must have a name and email' 
          });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email)) {
          if (resumeFile) fs.unlinkSync(resumeFile.path);
          return res.status(400).json({ 
            error: `Invalid email format: ${person.email}` 
          });
        }
      }
    }

    // Create a unique job ID
    const jobId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Store resume path if uploaded
    const resumePath = resumeFile ? resumeFile.path : null;
    const resumeOriginalName = resumeFile ? resumeFile.originalname : null;

    // Debug logging
    console.log('📎 Files received:');
    console.log('  Resume:', resumeFile ? `${resumeFile.originalname} (${resumeFile.path})` : 'None');
    console.log('  CSV:', csvFile ? 'Parsed and deleted' : 'Not provided');

    // Schedule the job
    const job = schedule.scheduleJob(scheduledTime, async () => {
      console.log(`\n🚀 Executing scheduled email job ${jobId} at ${new Date().toISOString()}`);
      
      const results = [];
      for (const person of people) {
        try {
          await emailService.sendEmail({
            name: person.name,
            email: person.email,
            positionText: position_text,
            jobLink: job_link,
            isReferral: is_referral === 'true' || is_referral === true,
            resumePath: resumePath,
            resumeOriginalName: resumeOriginalName
          });
          console.log(`✅ Email sent successfully to ${person.name} (${person.email})`);
          results.push({ 
            name: person.name, 
            email: person.email, 
            status: 'sent' 
          });
        } catch (error) {
          console.error(`❌ Failed to send email to ${person.name} (${person.email}):`, error.message);
          results.push({ 
            name: person.name, 
            email: person.email, 
            status: 'failed', 
            error: error.message 
          });
        }
      }
      
      console.log(`\n📊 Job ${jobId} completed. Results:`, results);
      
      // Clean up resume file after sending
      if (resumePath && fs.existsSync(resumePath)) {
        fs.unlinkSync(resumePath);
        console.log('🗑️  Resume file cleaned up');
      }
      
      // Remove job from tracking after execution
      scheduledJobs.delete(jobId);
    });

    // Store job reference
    scheduledJobs.set(jobId, {
      scheduledTime: scheduledTime.toISOString(),
      recipientCount: people.length,
      people: people.map(p => ({ name: p.name, email: p.email })),
      positionText: position_text,
      jobLink: job_link,
      isReferral: is_referral === 'true' || is_referral === true,
      hasResume: !!resumeFile
    });

    console.log(`\n📅 Scheduled email job ${jobId} for ${scheduledTime.toISOString()}`);
    console.log(`📧 Will send to ${people.length} recipient(s)`);
    console.log(`📝 Template: ${is_referral === 'true' || is_referral === true ? 'Referral' : 'Cold Email'}`);
    console.log(`📎 Resume attached: ${resumeFile ? 'Yes' : 'No'}`);

    res.status(201).json({
      message: 'Emails scheduled successfully',
      jobId,
      scheduledTime: scheduledTime.toISOString(),
      recipientCount: people.length,
      recipients: people.map(p => ({ name: p.name, email: p.email })),
      templateType: is_referral === 'true' || is_referral === true ? 'referral' : 'cold_email',
      hasResume: !!resumeFile
    });

  } catch (error) {
    console.error('Error scheduling emails:', error);
    // Clean up uploaded files on error
    if (req.files) {
      if (req.files.resume?.[0]) fs.unlinkSync(req.files.resume[0].path);
      if (req.files.people_csv?.[0]) fs.unlinkSync(req.files.people_csv[0].path);
    }
    if (csvFile) fs.unlinkSync(csvFile.path);
    res.status(500).json({ 
      error: 'Failed to schedule emails', 
      details: error.message 
    });
  }
});

// GET endpoint to view scheduled jobs
app.get('/scheduled-jobs', (req, res) => {
  const jobs = Array.from(scheduledJobs.entries()).map(([jobId, details]) => ({
    jobId,
    ...details
  }));

  res.json({
    totalJobs: jobs.length,
    jobs
  });
});

// DELETE endpoint to cancel a scheduled job
app.delete('/scheduled-jobs/:jobId', (req, res) => {
  const { jobId } = req.params;
  
  if (scheduledJobs.has(jobId)) {
    // Cancel the job
    const job = schedule.scheduledJobs[jobId];
    if (job) {
      job.cancel();
    }
    scheduledJobs.delete(jobId);
    
    res.json({ 
      message: 'Scheduled job cancelled successfully', 
      jobId 
    });
  } else {
    res.status(404).json({ 
      error: 'Job not found' 
    });
  }
});

// POST endpoint to send emails immediately (for testing)
app.post('/send-now', upload.fields([
  { name: 'resume', maxCount: 1 },
  { name: 'people_csv', maxCount: 1 }
]), async (req, res) => {
  let csvFile = null;
  try {
    const { people: peopleJson, position_text, job_link, is_referral } = req.body;
    const resumeFile = req.files?.resume?.[0];
    csvFile = req.files?.people_csv?.[0];

    // Parse people - either from JSON or CSV
    let people;
    
    if (csvFile) {
      try {
        people = await parseCSV(csvFile.path);
        console.log(`📊 Parsed ${people.length} recipients from CSV`);
      } catch (error) {
        if (csvFile) fs.unlinkSync(csvFile.path);
        if (resumeFile) fs.unlinkSync(resumeFile.path);
        return res.status(400).json({ 
          error: error.message 
        });
      }
      // Clean up CSV after parsing
      fs.unlinkSync(csvFile.path);
      csvFile = null;
    } else if (peopleJson) {
      try {
        people = JSON.parse(peopleJson);
      } catch (e) {
        if (resumeFile) fs.unlinkSync(resumeFile.path);
        return res.status(400).json({ 
          error: 'Invalid people JSON format' 
        });
      }
    } else {
      if (resumeFile) fs.unlinkSync(resumeFile.path);
      return res.status(400).json({ 
        error: 'Please provide either people JSON or people_csv file' 
      });
    }

    if (!people || !Array.isArray(people) || people.length === 0) {
      if (resumeFile) fs.unlinkSync(resumeFile.path);
      return res.status(400).json({ 
        error: 'Invalid request. Required format: { people: [{ name, email }] }' 
      });
    }

    const results = [];
    for (const person of people) {
      try {
        await emailService.sendEmail({
          name: person.name,
          email: person.email,
          positionText: position_text,
          jobLink: job_link,
          isReferral: is_referral === 'true' || is_referral === true,
          resumePath: resumeFile ? resumeFile.path : null,
          resumeOriginalName: resumeFile ? resumeFile.originalname : null
        });
        console.log(`✅ Email sent to ${person.name} (${person.email})`);
        results.push({ 
          name: person.name, 
          email: person.email, 
          status: 'sent' 
        });
      } catch (error) {
        console.error(`❌ Failed to send email to ${person.name}:`, error.message);
        results.push({ 
          name: person.name, 
          email: person.email, 
          status: 'failed', 
          error: error.message 
        });
      }
    }

    // Clean up resume file after sending
    if (resumeFile && fs.existsSync(resumeFile.path)) {
      fs.unlinkSync(resumeFile.path);
    }

    res.json({
      message: 'Email sending completed',
      results
    });

  } catch (error) {
    console.error('Error sending emails:', error);
    if (req.files) {
      if (req.files.resume?.[0]) fs.unlinkSync(req.files.resume[0].path);
      if (req.files.people_csv?.[0]) fs.unlinkSync(req.files.people_csv[0].path);
    }
    if (csvFile) fs.unlinkSync(csvFile.path);
    res.status(500).json({ 
      error: 'Failed to send emails', 
      details: error.message 
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log('\n🚀 Email Scheduling Server Started');
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log(`\n📋 Available endpoints:`);
  console.log(`   GET  /health - Check server status`);
  console.log(`   POST /schedule-emails - Schedule emails (form-data with resume)`);
  console.log(`   GET  /scheduled-jobs - View all scheduled jobs`);
  console.log(`   DELETE /scheduled-jobs/:jobId - Cancel a scheduled job`);
  console.log(`   POST /send-now - Send emails immediately (form-data with resume)`);
  console.log(`\n⚙️  Make sure to configure your SMTP settings in .env file\n`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n🛑 Shutting down gracefully...');
  // Cancel all scheduled jobs
  for (const jobId of scheduledJobs.keys()) {
    const job = schedule.scheduledJobs[jobId];
    if (job) {
      job.cancel();
    }
  }
  process.exit(0);
});
