import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";


export function computeInsights(items) {
  const avg = items.length ? items.reduce((s, x) => s + Number(x.metric || 0), 0) / items.length : 0;
  const due = items.filter((x) => Number(x.metric || 0) < 75 || x.status === "Review");
  const byCategory = {};
  for (const item of items) byCategory[item.category || "Systems"] = (byCategory[item.category || "Systems"] || 0) + 1;
  return {
    totalCount: items.length,
    dueForReview: due.length,
    averageMetric: Number(avg.toFixed(1)),
    byCategory,
    recommendation: due.length
      ? `Schedule spaced-repetition session for ${due.length} module(s) below 75% mastery.`
      : "Retention scores are strong across all enrolled subjects.",
  };
}

const SEED_ITEMS = [
  {
    "title": "CAP Theorem & Eventual Consistency",
    "metric": 90,
    "category": "Systems",
    "status": "Mastered",
    "tags": "distributed"
  },
  {
    "title": "Transformer Self-Attention Math",
    "metric": 65,
    "category": "AI/ML",
    "status": "Learning",
    "tags": "qkv, softmax"
  }
];

export class AppDatabase {
  constructor(dataFile) {
    this.dataFile = dataFile;
    fs.mkdirSync(path.dirname(dataFile), { recursive: true });
    if (!fs.existsSync(dataFile)) {
      const now = new Date().toISOString();
      const seeded = SEED_ITEMS.map((item) => ({
        id: crypto.randomUUID(),
        title: item.title,
        metric: Number(item.metric || 0),
        category: item.category || "Systems",
        status: item.status || "New",
        tags: item.tags || "",
        notes: "",
        createdAt: now,
        updatedAt: now,
      }));
      this.#write({ items: seeded });
    }
  }

  #read() {
    return JSON.parse(fs.readFileSync(this.dataFile, "utf8"));
  }

  #write(data) {
    const tmp = `${this.dataFile}.${crypto.randomBytes(4).toString("hex")}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, this.dataFile);
  }

  list({ q = "", category = "", status = "" } = {}) {
    let items = this.#read().items || [];
    if (q) {
      const needle = String(q).toLowerCase();
      items = items.filter(
        (x) =>
          String(x.title || "").toLowerCase().includes(needle) ||
          String(x.tags || "").toLowerCase().includes(needle) ||
          String(x.category || "").toLowerCase().includes(needle)
      );
    }
    if (category) items = items.filter((x) => x.category === category);
    if (status) items = items.filter((x) => x.status === status);
    return items;
  }

  create(input) {
    if (!input || !String(input.title || "").trim()) {
      throw new Error("title is required");
    }
    const num = Number(input.metric ?? input.amount ?? 0);
    if (!Number.isFinite(num) || num < 0) {
      throw new Error("metric must be a non-negative number");
    }
    const db = this.#read();
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      title: String(input.title).trim().slice(0, 140),
      metric: num,
      category: String(input.category || "Systems"),
      status: String(input.status || "New"),
      tags: String(input.tags || "").trim().slice(0, 140),
      notes: String(input.notes || "").trim().slice(0, 500),
      createdAt: now,
      updatedAt: now,
    };
    db.items.unshift(record);
    this.#write(db);
    return record;
  }

  update(id, patch) {
    const db = this.#read();
    const idx = db.items.findIndex((x) => x.id === id);
    if (idx < 0) return null;
    const current = db.items[idx];
    const next = {
      ...current,
      ...(patch.title !== undefined ? { title: String(patch.title).trim().slice(0, 140) } : {}),
      ...(patch.metric !== undefined ? { metric: Number(patch.metric) } : {}),
      ...(patch.category !== undefined ? { category: String(patch.category) } : {}),
      ...(patch.status !== undefined ? { status: String(patch.status) } : {}),
      ...(patch.tags !== undefined ? { tags: String(patch.tags).trim().slice(0, 140) } : {}),
      ...(patch.notes !== undefined ? { notes: String(patch.notes).trim().slice(0, 500) } : {}),
      updatedAt: new Date().toISOString(),
    };
    db.items[idx] = next;
    this.#write(db);
    return next;
  }

  remove(id) {
    const db = this.#read();
    const before = db.items.length;
    db.items = db.items.filter((x) => x.id !== id);
    this.#write(db);
    return db.items.length < before;
  }

  insights() {
    return computeInsights(this.list());
  }
}
