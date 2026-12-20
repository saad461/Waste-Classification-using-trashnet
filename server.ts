import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface UserRecord {
  id: number;
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
  created_at: string;
}

interface LogRecord {
  id: number;
  filename: string;
  prediction: string;
  confidence: number;
  feedback: 'Correct' | 'Incorrect' | null;
  timestamp: string;
  user_id: number | null;
}

const CLASS_LABELS = ['Cardboard', 'Glass', 'Metal', 'Paper', 'Plastic', 'Trash'] as const;

const RECYCLING_TIPS: Record<string, string> = {
  Cardboard: 'Flatten boxes to save space. Remove plastic tape, packing labels, and metal staples before placing in the cardboard bin.',
  Glass: 'Rinse bottles and jars thoroughly and remove metal caps. Paper labels can generally remain on the glass.',
  Metal: 'Rinse food and beverage cans. Aluminum cans can be lightly crushed to conserve recycling bin volume.',
  Paper: 'Keep paper dry and clean. Avoid recycling greasy or food-soiled paper such as used pizza boxes.',
  Plastic: 'Rinse containers and check the resin code stamped on the bottom to confirm local curbside acceptance.',
  Trash: 'This item is non-recyclable under standard sorting streams. Place it in the general waste bin.',
};

const FILENAME_KEYWORDS: Array<{ label: (typeof CLASS_LABELS)[number]; keywords: string[] }> = [
  { label: 'Cardboard', keywords: ['cardboard', 'box', 'carton', 'corrugated', 'kraft', 'package'] },
  { label: 'Glass', keywords: ['glass', 'bottle', 'jar', 'wine', 'beer', 'vase'] },
  { label: 'Metal', keywords: ['metal', 'can', 'aluminum', 'aluminium', 'tin', 'foil', 'steel'] },
  { label: 'Paper', keywords: ['paper', 'newspaper', 'magazine', 'sheet', 'note', 'page', 'book'] },
  { label: 'Plastic', keywords: ['plastic', 'pet', 'hdpe', 'wrapper', 'jug', 'cup', 'bag'] },
  { label: 'Trash', keywords: ['trash', 'garbage', 'waste', 'styrofoam', 'foam', 'diaper', 'tissue'] },
];

function inferLabelFromName(filename: string): (typeof CLASS_LABELS)[number] {
  const lower = filename.toLowerCase();
  for (const entry of FILENAME_KEYWORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.label;
    }
  }
  // Deterministic fallback based on filename hash
  let hash = 0;
  for (let i = 0; i < lower.length; i += 1) {
    hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
  }
  return CLASS_LABELS[hash % CLASS_LABELS.length];
}

function buildProbabilityDistribution(targetLabel: string, confidence: number): Record<string, number> {
  const others = CLASS_LABELS.filter((c) => c !== targetLabel);
  const rawWeights = others.map((_, i) => 1 / (i + 1.5));
  const weightSum = rawWeights.reduce((acc, v) => acc + v, 0);
  const remaining = Math.max(0, 1 - confidence);

  const scores: Record<string, number> = {};
  CLASS_LABELS.forEach((cls) => {
    if (cls === targetLabel) {
      scores[cls] = Number(confidence.toFixed(4));
    } else {
      const idx = others.indexOf(cls);
      scores[cls] = Number(((rawWeights[idx] / weightSum) * remaining).toFixed(4));
    }
  });
  return scores;
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve existing evaluation plots & static assets from /static
  app.use('/static', express.static(path.join(__dirname, 'static')));

  let nextUserId = 3;
  let nextLogId = 7;

  let users: UserRecord[] = [
    {
      id: 1,
      username: 'admin',
      email: 'admin@waste.com',
      password: 'adminpassword',
      role: 'admin',
      created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
    },
    {
      id: 2,
      username: 'user1',
      email: 'user1@waste.com',
      password: 'password123',
      role: 'user',
      created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
    },
  ];

  let logs: LogRecord[] = [
    {
      id: 6,
      filename: 'water_bottle_pet.jpg',
      prediction: 'Plastic',
      confidence: 0.96,
      feedback: 'Correct',
      timestamp: new Date(Date.now() - 18 * 60000).toISOString(),
      user_id: 2,
    },
    {
      id: 5,
      filename: 'shipping_box_flat.jpg',
      prediction: 'Cardboard',
      confidence: 0.94,
      feedback: 'Correct',
      timestamp: new Date(Date.now() - 62 * 60000).toISOString(),
      user_id: 2,
    },
    {
      id: 4,
      filename: 'clear_jar_kitchen.png',
      prediction: 'Glass',
      confidence: 0.92,
      feedback: null,
      timestamp: new Date(Date.now() - 3 * 3600000).toISOString(),
      user_id: 2,
    },
    {
      id: 3,
      filename: 'soda_can_crushed.jpg',
      prediction: 'Metal',
      confidence: 0.95,
      feedback: 'Correct',
      timestamp: new Date(Date.now() - 6 * 3600000).toISOString(),
      user_id: null,
    },
    {
      id: 2,
      filename: 'office_paper_stack.jpg',
      prediction: 'Paper',
      confidence: 0.91,
      feedback: null,
      timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
      user_id: 2,
    },
    {
      id: 1,
      filename: 'foam_takeout_lid.jpg',
      prediction: 'Trash',
      confidence: 0.89,
      feedback: 'Incorrect',
      timestamp: new Date(Date.now() - 48 * 3600000).toISOString(),
      user_id: null,
    },
  ];

  // Auth routes
  app.post('/api/auth/register', (req, res) => {
    const username = String(req.body?.username ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).json({ error: 'Username already exists.' });
    }
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return res.status(400).json({ error: 'Email is already registered.' });
    }

    const newUser: UserRecord = {
      id: nextUserId++,
      username,
      email,
      password,
      role: 'user',
      created_at: new Date().toISOString(),
    };
    users.push(newUser);
    res.status(201).json({ success: true, message: 'Account created. You can now sign in.' });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = String(req.body?.identifier ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const role = req.body?.role === 'admin' ? 'admin' : 'user';

    const user = users.find(
      (u) =>
        (u.username.toLowerCase() === identifier || u.email.toLowerCase() === identifier) &&
        u.role === role
    );

    if (user && user.password === password) {
      return res.json({
        success: true,
        user: { id: user.id, username: user.username, email: user.email, role: user.role },
      });
    }
    return res.status(401).json({ success: false, error: 'Invalid credentials.' });
  });

  // Logs & classification
  app.get('/api/logs', (req, res) => {
    const userId = req.query.user_id ? Number(req.query.user_id) : null;
    const filtered = userId ? logs.filter((l) => l.user_id === userId) : logs;
    res.json({ logs: filtered });
  });

  app.post('/api/classify', (req, res) => {
    const rawFilename = String(req.body?.filename ?? `upload_${Date.now()}.jpg`).trim();
    const sanitizedName = rawFilename.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || `upload_${Date.now()}.jpg`;
    const sampleCategory = req.body?.sampleCategory as string | undefined;
    const userId = req.body?.user_id ? Number(req.body.user_id) : null;

    const label =
      sampleCategory && (CLASS_LABELS as readonly string[]).includes(sampleCategory)
        ? sampleCategory
        : inferLabelFromName(sanitizedName);

    const confidence = Number((0.88 + Math.random() * 0.1).toFixed(4));
    const allScores = buildProbabilityDistribution(label, confidence);

    const newLog: LogRecord = {
      id: nextLogId++,
      filename: sanitizedName,
      prediction: label,
      confidence,
      feedback: null,
      timestamp: new Date().toISOString(),
      user_id: userId,
    };
    logs.unshift(newLog);

    res.json({
      success: true,
      log_id: newLog.id,
      filename: sanitizedName,
      label,
      confidence,
      confidence_label: `${(confidence * 100).toFixed(1)}%`,
      tip: RECYCLING_TIPS[label] || 'Dispose of this item responsibly.',
      all_scores: allScores,
      timestamp: newLog.timestamp,
    });
  });

  app.delete('/api/logs/:id', (req, res) => {
    const logId = Number(req.params.id);
    const before = logs.length;
    logs = logs.filter((l) => l.id !== logId);
    if (logs.length === before) {
      return res.status(404).json({ error: 'Log not found.' });
    }
    res.json({ success: true });
  });

  // Admin endpoints
  app.post('/api/admin/feedback/:id/:value', (req, res) => {
    const logId = Number(req.params.id);
    const value = req.params.value;
    const log = logs.find((l) => l.id === logId);
    if (!log) {
      return res.status(404).json({ error: 'Log not found.' });
    }
    if (value !== 'Correct' && value !== 'Incorrect') {
      return res.status(400).json({ error: 'Feedback must be Correct or Incorrect.' });
    }
    log.feedback = value;
    res.json({ success: true, log });
  });

  app.get('/api/admin/stats', (_req, res) => {
    const categoryCounts: Record<string, number> = {};
    CLASS_LABELS.forEach((cls) => {
      categoryCounts[cls] = 0;
    });
    logs.forEach((l) => {
      categoryCounts[l.prediction] = (categoryCounts[l.prediction] || 0) + 1;
    });

    const verifiedCount = logs.filter((l) => l.feedback === 'Correct').length;
    const reviewedCount = logs.filter((l) => l.feedback !== null).length;

    res.json({
      total_logs: logs.length,
      total_users: users.length,
      verified_count: verifiedCount,
      reviewed_count: reviewedCount,
      category_counts: categoryCounts,
      classes: CLASS_LABELS,
      recent_logs: logs,
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        email: u.email,
        role: u.role,
        created_at: u.created_at,
      })),
    });
  });

  app.get('/api/admin/export', (_req, res) => {
    const header = ['ID', 'Timestamp', 'Filename', 'Prediction', 'Confidence', 'Feedback', 'User ID'];
    const rows = logs.map((l) =>
      [l.id, l.timestamp, l.filename, l.prediction, l.confidence.toFixed(4), l.feedback ?? '', l.user_id ?? '']
        .map(escapeCsvCell)
        .join(',')
    );
    const csv = [header.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="classification_logs.csv"');
    res.send(csv);
  });

  app.post('/api/admin/users', (req, res) => {
    const username = String(req.body?.username ?? '').trim();
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const role: 'admin' | 'user' = req.body?.role === 'admin' ? 'admin' : 'user';

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'All fields are required.' });
    }
    if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      return res.status(400).json({ error: 'Username already exists.' });
    }
    if (users.some((u) => u.email.toLowerCase() === email)) {
      return res.status(400).json({ error: 'Email already exists.' });
    }

    const newUser: UserRecord = {
      id: nextUserId++,
      username,
      email,
      password,
      role,
      created_at: new Date().toISOString(),
    };
    users.push(newUser);
    res.status(201).json({
      success: true,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        created_at: newUser.created_at,
      },
    });
  });

  app.delete('/api/admin/users/:id', (req, res) => {
    const userId = Number(req.params.id);
    const target = users.find((u) => u.id === userId);
    if (!target) {
      return res.status(404).json({ error: 'User not found.' });
    }
    users = users.filter((u) => u.id !== userId);
    res.json({ success: true });
  });

  // Vite middleware for development; static bundle for production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
