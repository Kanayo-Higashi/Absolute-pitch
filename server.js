require('dotenv').config();
const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({
    connectionString,
    // Render's managed Postgres requires SSL; local Postgres usually does not.
    ssl: connectionString && !connectionString.includes('localhost')
      ? { rejectUnauthorized: false }
          : undefined
});

async function ensureTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS responses (
              id SERIAL PRIMARY KEY,
                    created_at TIMESTAMPTZ DEFAULT now(),
                          music JSONB,
                                single JSONB,
                                      chord JSONB
                                          )
                                            `);
}
ensureTable().catch(err => console.error('table init failed', err));

// Participants submit their completed test here. No login required.
app.post('/api/responses', async (req, res) => {
    try {
          const { music, single, chord } = req.body || {};
          if (!single || !Array.isArray(single.trials) || single.trials.length < 1) {
                  return res.status(400).json({ ok: false, error: 'invalid payload' });
          }
          await pool.query(
                  'INSERT INTO responses (music, single, chord) VALUES ($1, $2, $3)',
                  [JSON.stringify(music || {}), JSON.stringify(single), JSON.stringify(chord || { attempted: false })]
                );
          res.json({ ok: true });
    } catch (err) {
          console.error(err);
          res.status(500).json({ ok: false, error: 'server error' });
    }
});

// Researcher-only export. Requires ?key=ADMIN_KEY (set as an env var on Render).
app.get('/api/export', async (req, res) => {
    if (!process.env.ADMIN_KEY || req.query.key !== process.env.ADMIN_KEY) {
          return res.status(403).json({ ok: false, error: 'forbidden' });
    }
    const { rows } = await pool.query(
          'SELECT id, created_at, music, single, chord FROM responses ORDER BY created_at'
        );

          if (req.query.format === 'csv') {
                const header = [
                        'id', 'created_at',
                        'hasTraining', 'startAge', 'years', 'lessonType', 'instrument', 'stillActive',
                        'single_n', 'single_accuracy', 'single_chromaAccuracy', 'single_meanAbsError',
                        'chord_attempted', 'chord_bothAccuracy', 'chord_rootAccuracy', 'chord_qualityAccuracy'
                      ];
                const esc = v => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"';
                const lines = [header.join(',')];
                rows.forEach(r => {
                        const m = r.music || {};
                        const s = r.single || {};
                        const c = r.chord || {};
                        lines.push([
                                  r.id, r.created_at.toISOString(),
                                  m.hasTraining, m.startAge, m.years, m.lessonType, m.instrument, m.stillActive,
                                  s.n, s.accuracy, s.chromaAccuracy, s.meanAbsError,
                                  c.attempted ? 1 : 0, c.bothAccuracy, c.rootAccuracy, c.qualityAccuracy
                                ].map(esc).join(','));
                });
                res.setHeader('Content-Type', 'text/csv; charset=utf-8');
                res.setHeader('Content-Disposition', 'attachment; filename="responses.csv"');
                return res.send(lines.join('\n'));
          }

          res.json({ ok: true, count: rows.length, rows });
});

app.get('/healthz', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('listening on port ' + PORT));
