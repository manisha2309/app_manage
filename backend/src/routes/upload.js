// const express = require('express');
// const multer = require('multer');
// const path = require('path');
// const fs = require('fs');

// const router = express.Router();

// // const uploadDir = path.join(__dirname, '../../uploads/resumes');
// const uploadDir = path.join(__dirname, '../../uploads/resumes');
// if (!fs.existsSync(uploadDir)) {
//   fs.mkdirSync(uploadDir, { recursive: true });
// }

// const storage = multer.diskStorage({
//   destination: (req, file, cb) => cb(null, uploadDir),
//   filename: (req, file, cb) => {
//     const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
//     cb(null, `${unique}${path.extname(file.originalname)}`);
//   },
// });

// const fileFilter = (req, file, cb) => {
//   const allowed = ['.pdf', '.doc', '.docx'];
//   const ext = path.extname(file.originalname).toLowerCase();
//   if (allowed.includes(ext)) {
//     cb(null, true);
//   } else {
//     cb(new Error('Only PDF, DOC, and DOCX files are allowed'), false);
//   }
// };

// const upload = multer({
//   storage,
//   fileFilter,
//   limits: { fileSize: 5 * 1024 * 1024 },
// });

// router.post('/resume', upload.single('resume'), (req, res) => {
//   if (!req.file) {
//     return res.status(400).json({ message: 'No file uploaded' });
//   }

//   const fileUrl = `${process.env.BACKEND_URL || 'http://localhost:3001'}/uploads/resumes/${req.file.filename}`;

//   res.json({
//     url: fileUrl,
//     filename: req.file.filename,
//     originalName: req.file.originalname,
//     size: req.file.size,
//   });
// });

// module.exports = router;
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const prisma = require('../prisma/client');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Resume upload directory
const resumeDir = path.join(__dirname, '../../uploads/resumes');
if (!fs.existsSync(resumeDir)) {
  fs.mkdirSync(resumeDir, { recursive: true });
}

// Profile photo upload directory
const photoDir = path.join(__dirname, '../../uploads/photos');
if (!fs.existsSync(photoDir)) {
  fs.mkdirSync(photoDir, { recursive: true });
}

// Resume storage
const resumeStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, resumeDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

// Photo storage
const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, photoDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const resumeFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, DOC, and DOCX files are allowed'), false);
  }
};

const photoFilter = (req, file, cb) => {
  const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPG, PNG, and WEBP files are allowed'), false);
  }
};

const uploadResume = multer({ storage: resumeStorage, fileFilter: resumeFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadPhoto = multer({ storage: photoStorage, fileFilter: photoFilter, limits: { fileSize: 2 * 1024 * 1024 } });

// POST /api/upload/resume
router.post('/resume', uploadResume.single('resume'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }
  const fileUrl = `${process.env.BACKEND_URL || 'http://localhost:3001'}/uploads/resumes/${req.file.filename}`;
  res.json({
    url: fileUrl,
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
  });
});

// POST /api/upload/photo
router.post('/photo', authenticate, uploadPhoto.single('photo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const fileUrl = `${process.env.BACKEND_URL || 'http://localhost:3001'}/uploads/photos/${req.file.filename}`;

  // Save to database if candidate
  if (req.user.role === 'CANDIDATE') {
    try {
      await prisma.candidate.update({
        where: { id: req.user.id },
        data: { profilePhotoUrl: fileUrl },
      });
    } catch (err) {
      console.error('Failed to save photo URL to database:', err);
    }
  }

  res.json({
    url: fileUrl,
    filename: req.file.filename,
  });
});

module.exports = router;