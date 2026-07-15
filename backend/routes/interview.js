const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const {
  startSession,
  submitAnswer,
  completeSession,
  listSessions,
  getSession,
} = require('../controllers/interviewController');

router.post('/start', requireAuth, startSession);
router.post('/answer', requireAuth, submitAnswer);
router.post('/:sessionId/complete', requireAuth, completeSession);
router.get('/sessions', requireAuth, listSessions);
router.get('/sessions/:sessionId', requireAuth, getSession);

module.exports = router;
