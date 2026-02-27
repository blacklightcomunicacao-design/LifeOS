import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";

const db = new Database("lifeos.db");

// Initialize Database
try {
  const tableInfo = db.prepare("PRAGMA table_info(habit_tasks)").all() as any[];
  const hasMetrics = tableInfo.some(col => col.name === 'metrics');
  if (tableInfo.length > 0 && !hasMetrics) {
    db.exec("DROP TABLE habit_tasks");
  }
} catch (e) {
  console.log("Table check failed, likely doesn't exist yet.");
}

db.exec(`
  CREATE TABLE IF NOT EXISTS habit_tasks (
    id TEXT PRIMARY KEY,
    category TEXT,
    subarea TEXT,
    name TEXT,
    frequency TEXT,
    status INTEGER DEFAULT 0,
    score_quality INTEGER DEFAULT 3,
    evidence_url TEXT,
    date TEXT DEFAULT (date('now')),
    context TEXT,
    smart_meta TEXT,
    tactical_plan TEXT,
    checklist TEXT,
    metrics TEXT
  );

  CREATE TABLE IF NOT EXISTS finance_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT DEFAULT (date('now')),
    amount REAL,
    category TEXT,
    subcategory TEXT,
    type TEXT, -- 'income', 'expense'
    status_auditoria TEXT DEFAULT 'pending'
  );

  CREATE TABLE IF NOT EXISTS crm_leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    company TEXT,
    funnel_status TEXT,
    expected_value REAL,
    last_contact TEXT,
    next_step TEXT
  );

  CREATE TABLE IF NOT EXISTS global_stats (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    year INTEGER,
    month TEXT,
    protocol TEXT,
    streak TEXT,
    overall_ritmo REAL
  );

  INSERT OR IGNORE INTO global_stats (id, year, month, protocol, streak, overall_ritmo)
  VALUES (1, 2026, 'FEVEREIRO', 'Construção de Base', '0 Meses', 61.0);
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Routes
  
  app.get("/api/global-stats", (req, res) => {
    const row = db.prepare("SELECT * FROM global_stats WHERE id = 1").get();
    res.json(row);
  });

  // Habit Tasks
  app.get("/api/habits", (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const rows = db.prepare("SELECT * FROM habit_tasks WHERE date = ?").all(date);
    res.json(rows);
  });

  app.post("/api/habits", (req, res) => {
    const { id, category, subarea, name, frequency, status, score_quality, evidence_url, date, context, smart_meta, tactical_plan, checklist, metrics } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];
    db.prepare(
      "INSERT OR REPLACE INTO habit_tasks (id, category, subarea, name, frequency, status, score_quality, evidence_url, date, context, smart_meta, tactical_plan, checklist, metrics) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(id, category, subarea, name, frequency, status || 0, score_quality || 3, evidence_url || null, targetDate, context || null, smart_meta || null, tactical_plan || null, checklist || null, metrics || null);
    res.json({ id: id });
  });

  app.patch("/api/habits/:id", (req, res) => {
    const { status, score_quality, evidence_url } = req.body;
    db.prepare("UPDATE habit_tasks SET status = ?, score_quality = ?, evidence_url = ? WHERE id = ?")
      .run(status, score_quality, evidence_url, req.params.id);
    res.json({ success: true });
  });

  // Finance
  app.get("/api/finances", (req, res) => {
    const rows = db.prepare("SELECT * FROM finance_entries ORDER BY date DESC").all();
    res.json(rows);
  });

  app.post("/api/finances", (req, res) => {
    const { amount, category, subcategory, type } = req.body;
    const info = db.prepare(
      "INSERT INTO finance_entries (amount, category, subcategory, type) VALUES (?, ?, ?, ?)"
    ).run(amount, category, subcategory, type);
    res.json({ id: info.lastInsertRowid });
  });

  // CRM
  app.get("/api/crm", (req, res) => {
    const rows = db.prepare("SELECT * FROM crm_leads").all();
    res.json(rows);
  });

  app.post("/api/crm", (req, res) => {
    const { name, company, funnel_status, expected_value, next_step } = req.body;
    const info = db.prepare(
      "INSERT INTO crm_leads (name, company, funnel_status, expected_value, last_contact, next_step) VALUES (?, ?, ?, ?, date('now'), ?)"
    ).run(name, company, funnel_status, expected_value, next_step);
    res.json({ id: info.lastInsertRowid });
  });

  // Daily Metrics
  app.get("/api/metrics", (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const row = db.prepare("SELECT * FROM daily_metrics WHERE date = ?").get(date);
    res.json(row || null);
  });

  app.post("/api/metrics", (req, res) => {
    const { mood, total_score, ia_insights, sleep_hours, date } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];
    const existing = db.prepare("SELECT id FROM daily_metrics WHERE date = ?").get(targetDate);
    
    if (existing) {
      db.prepare("UPDATE daily_metrics SET mood = ?, total_score = ?, ia_insights = ?, sleep_hours = ? WHERE id = ?")
        .run(mood, total_score, ia_insights, sleep_hours, (existing as any).id);
      res.json({ id: (existing as any).id });
    } else {
      const info = db.prepare(
        "INSERT INTO daily_metrics (mood, total_score, ia_insights, sleep_hours, date) VALUES (?, ?, ?, ?, ?)"
      ).run(mood, total_score, ia_insights, sleep_hours, targetDate);
      res.json({ id: info.lastInsertRowid });
    }
  });

  // Sync Spreadsheet
  app.post("/api/sync", async (req, res) => {
    try {
      const SPREADSHEET_ID = "1i9yI4HBAYm44K_kUnNhLFOOCbz9cV_-4-I98tpsinUU";
      // Fetch Habits (assuming a sheet named 'Habitos' or similar, or just the first one)
      // For now, let's assume the user wants to sync the main data.
      // We'll fetch the CSV and update the DB.
      
      // This is a placeholder for the actual sync logic which would involve parsing CSV
      // and mapping columns to our DB schema.
      
      res.json({ success: true, message: "Sincronização iniciada (Simulada)" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Falha na sincronização" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
