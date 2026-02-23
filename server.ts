import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import multer from "multer";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

const db = new Database("database.sqlite");

const upload = multer({ dest: "uploads/" });

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    role TEXT DEFAULT 'user',
    photo TEXT
  );

  CREATE TABLE IF NOT EXISTS pdfs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT,
    filename TEXT,
    upload_date DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS permissions (
    user_id INTEGER,
    pdf_id INTEGER,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(pdf_id) REFERENCES pdfs(id),
    PRIMARY KEY(user_id, pdf_id)
  );
`);

// Seed Initial Data
const adminExists = db.prepare("SELECT * FROM users WHERE role = 'admin'").get();
if (!adminExists) {
  db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)").run("admin", "admin123", "admin");
  db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)").run("user", "user123", "user");
  
  // Add some mock PDFs
  db.prepare("INSERT INTO pdfs (title, filename) VALUES (?, ?)").run("Introduction to AI", "ai_intro.pdf");
  db.prepare("INSERT INTO pdfs (title, filename) VALUES (?, ?)").run("React Best Practices", "react_tips.pdf");
  db.prepare("INSERT INTO pdfs (title, filename) VALUES (?, ?)").run("Gemini API Guide", "gemini_guide.pdf");

  // Grant permissions to 'user'
  const userId = db.prepare("SELECT id FROM users WHERE username = 'user'").get().id;
  const pdfIds = db.prepare("SELECT id FROM pdfs").all();
  pdfIds.forEach(p => {
    db.prepare("INSERT INTO permissions (user_id, pdf_id) VALUES (?, ?)").run(userId, p.id);
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, password);
    if (user) {
      res.json({ success: true, user: { id: user.id, username: user.username, role: user.role, photo: user.photo } });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  app.get("/api/users", (req, res) => {
    const users = db.prepare("SELECT id, username, role, photo FROM users").all();
    res.json(users);
  });

  app.post("/api/users", (req, res) => {
    const { username, password, role } = req.body;
    try {
      db.prepare("INSERT INTO users (username, password, role) VALUES (?, ?, ?)").run(username, password, role || 'user');
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ success: false, message: "Username already exists" });
    }
  });

  app.delete("/api/users/:id", (req, res) => {
    db.prepare("DELETE FROM users WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/pdfs", (req, res) => {
    const pdfs = db.prepare("SELECT * FROM pdfs").all();
    res.json(pdfs);
  });

  app.get("/api/user-pdfs/:userId", (req, res) => {
    const pdfs = db.prepare(`
      SELECT p.* FROM pdfs p
      JOIN permissions perm ON p.id = perm.pdf_id
      WHERE perm.user_id = ?
    `).all(req.params.userId);
    res.json(pdfs);
  });

  app.post("/api/upload", upload.single("pdf"), (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });
    const { title } = req.body;
    const filename = req.file.filename;
    const result = db.prepare("INSERT INTO pdfs (title, filename) VALUES (?, ?)").run(title || req.file.originalname, filename);
    
    // Auto-grant permission to admin for new uploads
    const admin = db.prepare("SELECT id FROM users WHERE role = 'admin'").get();
    if (admin) {
      db.prepare("INSERT OR IGNORE INTO permissions (user_id, pdf_id) VALUES (?, ?)").run(admin.id, result.lastInsertRowid);
    }

    res.json({ success: true, id: result.lastInsertRowid });
  });

  app.delete("/api/pdfs/:id", (req, res) => {
    const pdf = db.prepare("SELECT * FROM pdfs WHERE id = ?").get(req.params.id);
    if (pdf) {
      const filePath = path.join(__dirname, "uploads", pdf.filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      db.prepare("DELETE FROM pdfs WHERE id = ?").run(req.params.id);
      db.prepare("DELETE FROM permissions WHERE pdf_id = ?").run(req.params.id);
    }
    res.json({ success: true });
  });

  app.get("/api/pdf-file/:filename", (req, res) => {
    const filePath = path.join(__dirname, "uploads", req.params.filename);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).send("File not found");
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
