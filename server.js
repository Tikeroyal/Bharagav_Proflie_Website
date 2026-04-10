// ============================================================
//  BHARGAVA PORTFOLIO — Backend (Node.js + Express + MongoDB)
//  Deploy on Render (free tier)
// ============================================================

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- MIDDLEWARE ----------
app.use(cors({ origin: process.env.FRONTEND_URL || '*' }));
app.use(express.json());

// ---------- MONGODB CONNECTION ----------
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Atlas connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// ---------- CONTACT SCHEMA ----------
const contactSchema = new mongoose.Schema({
  name:      { type: String, required: true, trim: true },
  email:     { type: String, required: true, trim: true, lowercase: true },
  subject:   { type: String, required: true, trim: true },
  message:   { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now }
});
const Contact = mongoose.model('Contact', contactSchema);

// ---------- EMAIL SETUP (Gmail) ----------
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,   // your Gmail
    pass: process.env.EMAIL_PASS    // Gmail App Password
  }
});

// ---------- ROUTES ----------

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Bhargava Portfolio API running 🚀' });
});

// POST /api/contact — Save message + send email notification
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // Validate
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      return res.status(400).json({ error: 'Invalid email address.' });
    }

    // Save to MongoDB
    const contact = new Contact({ name, email, subject, message });
    await contact.save();

    // Send email notification
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      await transporter.sendMail({
        from: `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
        to: 'doranalabhargavroyal@gmail.com',
        subject: `📬 New Portfolio Message: ${subject}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#1a1a2e;color:#e2e8f0;border-radius:12px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#6366f1,#a855f7);padding:32px;text-align:center;">
              <h1 style="margin:0;color:#fff;font-size:24px;">New Portfolio Message 🚀</h1>
            </div>
            <div style="padding:32px;">
              <table style="width:100%;border-collapse:collapse;">
                <tr><td style="padding:10px;color:#94a3b8;font-size:13px;width:100px;">NAME</td><td style="padding:10px;font-weight:600;">${name}</td></tr>
                <tr><td style="padding:10px;color:#94a3b8;font-size:13px;">EMAIL</td><td style="padding:10px;"><a href="mailto:${email}" style="color:#6366f1;">${email}</a></td></tr>
                <tr><td style="padding:10px;color:#94a3b8;font-size:13px;">SUBJECT</td><td style="padding:10px;">${subject}</td></tr>
                <tr><td style="padding:10px;color:#94a3b8;font-size:13px;vertical-align:top;">MESSAGE</td><td style="padding:10px;line-height:1.7;">${message.replace(/\n/g,'<br/>')}</td></tr>
              </table>
            </div>
            <div style="background:rgba(255,255,255,0.03);padding:16px;text-align:center;font-size:12px;color:#64748b;">
              Received at ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST
            </div>
          </div>
        `
      });
    }

    res.status(201).json({ success: true, message: 'Message received! I will get back to you soon.' });
  } catch (err) {
    console.error('Contact form error:', err);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// GET /api/contacts — View all messages (protect in production with auth)
app.get('/api/contacts', async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

// ---------- START SERVER ----------
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
