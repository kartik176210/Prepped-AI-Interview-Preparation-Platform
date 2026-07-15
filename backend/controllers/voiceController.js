const { transcribeAudio } = require('../services/groqService');

async function transcribe(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please record an audio answer first.' });

    const language = typeof req.body.language === 'string' ? req.body.language.slice(0, 10) : undefined;
    const text = await transcribeAudio({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      language,
    });
    res.json({ text });
  } catch (err) {
    console.error('transcribe error:', err.message);
    res.status(500).json({ error: 'Could not transcribe the recording. Please try again.' });
  }
}

module.exports = { transcribe };
