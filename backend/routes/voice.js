const express = require('express');
const multer = require('multer');
const requireAuth = require('../middleware/auth');
const { transcribe } = require('../controllers/voiceController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    callback(null, file.mimetype.startsWith('audio/'));
  },
});

const router = express.Router();
router.post('/transcribe', requireAuth, upload.single('audio'), transcribe);

module.exports = router;
