const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Project data file setup
const projectsFile = path.join(__dirname, 'data', 'projects.json');
if (!fs.existsSync(projectsFile)) {
  fs.writeFileSync(projectsFile, '[]');
}

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static('public'));

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('Created uploads directory:', uploadsDir);
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Profile image upload endpoint
app.post('/upload-profile', upload.single('profileImage'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false,
        error: 'No file uploaded' 
      });
    }

    const imagePath = `/uploads/${req.file.filename}`;
    
    console.log('Profile image uploaded:', imagePath);
    
    res.json({ 
      success: true, 
      message: 'Profile image uploaded successfully',
      imagePath: imagePath
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Upload failed: ' + error.message 
    });
  }
});

// Project image upload endpoint
app.post('/upload-project', upload.single('projectImage'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false,
        error: 'No file uploaded' 
      });
    }

    const imagePath = `/uploads/${req.file.filename}`;
    
    console.log('Project image uploaded:', imagePath);
    
    res.json({ 
      success: true, 
      message: 'Project image uploaded successfully',
      imagePath: imagePath
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Upload failed: ' + error.message 
    });
  }
});

// Add new project endpoint (title, description, image)
app.post('/add-project', upload.single('image'), (req, res) => {
  const { title, description } = req.body;
  if (!title || !description || !req.file) {
    return res.status(400).json({ success: false, error: 'Missing fields or image' });
  }
  const newProject = {
    title,
    description,
    imagePath: `/uploads/${req.file.filename}`
  };
  let projects = [];
  try {
    projects = JSON.parse(fs.readFileSync(projectsFile));
  } catch (e) {}
  projects.push(newProject);
  fs.writeFileSync(projectsFile, JSON.stringify(projects, null, 2));
  res.json({ success: true, imagePath: newProject.imagePath });
});

// Get all projects endpoint
app.get('/projects', (req, res) => {
  let projects = [];
  try {
    projects = JSON.parse(fs.readFileSync(projectsFile));
  } catch (e) {}
  res.json(projects);
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        success: false,
        error: 'File too large. Maximum size is 5MB.' 
      });
    }
  }
  res.status(500).json({ 
    success: false,
    error: error.message 
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
  console.log(`📁 Serving files from: ${path.join(__dirname, 'public')}`);
  console.log(`📤 Uploads directory: ${uploadsDir}`);
});