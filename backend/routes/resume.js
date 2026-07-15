const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadResume, listResumes } = require('../controllers/resumeController');

router.post('/upload', requireAuth, upload.single('resume'), uploadResume);
router.get('/', requireAuth, listResumes);

module.exports = router;
