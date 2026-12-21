const STATUSES = ["New","Learning","Review","Mastered"];
const $ = (s) => document.querySelector(s);
function esc(v){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}

async function refresh() {
  const q = $("#search-input").value.trim();
  const cat = $("#filter-category").value;
  const st = $("#filter-status").value;
  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  if (cat) qs.set("category", cat);
  if (st) qs.set("status", st);

  const [health, listRes, ins] = await Promise.all([
    fetch("/api/health").then((r) => r.json()),
    fetch("/api/modules?" + qs.toString()).then((r) => r.json()),
    fetch("/api/insights").then((r) => r.json()),
  ]);

  $("#health-chip").textContent = health.ok ? "API Healthy" : "Degraded";
  $("#insight-rec").textContent = ins.recommendation || "Ready";

  $("#kpi-strip").innerHTML = [
    ["Total Records", ins.totalCount ?? 0],
    ["Filtered View", listRes.total ?? 0],
    ["Avg Mastery (%)", ins.averageMetric ?? 0],
    ["Categories", Object.keys(ins.byCategory || {}).length],
  ].map(([k, v]) => `<div class="kpi"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join("");

  const cats = Object.entries(ins.byCategory || {});
  const maxVal = Math.max(1, ...cats.map(([, v]) => Number(v || 0)));
  $("#category-bars").innerHTML = cats.map(([k, v]) => `
    <div class="bar-row">
      <span style="min-width:105px">${esc(k)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((Number(v)/maxVal)*100)}%"></div></div>
      <strong>${esc(v)}</strong>
    </div>`).join("");

  const wrap = $("#items-list");
  const items = listRes.items || [];
  if (!items.length) {
    wrap.innerHTML = '<div class="meta">No matching records found. Add one above.</div>';
    return;
  }
  wrap.innerHTML = "";
  for (const item of items) {
    const row = document.createElement("div");
    row.className = "item";
    row.innerHTML = `
      <div>
        <div><strong>${esc(item.title)}</strong></div>
        <div class="meta">
          <span class="pill">${esc(item.category)}</span>
          <span class="pill">${esc(item.status)}</span>
          Metric: <strong>${esc(item.metric)}</strong> ${item.tags ? "· " + esc(item.tags) : ""}
        </div>
      </div>
      <div class="actions">
        <select class="btn-sm" data-status="${esc(item.id)}">
          ${STATUSES.map((s) => `<option value="${esc(s)}" ${s === item.status ? "selected" : ""}>${esc(s)}</option>`).join("")}
        </select>
        <button class="btn-sm btn-del" data-del="${esc(item.id)}" type="button">Delete</button>
      </div>`;
    row.querySelector("[data-status]").addEventListener("change", async (e) => {
      await fetch("/api/modules/" + item.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: e.target.value }),
      });
      refresh();
    });
    row.querySelector("[data-del]").addEventListener("click", async () => {
      await fetch("/api/modules/" + item.id, { method: "DELETE" });
      refresh();
    });
    wrap.appendChild(row);
  }
}

$("#create-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errEl = $("#form-error");
  errEl.classList.add("hidden");
  const res = await fetch("/api/modules", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: $("#f-title").value,
      metric: Number($("#f-metric").value),
      category: $("#f-category").value,
      tags: $("#f-tags").value,
    }),
  });
  if (!res.ok) {
    const data = await res.json();
    errEl.textContent = data.error || "Failed to save";
    errEl.classList.remove("hidden");
    return;
  }
  e.target.reset();
  refresh();
});

["#search-input", "#filter-category", "#filter-status"].forEach((s) => {
  $(s).addEventListener("input", refresh);
  $(s).addEventListener("change", refresh);
});

refresh();
