import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'database.json');

app.use(cors());
app.use(express.json());

// Helper function to read from database.json
const readDatabase = () => {
  try {
    const data = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database file, returning default empty state:", err);
    return { students: [], faculty: [], clinicalAreas: [], rotationPlan: [] };
  }
};

// Helper function to write to database.json
const writeDatabase = (data) => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error("Error writing database file:", err);
    return false;
  }
};

// ==========================================
// API ENDPOINTS
// ==========================================

// Authenticate / Login endpoint
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email === 'admin@srm.edu' && password === 'admin123') {
    res.json({
      success: true,
      token: 'mock-jwt-token-srm-nurse',
      user: {
        email: 'admin@srm.edu',
        name: 'SRM Admin Tutor',
        role: 'administrator'
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email address or password. Use demo login: admin@srm.edu / admin123'
    });
  }
});

// Get Database state
app.get('/api/state', (req, res) => {
  const db = readDatabase();
  res.json(db);
});

// Update/Save full Database state
app.post('/api/state', (req, res) => {
  const newState = req.body;
  const success = writeDatabase(newState);
  if (success) {
    res.json({ success: true, message: 'Database state updated successfully' });
  } else {
    res.status(500).json({ success: false, message: 'Failed to write to database storage' });
  }
});

// Explicit Enroll Student API
app.post('/api/students/enroll', (req, res) => {
  const newStudent = req.body;
  const db = readDatabase();
  
  if (!newStudent.roll || !newStudent.name) {
    return res.status(400).json({ success: false, message: 'Roll number and Name are required' });
  }
  
  // Check for duplicate roll
  const exists = db.students.some(st => st.roll === newStudent.roll);
  if (exists) {
    return res.status(400).json({ success: false, message: 'Student roll number already exists' });
  }
  
  // Set defaults
  newStudent.posting = newStudent.posting || 'Unassigned';
  newStudent.attendance = parseInt(newStudent.attendance) || 100;
  newStudent.competency = parseInt(newStudent.competency) || 20;
  newStudent.dissertation = newStudent.dissertation || 'Proposal Submission';
  newStudent.checkedSkills = newStudent.checkedSkills || [];
  
  db.students.push(newStudent);
  writeDatabase(db);
  
  res.status(201).json({
    success: true,
    message: `Student ${newStudent.name} enrolled successfully!`,
    student: newStudent
  });
});

app.listen(PORT, () => {
  console.log(`[Express Backend] Server running at http://localhost:${PORT}`);
});
