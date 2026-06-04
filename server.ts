import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface VoteItem {
  id: string;
  title: string;
  description: string;
  category: string; // e.g., 'Core Platform', 'AI Initiatives', 'UX & Design', 'Integrations'
  votes: number;
  color: string; // 'slate', 'indigo', 'emerald', 'rose', 'amber', 'cyberpunk'
  creator: string;
  createdAt: string;
}

const DB_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DB_DIR, "votes-db.json");

// Helper to load voting items with seed fallback
function loadVoteItems(): VoteItem[] {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seedItems: VoteItem[] = [
        {
          id: "vote_gemini_voice",
          title: "🎙️ Gemini Live Speech-to-Speech",
          description: "Add full real-time voice interaction support inside the client preview canvas utilizing low-latency audio packet loops.",
          category: "AI Initiatives",
          votes: 42,
          color: "indigo",
          creator: "Evelyn Vance",
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
        },
        {
          id: "vote_platform_neon",
          title: "🐘 Native PostgreSQL Pool (Neon.tech)",
          description: "Enable zero-config serverless PostgreSQL database pools directly configurable via the AI Studio variables environment.",
          category: "Core Platform",
          votes: 27,
          color: "emerald",
          creator: "Marcus Chen",
          createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
        },
        {
          id: "vote_ux_cinematic",
          title: "✨ Cinematic Canvas Transitions",
          description: "Publish gorgeous GPU-accelerated backdrop blur layout animations and smooth card expansions for creative portfolio layouts.",
          category: "UX & Design",
          votes: 19,
          color: "rose",
          creator: "Sarah Jenkins",
          createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
        },
        {
          id: "vote_integration_github",
          title: "⚡ Seamless GitHub Actions Syncing",
          description: "Automatically trigger production deployments to Cloud Run with customized testing triggers on every commit pull request.",
          category: "Integrations",
          votes: 11,
          color: "amber",
          creator: "Devon Carter",
          createdAt: new Date().toISOString(),
        }
      ];
      fs.writeFileSync(DB_FILE, JSON.stringify(seedItems, null, 2), "utf-8");
      return seedItems;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error loading voting database:", err);
    return [];
  }
}

// Helper to save voting items
function saveVoteItems(items: VoteItem[]): boolean {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(items, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Error saving voting database:", err);
    return false;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // 1. GET ALL VOTING ITEMS
  app.get("/api/proposals", (req, res) => {
    const items = loadVoteItems();
    res.json({ proposals: items });
  });

  // 2. POST (CREATE) A NEW VOTING PROPOSAL
  app.post("/api/proposals", (req, res) => {
    const { title, description, category, color, creator } = req.body;

    if (!title || typeof title !== "string" || title.trim().length === 0) {
      return res.status(400).json({ error: "Title is required and must be a string." });
    }
    if (!description || typeof description !== "string") {
      return res.status(400).json({ error: "Description must be a string." });
    }

    const items = loadVoteItems();
    const newProposal: VoteItem = {
      id: "proposal_" + Math.random().toString(36).substring(2, 11),
      title: title.trim(),
      description: description.trim(),
      category: typeof category === "string" ? category.trim() : "Core Platform",
      votes: 0, // Starts at zero
      color: typeof color === "string" ? color.trim() : "indigo",
      creator: typeof creator === "string" && creator.trim() ? creator.trim() : "Anonymous Contributor",
      createdAt: new Date().toISOString(),
    };

    items.push(newProposal);
    if (saveVoteItems(items)) {
      res.status(201).json({
        success: true,
        proposal: newProposal,
        message: "New proposal submitted to database state successfully."
      });
    } else {
      res.status(500).json({ error: "Could not persist transaction record." });
    }
  });

  // 3. POST (VOTE) INCREMENT VOTE COUNT FOR FIELD ID
  app.post("/api/proposals/:id/vote", (req, res) => {
    const id = req.params.id;
    const items = loadVoteItems();
    const index = items.findIndex((item) => item.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Proposal item not found in voting records." });
    }

    // Increment votes by precisely 1
    items[index].votes += 1;

    if (saveVoteItems(items)) {
      res.json({
        success: true,
        proposal: items[index],
        message: `Registered vote tally successfully. Current count: ${items[index].votes}`
      });
    } else {
      res.status(500).json({ error: "Could not write voting index update to database." });
    }
  });

  // 4. DELETE A PROPOSAL
  app.delete("/api/proposals/:id", (req, res) => {
    const id = req.params.id;
    const items = loadVoteItems();
    const exists = items.some((item) => item.id === id);

    if (!exists) {
      return res.status(404).json({ error: "Proposal target not found." });
    }

    const filtered = items.filter((item) => item.id !== id);
    if (saveVoteItems(filtered)) {
      res.json({
        success: true,
        message: "Proposal removed successfully.",
        id
      });
    } else {
      res.status(500).json({ error: "Could not delete transaction item." });
    }
  });

  // Vite integration and express route fallback
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Express full-stack running on port ${PORT}`);
  });
}

startServer();
