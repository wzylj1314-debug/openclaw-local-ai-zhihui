const state = {
  rows: [],
  allowedFiles: [],
};

const boardRows = document.querySelector("#boardRows");
const boardMessage = document.querySelector("#boardMessage");
const statsGrid = document.querySelector("#statsGrid");
const fileFilter = document.querySelector("#fileFilter");
const selectAllRows = document.querySelector("#selectAllRows");

init();

function init() {
  bindEvents();
  loadBoard();
}

function bindEvents() {
  document.querySelector("#refreshBoardBtn").addEventListener("click", loadBoard);
  document.querySelector("#batchCommitBtn").addEventListener("click", batchCommit);
  selectAllRows.addEventListener("change", () => {
    document.querySelectorAll("[data-row-check]").forEach((item) => {
      item.checked = selectAllRows.checked && !item.disabled;
    });
  });
}

async function loadBoard() {
  try {
    const params = new URLSearchParams();
    const from = document.querySelector("#fromDate").value;
    const to = document.querySelector("#toDate").value;
    const feature = document.querySelector("#featureFilter").value.trim();
    const file = fileFilter.value;
    const commitState = document.querySelector("#commitStateFilter").value;
    const keyword = document.querySelector("#keywordFilter").value.trim();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (feature) params.set("function", feature);
    if (file) params.set("file", file);
    if (commitState) params.set("commit_state", commitState);
    if (keyword) params.set("q", keyword);
    const data = await api(`/api/board?${params.toString()}`);
    state.rows = data.rows || [];
    state.allowedFiles = data.allowed_files || [];
    renderFileFilter();
    renderStats(data.stats || {});
    renderRows();
    boardMessage.textContent = `共 ${state.rows.length} 条。`;
  } catch (error) {
    boardMessage.textContent = error.message;
  }
}

function renderFileFilter() {
  const current = fileFilter.value;
  const options = ['<option value="">全部</option>'];
  state.allowedFiles.forEach((file) => {
    options.push(`<option value="${escapeAttr(file)}">${escapeHtml(file)}</option>`);
  });
  fileFilter.innerHTML = options.join("");
  fileFilter.value = state.allowedFiles.includes(current) ? current : "";
}

function renderStats(stats) {
  const distribution = (stats["按功能分布"] || []).slice(0, 5).map(([name, count]) => `${name} ${count}`).join(" / ") || "暂无";
  const duplicates = (stats["疑似重复top"] || []).slice(0, 3).map(([name, count]) => `${name} ${count}`).join(" / ") || "暂无";
  statsGrid.innerHTML = `
    ${statCard("近7天通过", stats["近7天通过数"] || 0)}
    ${statCard("待入库", stats["待入库数"] || 0)}
    ${statCard("转人工占比", `${Math.round((stats["转人工占比"] || 0) * 100)}%`)}
    ${statCard("功能分布", distribution)}
    ${statCard("疑似重复", duplicates)}
  `;
}

function statCard(label, value) {
  return `<article class="stat-card"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`;
}

function renderRows() {
  if (!state.rows.length) {
    boardRows.innerHTML = '<tr><td colspan="8" class="empty">没有符合条件的台账记录。</td></tr>';
    return;
  }
  boardRows.innerHTML = state.rows.map((row) => {
    const canCommit = commitAllowed(row);
    const disabledReason = commitReason(row);
    return `
      <tr>
        <td><input type="checkbox" data-row-check="${escapeAttr(row["台账ID"])}" ${canCommit ? "" : "disabled"} /></td>
        <td>${escapeHtml(row["草稿日期"])}</td>
        <td>
          <details>
            <summary>${escapeHtml(row["问题"])}</summary>
            <div class="answer-preview">${escapeHtml(row["回答"])}</div>
          </details>
        </td>
        <td>${escapeHtml(row["适用功能"])}</td>
        <td>${escapeHtml(row["归属文件"])}</td>
        <td>${escapeHtml(row["建议ID"])}</td>
        <td>${escapeHtml(displayCommitState(row))}</td>
        <td>
          <button type="button" data-commit-one="${escapeAttr(row["台账ID"])}" ${canCommit ? "" : "disabled title=\"" + escapeAttr(disabledReason) + "\""}>入库</button>
          ${canCommit ? "" : `<div class="muted small-note">${escapeHtml(disabledReason)}</div>`}
        </td>
      </tr>
    `;
  }).join("");
  document.querySelectorAll("[data-commit-one]").forEach((button) => {
    button.addEventListener("click", () => commitIds([button.dataset.commitOne]));
  });
}

function commitAllowed(row) {
  return !commitReason(row);
}

function commitReason(row) {
  if (row["状态"] !== "通过") return "状态不是通过";
  if (!state.allowedFiles.includes(row["归属文件"])) {
    return "不可一键入库：归属文件不在 FAQ 入库白名单，请先改为 09 或 10，或人工整理到专题文档。";
  }
  if (row["入库状态"] === "已入库") return "已入库";
  if (!/^(FAQ|UQ)-F\d{2}-\d{3}$/.test(row["建议ID"] || "")) return "正式ID格式不正确";
  if (row["归属文件"].startsWith("09_") && !row["建议ID"].startsWith("FAQ-")) return "09 文件需要 FAQ- ID";
  if (row["归属文件"].startsWith("10_") && !row["建议ID"].startsWith("UQ-")) return "10 文件需要 UQ- ID";
  if (row["是否需要转人工"] === "是") return "需要转人工";
  return "";
}

function displayCommitState(row) {
  if (row["入库状态"] === "已入库" && row["入库时间"]) return `已入库 (${row["入库时间"]})`;
  return row["入库状态"] || "待入库";
}

async function batchCommit() {
  const ids = [...document.querySelectorAll("[data-row-check]:checked")].map((item) => item.dataset.rowCheck);
  if (!ids.length) {
    boardMessage.textContent = "请选择可入库的记录。";
    return;
  }
  await commitIds(ids);
}

async function commitIds(ids) {
  if (!confirm(`确定入库 ${ids.length} 条吗？会写入 09/10 知识库文件。`)) return;
  try {
    const result = await api("/api/board/commit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    const summary = result.results.map((item) => `${item.id}: ${item.ok ? "成功" : item.reason}`).join("；");
    boardMessage.textContent = summary;
    await loadBoard();
  } catch (error) {
    boardMessage.textContent = error.message;
  }
}

async function api(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let detail = await response.text();
    try {
      detail = JSON.parse(detail).detail || detail;
    } catch (_error) {
      // Keep raw response.
    }
    throw new Error(detail);
  }
  return response.json();
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/\n/g, " ");
}
