import express from 'express';
import { protect } from '../middleware/auth.js';
import { calculateLeakImpact } from '../services/leakCalculator.js';
import { calculateFairnessScore } from '../services/fairnessEngine.js';

const router = express.Router();
router.use(protect);

// Gemini credentials stay server-side in GEMINI_API_KEY. Never expose them to the browser.
router.post('/assistant', async (req, res) => {
  const question = typeof req.body?.message === 'string'
    ? req.body.message.trim().slice(0, 2000)
    : '';

  if (!question) {
    return res.status(400).json({ success: false, message: 'message is required.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      message: 'Gemini AI is not configured. Add GEMINI_API_KEY to the backend environment variables and redeploy.'
    });
  }

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: 'You are PAANI ALERT Water Assistant. Help users with water conservation, water-supply complaints, reporting steps, and general water safety. Be concise, clear, practical, and reply in the language used by the user (including Urdu or Roman Urdu). Never claim to access live sensors, verify a municipal report, dispatch tankers, or diagnose water contamination. If water may be contaminated, advise the user not to drink or cook with it until the relevant local water authority confirms it is safe, and suggest using a safe alternative water source.'
          }]
        },
        contents: [{
          role: 'user',
          parts: [{ text: question }]
        }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 700
        }
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = data.error?.message || '';
      console.error('Gemini API request failed:', response.status, providerMessage.slice(0, 300));
      return res.status(502).json({
        success: false,
        message: response.status === 429
          ? 'Gemini request limit reached. Please try again shortly.'
          : 'Gemini could not process the request. Please try again.'
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('\n')
      .trim();

    if (!answer) {
      return res.status(502).json({ success: false, message: 'Gemini returned an empty response. Please try again.' });
    }

    return res.json({ success: true, answer });
  } catch (error) {
    console.error('Gemini assistant error:', error.name || 'UnknownError');
    return res.status(502).json({
      success: false,
      message: error.name === 'TimeoutError'
        ? 'Gemini took too long to respond. Please try again.'
        : 'Could not reach Gemini. Please try again.'
    });
  }
});

router.post('/leak-impact', (req, res) => {
  const { rateLitersPerHour, durationHours } = req.body || {};
  if (!(Number(rateLitersPerHour) > 0) || !(Number(durationHours) > 0)) {
    return res.status(400).json({ success: false, message: 'Positive rateLitersPerHour and durationHours are required.' });
  }
  res.json({ success: true, data: calculateLeakImpact(rateLitersPerHour, durationHours) });
});

router.post('/fairness-score', (req, res) => {
  const data = calculateFairnessScore(req.body || {});
  res.json({ success: true, data });
});

router.get('/stress-radar', async (req, res, next) => {
  try {
    const { Incident } = await import('../models/Incident.js');
    const rows = await Incident.aggregate([
      { $match: { status: { $nin: ['Resolved', 'Rejected'] } } },
      { $group: {
        _id: '$address',
        reports: { $sum: 1 },
        critical: { $sum: { $cond: [{ $in: ['$severity', ['high', 'critical']] }, 1, 0] } },
        latest: { $max: '$createdAt' },
        avgAgreement: { $avg: '$communityStats.agreementPercentage' }
      } },
      { $sort: { critical: -1, reports: -1 } },
      { $limit: 30 }
    ]);
    res.json({
      success: true,
      data: rows.map(x => ({ ...x, stressScore: Math.min(100, x.critical * 20 + x.reports * 8) }))
    });
  } catch (error) {
    next(error);
  }
});

export default router;
