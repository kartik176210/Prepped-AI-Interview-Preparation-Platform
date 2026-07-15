const fs = require('fs');
const pdfParse = require('pdf-parse');
const supabase = require('../db');

async function uploadResume(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach a PDF resume.' });
    }

    const buffer = fs.readFileSync(req.file.path);
    let extractedText = '';
    try {
      const parsed = await pdfParse(buffer);
      extractedText = parsed.text.slice(0, 15000); // guard against huge files
    } catch (e) {
      console.warn('pdf-parse failed, continuing without extracted text:', e.message);
    }

    const { data: resume, error } = await supabase
      .from('resumes')
      .insert({
        user_id: req.user.id,
        file_name: req.file.originalname,
        extracted_text: extractedText,
      })
      .select('id, file_name, created_at')
      .single();

    if (error) throw error;

    // Clean up local file (we only persist extracted text, not the binary)
    fs.unlink(req.file.path, () => {});

    res.status(201).json({ resume });
  } catch (err) {
    console.error('uploadResume error:', err.message);
    res.status(500).json({ error: 'Could not process resume. Please try again.' });
  }
}

async function listResumes(req, res) {
  try {
    const { data, error } = await supabase
      .from('resumes')
      .select('id, file_name, created_at')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ resumes: data });
  } catch (err) {
    console.error('listResumes error:', err.message);
    res.status(500).json({ error: 'Could not load resumes.' });
  }
}

module.exports = { uploadResume, listResumes };
