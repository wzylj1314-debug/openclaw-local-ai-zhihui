const state = {
  current: null,
  currentSummary: null,
  currentTranscription: null,
  transcriptions: [],
  importedTranscription: null,
  activeTab: "business",
  historyViewMode: "card",
  historyBatchMode: false,
  historyReturnId: "",
  dateRange: {
    visibleMonth: null,
    draftStart: "",
    draftEnd: "",
  },
  historyDateRange: {
    visibleMonth: null,
    draftStart: "",
    draftEnd: "",
  },
};

const fieldLabels = {
  business_opportunity: "业务机会",
  customer_core_scene: "客户核心场景",
  customer_real_need: "客户真实需求",
  current_workflow: "客户当前工作方式",
  customer_role: "客户角色",
  personal_intent: "客户个人意向",
  product_fit: "产品适配",
  clear_commitment: "客户明确承诺",
  sales_stage: "当前销售阶段",
  lead_level: "线索等级",
  next_action: "下一步动作",
  confidence: "分析可信度",
  effectiveness: "销售是否有效推动",
  biggest_loss: "最关键失分点",
  stage_changed: "本通电话是否发生阶段跃迁",
  stage_change_evidence: "跃迁证据",
  industry: "客户所属行业/品类",
  business_task: "客户需要完成的业务任务",
  operator: "当前由谁完成",
  current_tools: "当前使用的工具或方式",
  current_time_cost: "当前耗时",
  current_money_cost: "当前成本",
  current_problem: "当前结果存在的问题",
  ai_entry_point: "AI智绘可能进入的环节",
  function_fit: "功能适配",
  function_fit_basis: "功能适配依据",
  effect_fit: "效果适配",
  effect_fit_basis: "效果适配依据",
  workflow_fit: "流程适配",
  workflow_fit_basis: "流程适配依据",
  commercial_fit: "商业适配",
  commercial_fit_basis: "商业适配依据",
  overall_fit: "综合适配",
  verification_method: "建议验证方式",
  category: "反馈分类",
  customer_quote: "客户原话",
  affects_purchase_or_usage: "是否影响购买或使用",
  common_need: "是否可能为共性需求",
  evidence_level: "当前证据充分度",
  suggested_handling: "建议处理方式",
  reason: "判断理由",
  needed: "是否需要测试",
  test_goal: "测试目标",
  required_materials: "客户需提供的素材",
  test_features: "测试功能",
  impact_on_next_judgement: "测试结果如何影响后续判断",
};

const schemas = {
  business: [
    {
      title: "1. 项目结论",
      path: "project_conclusion",
      fields: [
        "business_opportunity",
        "customer_core_scene",
        "customer_real_need",
        "current_workflow",
        "customer_role",
        "personal_intent",
        "product_fit",
        "clear_commitment",
        { key: "key_blockers", type: "array", label: "当前关键阻断", max: 3 },
        "sales_stage",
        "lead_level",
        "next_action",
        "confidence",
      ],
    },
    { title: "2. 关键证据", path: "key_evidence", type: "evidence" },
    {
      title: "3. 销售推进判断",
      path: "sales_judgement",
      fields: [
        "effectiveness",
        { key: "right_actions", type: "array", label: "做对的关键动作", max: 5 },
        "biggest_loss",
        "stage_changed",
        "stage_change_evidence",
        { key: "risk_responses", type: "risk", label: "功能错配/错误表达/过度承诺", max: 3 },
      ],
    },
    { title: "4. 下一步必须验证", path: "must_verify_next", type: "verify" },
  ],
  product: [
    {
      title: "1. 用户场景与当前工作流",
      path: "user_scene_workflow",
      fields: [
        "industry",
        "business_task",
        "operator",
        "current_tools",
        "current_time_cost",
        "current_money_cost",
        "current_problem",
        "ai_entry_point",
      ],
    },
    {
      title: "2. 产品适配判断",
      path: "fit_judgement",
      fields: [
        "function_fit",
        "function_fit_basis",
        "effect_fit",
        "effect_fit_basis",
        "workflow_fit",
        "workflow_fit_basis",
        "commercial_fit",
        "commercial_fit_basis",
        "overall_fit",
        { key: "main_risks", type: "array", label: "主要风险", max: 5 },
        "verification_method",
      ],
    },
    {
      title: "3. 产品反馈判断",
      path: "feedback_judgement",
      fields: [
        "category",
        "customer_quote",
        "affects_purchase_or_usage",
        "common_need",
        "evidence_level",
        "suggested_handling",
        "reason",
      ],
    },
    {
      title: "4. 产品测试建议",
      path: "test_suggestion",
      fields: [
        { key: "needed", type: "boolean", label: "是否需要测试" },
        "test_goal",
        "required_materials",
        "test_features",
        { key: "success_criteria", type: "array", label: "关键成功标准", max: 6 },
        { key: "focus_points", type: "array", label: "需要重点观察的问题", max: 6 },
        "impact_on_next_judgement",
      ],
    },
  ],
};

document.addEventListener("DOMContentLoaded", () => {
  bindEvents();
  loadConfig();
  loadTranscriptions();
  loadHistory();
});

function bindEvents() {
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.view));
  });
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => showTab(button.dataset.tab));
  });
  document.querySelectorAll(".summary-tab").forEach((button) => {
    button.addEventListener("click", () => showSummaryTab(button.dataset.summaryTab));
  });
  document.querySelectorAll(".prompt-tab").forEach((button) => {
    button.addEventListener("click", () => showPromptTab(button.dataset.promptTab));
  });
  document.getElementById("analyzeBtn").addEventListener("click", createAnalysis);
  document.getElementById("analyzeFilesBtn").addEventListener("click", analyzeFiles);
  document.getElementById("startTranscriptionBtn").addEventListener("click", startTranscriptions);
  document.getElementById("refreshTranscriptionsBtn").addEventListener("click", loadTranscriptions);
  document.getElementById("transcriptionSearch").addEventListener("input", renderTranscriptionCards);
  document.getElementById("transcriptionStatusFilter").addEventListener("change", renderTranscriptionCards);
  bindTranscriptionDateRange();
  document.getElementById("transcriptionSort").addEventListener("change", renderTranscriptionCards);
  document.getElementById("clearTranscriptionFiltersBtn").addEventListener("click", clearTranscriptionFilters);
  document.getElementById("analyzeSelectedTranscriptionsBtn").addEventListener("click", analyzeSelectedTranscriptions);
  document.getElementById("deleteSelectedTranscriptionsBtn").addEventListener("click", deleteSelectedTranscriptions);
  document.getElementById("closeTranscriptionDrawerBtn").addEventListener("click", closeTranscriptionDrawer);
  document.getElementById("deleteCurrentTranscriptionBtn").addEventListener("click", deleteCurrentTranscription);
  document.getElementById("saveTranscriptionBtn").addEventListener("click", saveTranscription);
  document.getElementById("analyzeTranscriptionBtn").addEventListener("click", analyzeSelectedTranscription);
  document.getElementById("backToTranscriptionBtn").addEventListener("click", () => showView("transcription"));
  document.getElementById("clearTranscriptionImportBtn").addEventListener("click", clearTranscriptionImport);
  document.getElementById("backToHistoryBtn").addEventListener("click", returnToHistoryRecord);
  document.getElementById("saveBtn").addEventListener("click", saveAnalysis);
  document.getElementById("refreshMetaBtn").addEventListener("click", refreshMeta);
  document.getElementById("reanalyzeBtn").addEventListener("click", reanalyzeCurrent);
  document.getElementById("sendBusinessBtn").addEventListener("click", () => sendAnalysis("business"));
  document.getElementById("sendProductBtn").addEventListener("click", () => sendAnalysis("product"));
  document.getElementById("refreshHistoryBtn").addEventListener("click", loadHistory);
  document.getElementById("applyHistoryFiltersBtn").addEventListener("click", loadHistory);
  document.getElementById("resetHistoryFiltersBtn").addEventListener("click", clearHistoryFilter);
  document.getElementById("toggleHistoryBatchBtn").addEventListener("click", () => setHistoryBatchMode(true));
  document.getElementById("cancelHistoryBatchBtn").addEventListener("click", () => setHistoryBatchMode(false));
  document.getElementById("deleteSelectedHistoryBtn").addEventListener("click", deleteSelectedHistory);
  getSelectAllHistoryInputs().forEach((input) => {
    input.addEventListener("change", toggleAllHistoryRows);
  });
  document.addEventListener("click", closeHistoryMenus);
  document.addEventListener("click", closeTranscriptionMenus);
  bindHistoryDateRange();
  document.querySelectorAll("[data-history-view]").forEach((button) => {
    button.addEventListener("click", () => setHistoryViewMode(button.dataset.historyView));
  });
  document.getElementById("loadSummaryBtn").addEventListener("click", loadDailySummary);
  document.getElementById("generateSummaryBtn").addEventListener("click", generateDailySummary);
  document.getElementById("saveSummaryBtn").addEventListener("click", saveDailySummary);
  document.getElementById("sendSummaryBusinessBtn").addEventListener("click", () => sendDailySummary("business"));
  document.getElementById("sendSummaryProductBtn").addEventListener("click", () => sendDailySummary("product"));
  document.getElementById("savePromptBtn").addEventListener("click", savePrompt);
  document.getElementById("resetPromptBtn").addEventListener("click", resetPrompt);
  document.getElementById("saveSummaryPromptBtn").addEventListener("click", saveSummaryPrompt);
  document.getElementById("resetSummaryPromptBtn").addEventListener("click", resetSummaryPrompt);
  document.getElementById("summaryDate").value = todayDate();
}

async function loadConfig() {
  const data = await api("/api/config");
  const rows = [
    `GPT：${data.has_openai_key ? "已配置" : "未配置 OPENAI_API_KEY"}`,
    `接口：${data.base_url}`,
    `模式：${data.endpoint_mode}`,
    `模型：${data.model}`,
    `业务群：${data.has_business_channel ? "已配置" : "未配置"}`,
    `产品群：${data.has_product_channel ? "已配置" : "未配置"}`,
  ];
  if (Array.isArray(data.recommended_models) && data.recommended_models.length) {
    rows.push("推荐模型：");
    for (const item of data.recommended_models.slice(0, 4)) {
      const marker = item.model === data.model ? "当前" : item.tier;
      rows.push(`${item.model}（${marker}）：${item.price}`);
    }
  }
  document.getElementById("configState").innerHTML = rows.map((item) => `<div>${escapeHtml(item)}</div>`).join("");
}

function showView(name, options = {}) {
  document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === name));
  document.getElementById("transcriptionView").classList.toggle("hidden", name !== "transcription");
  document.getElementById("createView").classList.toggle("hidden", name !== "create");
  document.getElementById("historyView").classList.toggle("hidden", name !== "history");
  document.getElementById("summaryView").classList.toggle("hidden", name !== "summary");
  document.getElementById("resultView").classList.toggle("hidden", name !== "result");
  document.getElementById("promptView").classList.toggle("hidden", name !== "prompt");
  if (options.scrollTop !== false) {
    scrollPageToTop();
  }
  if (name === "transcription") loadTranscriptions();
  if (name === "history") loadHistory();
  if (name === "summary") loadDailySummary();
  if (name === "prompt") loadPrompt();
}

function scrollPageToTop() {
  try {
    window.scrollTo?.({ top: 0, left: 0, behavior: "auto" });
  } catch (error) {
    // Some embedded browser contexts expose a limited scroll API; direct assignment covers those.
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}

function showPromptTab(name) {
  document.querySelectorAll(".prompt-tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.promptTab === name);
  });
  document.getElementById("singlePromptPanel").classList.toggle("hidden", name !== "single");
  document.getElementById("summaryPromptPanel").classList.toggle("hidden", name !== "summary");
}

async function loadPrompt() {
  setMessage("promptMessage", "正在加载提示词。");
  try {
    const [data, summaryData] = await Promise.all([api("/api/prompt"), api("/api/summary-prompt")]);
    document.getElementById("promptText").value = data.prompt || "";
    document.getElementById("summaryPromptText").value = summaryData.prompt || "";
    setMessage("promptMessage", "");
  } catch (error) {
    setMessage("promptMessage", error.message);
  }
}

async function savePrompt() {
  const button = document.getElementById("savePromptBtn");
  const prompt = document.getElementById("promptText").value.trim();
  button.disabled = true;
  setMessage("promptMessage", "正在保存提示词。");
  try {
    const data = await api("/api/prompt", { method: "PUT", body: { prompt } });
    document.getElementById("promptText").value = data.prompt || "";
    setMessage("promptMessage", "已保存。下一次新建分析会使用这版提示词。");
  } catch (error) {
    setMessage("promptMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function saveSummaryPrompt() {
  const button = document.getElementById("saveSummaryPromptBtn");
  const prompt = document.getElementById("summaryPromptText").value.trim();
  button.disabled = true;
  setMessage("promptMessage", "正在保存汇总提示词。");
  try {
    const data = await api("/api/summary-prompt", { method: "PUT", body: { prompt } });
    document.getElementById("summaryPromptText").value = data.prompt || "";
    setMessage("promptMessage", "已保存。下一次生成汇总会使用这版提示词。");
  } catch (error) {
    setMessage("promptMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function resetPrompt() {
  const button = document.getElementById("resetPromptBtn");
  button.disabled = true;
  setMessage("promptMessage", "正在恢复默认提示词。");
  try {
    const data = await api("/api/prompt/reset", { method: "POST" });
    document.getElementById("promptText").value = data.prompt || "";
    setMessage("promptMessage", "已恢复默认提示词。");
  } catch (error) {
    setMessage("promptMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function resetSummaryPrompt() {
  const button = document.getElementById("resetSummaryPromptBtn");
  button.disabled = true;
  setMessage("promptMessage", "正在恢复默认汇总提示词。");
  try {
    const data = await api("/api/summary-prompt/reset", { method: "POST" });
    document.getElementById("summaryPromptText").value = data.prompt || "";
    setMessage("promptMessage", "已恢复默认汇总提示词。");
  } catch (error) {
    setMessage("promptMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

function showTab(name) {
  if (!name) return;
  state.activeTab = name;
  document.querySelectorAll(".tab[data-tab]").forEach((item) => item.classList.toggle("active", item.dataset.tab === name));
  document.getElementById("businessPanel").classList.toggle("hidden", name !== "business");
  document.getElementById("productPanel").classList.toggle("hidden", name !== "product");
  document.getElementById("rawPanel").classList.toggle("hidden", name !== "raw");
}

function showSummaryTab(name) {
  document.querySelectorAll(".summary-tab").forEach((item) => item.classList.toggle("active", item.dataset.summaryTab === name));
  document.getElementById("summaryBusinessPanel").classList.toggle("hidden", name !== "business");
  document.getElementById("summaryProductPanel").classList.toggle("hidden", name !== "product");
}

async function createAnalysis() {
  const form = document.getElementById("analysisForm");
  const payload = Object.fromEntries(new FormData(form).entries());
  if (!String(payload.raw_text || "").trim() && document.getElementById("batchFiles").files.length) {
    await analyzeFiles();
    return;
  }
  const button = document.getElementById("analyzeBtn");
  setMessage("createMessage", "正在调用 GPT 分析，请稍等。");
  button.disabled = true;
  try {
    const record = await api("/api/analyses", { method: "POST", body: payload });
    setCurrent(record);
    setMessage("createMessage", "");
    showView("result");
    if (state.importedTranscription?.id) {
      await loadTranscriptions();
    }
    loadHistory();
  } catch (error) {
    setMessage("createMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function loadTranscriptions() {
  try {
    const data = await api("/api/transcriptions");
    state.transcriptions = data.rows || [];
    renderTranscriptionCards();
    if (state.currentTranscription?.id) {
      const latest = state.transcriptions.find((row) => row.id === state.currentTranscription.id);
      if (latest) setCurrentTranscription(latest, false);
    }
  } catch (error) {
    setMessage("transcriptionMessage", error.message);
  }
}

function renderTranscriptionCards() {
  const target = document.getElementById("transcriptionCards");
  const rows = filteredTranscriptions();
  target.innerHTML = "";
  if (!rows.length) {
    target.innerHTML = `<div class="empty-repo">暂无转写素材</div>`;
    return;
  }

  for (const row of rows) {
    const card = document.createElement("article");
    card.className = "transcription-card";
    card.classList.toggle("active", state.currentTranscription?.id === row.id);
    card.dataset.id = row.id;
    card.innerHTML = `
      <div class="card-top">
        <label class="card-check" aria-label="选择 ${escapeHtml(row.source_filename || "转写记录")}">
          <input class="transcription-select" type="checkbox" value="${escapeHtml(row.id)}" />
        </label>
        <span class="status-pill status-${escapeHtml(row.status)}">${escapeHtml(statusLabel(row.status))}</span>
        <span class="duration-badge">${escapeHtml(row.duration_label || "-")}</span>
      </div>
      <h3>${escapeHtml(row.source_filename || "未命名录音")}</h3>
      <p class="transcript-preview">${escapeHtml(transcriptPreview(row))}</p>
      <div class="card-meta">
        <span>创建：${escapeHtml(formatCompactDate(row.created_at))}</span>
        <span>${escapeHtml(row.engine || "-")} / ${escapeHtml(row.model || "-")}</span>
      </div>
      ${row.error_message ? `<div class="card-error">${escapeHtml(row.error_message)}</div>` : ""}
      <div class="card-actions">${renderTranscriptionActions(row)}</div>
    `;
    card.addEventListener("click", (event) => {
      if (event.target.closest("button") || event.target.closest("input") || event.target.closest(".transcription-menu-wrap")) return;
      setCurrentTranscription(row);
      openTranscriptionDrawer();
    });
    card.querySelectorAll("button[data-action]").forEach((button) => {
      button.addEventListener("click", async (event) => {
        event.stopPropagation();
        if (button.dataset.action === "menu") {
          toggleTranscriptionMenu(button);
          return;
        }
        closeTranscriptionMenus();
        await handleTranscriptionRowAction(button.dataset.action, row.id);
      });
    });
    target.appendChild(card);
  }
}

function toggleTranscriptionMenu(button) {
  const menu = button.closest(".transcription-menu-wrap")?.querySelector(".transcription-action-menu");
  const shouldOpen = menu?.classList.contains("hidden");
  closeTranscriptionMenus();
  if (!menu || !shouldOpen) return;
  menu.classList.remove("hidden");
  button.setAttribute("aria-expanded", "true");
}

function closeTranscriptionMenus() {
  document.querySelectorAll(".transcription-action-menu").forEach((menu) => {
    menu.classList.add("hidden");
  });
  document.querySelectorAll(".transcription-more-btn[aria-expanded='true']").forEach((button) => {
    button.setAttribute("aria-expanded", "false");
  });
}

function filteredTranscriptions() {
  const query = document.getElementById("transcriptionSearch").value.trim().toLowerCase();
  const status = document.getElementById("transcriptionStatusFilter").value;
  const dateStart = document.getElementById("transcriptionDateStart").value;
  const dateEnd = document.getElementById("transcriptionDateEnd").value;
  const sort = document.getElementById("transcriptionSort").value;
  const rows = state.transcriptions.filter((row) => {
    const haystack = `${row.source_filename || ""}\n${row.transcript_text || ""}`.toLowerCase();
    const createdDate = dateOnly(row.created_at);
    const matchesDateStart = !dateStart || (createdDate && createdDate >= dateStart);
    const matchesDateEnd = !dateEnd || (createdDate && createdDate <= dateEnd);
    return (
      (!status || row.status === status) &&
      (!query || haystack.includes(query)) &&
      matchesDateStart &&
      matchesDateEnd
    );
  });
  rows.sort((a, b) => {
    if (sort === "oldest") return String(a.created_at || "").localeCompare(String(b.created_at || ""));
    if (sort === "duration-desc") return Number(b.duration_seconds || 0) - Number(a.duration_seconds || 0);
    if (sort === "duration-asc") return Number(a.duration_seconds || 0) - Number(b.duration_seconds || 0);
    return String(b.created_at || "").localeCompare(String(a.created_at || ""));
  });
  return rows;
}

function bindTranscriptionDateRange() {
  bindDateRangePicker(transcriptionDateRangeConfig());
}

function bindHistoryDateRange() {
  bindDateRangePicker(historyDateRangeConfig());
}

function bindDateRangePicker(config) {
  const trigger = document.getElementById(config.triggerId);
  const popover = document.getElementById(config.popoverId);
  if (!trigger || !popover) return;
  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleDateRangePopover(config);
  });
  document.getElementById(config.prevId).addEventListener("click", (event) => {
    event.stopPropagation();
    shiftDateRangeMonths(config, -2);
  });
  document.getElementById(config.nextId).addEventListener("click", (event) => {
    event.stopPropagation();
    shiftDateRangeMonths(config, 2);
  });
  document.getElementById(config.clearId).addEventListener("click", (event) => {
    event.stopPropagation();
    setDateRange(config, "", "");
    closeDateRangePopover(config);
    config.onChange();
  });
  document.getElementById(config.applyId).addEventListener("click", (event) => {
    event.stopPropagation();
    setDateRange(config, state[config.stateKey].draftStart, state[config.stateKey].draftEnd);
    closeDateRangePopover(config);
    config.onChange();
  });
  document.addEventListener("click", (event) => {
    if (!document.getElementById(config.rootId)?.contains(event.target)) {
      closeDateRangePopover(config);
    }
  });
}

function toggleDateRangePopover(config) {
  const popover = document.getElementById(config.popoverId);
  if (popover.classList.contains("hidden")) {
    openDateRangePopover(config);
  } else {
    closeDateRangePopover(config);
  }
}

function openDateRangePopover(config) {
  const start = document.getElementById(config.startId).value;
  const end = document.getElementById(config.endId).value;
  state[config.stateKey].draftStart = start;
  state[config.stateKey].draftEnd = end;
  state[config.stateKey].visibleMonth = start || end || config.defaultMonth() || todayDate();
  document.getElementById(config.popoverId).classList.remove("hidden");
  document.getElementById(config.triggerId).setAttribute("aria-expanded", "true");
  renderDateRangeCalendars(config);
}

function closeDateRangePopover(config = transcriptionDateRangeConfig()) {
  document.getElementById(config.popoverId)?.classList.add("hidden");
  document.getElementById(config.triggerId)?.setAttribute("aria-expanded", "false");
}

function shiftDateRangeMonths(config, offset) {
  state[config.stateKey].visibleMonth = addMonths(state[config.stateKey].visibleMonth || todayDate(), offset);
  renderDateRangeCalendars(config);
}

function setTranscriptionDateRange(start, end) {
  setDateRange(transcriptionDateRangeConfig(), start, end);
}

function setHistoryDateRange(start, end) {
  setDateRange(historyDateRangeConfig(), start, end);
}

function setDateRange(config, start, end) {
  const normalized = normalizeDateRange(start, end);
  document.getElementById(config.startId).value = normalized.start;
  document.getElementById(config.endId).value = normalized.end;
  state[config.stateKey].draftStart = normalized.start;
  state[config.stateKey].draftEnd = normalized.end;
  updateDateRangeText(config);
}

function updateDateRangeText(config = transcriptionDateRangeConfig()) {
  const start = document.getElementById(config.startId).value;
  const end = document.getElementById(config.endId).value;
  const text = start && end ? `${start} 至 ${end}` : start ? `${start} 起` : end ? `至 ${end}` : "全部日期";
  document.getElementById(config.textId).textContent = text;
}

function renderDateRangeCalendars(config) {
  const target = document.getElementById(config.calendarsId);
  const firstMonth = monthStart(state[config.stateKey].visibleMonth || todayDate());
  const secondMonth = addMonths(firstMonth, 1);
  target.innerHTML = [firstMonth, secondMonth].map((month) => renderDateRangeMonth(config, month)).join("");
  target.querySelectorAll("button[data-date]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      chooseDateRangeDay(config, button.dataset.date);
    });
  });
}

function renderDateRangeMonth(config, monthValue) {
  const date = parseLocalDate(monthValue);
  const year = date.getFullYear();
  const month = date.getMonth();
  const first = new Date(year, month, 1);
  const gridStart = new Date(year, month, 1 - first.getDay());
  const monthTitle = `${year} 年 ${month + 1} 月`;
  const cells = [];
  for (let index = 0; index < 42; index += 1) {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + index);
    const value = formatLocalDate(day);
    const inMonth = day.getMonth() === month;
    const classes = ["date-day"];
    if (!inMonth) classes.push("muted");
    if (value === state[config.stateKey].draftStart || value === state[config.stateKey].draftEnd) classes.push("selected");
    if (isDateInsideDraftRange(config, value)) classes.push("in-range");
    cells.push(`<button type="button" class="${classes.join(" ")}" data-date="${value}">${day.getDate()}</button>`);
  }
  return `
    <section class="date-month">
      <h4>${monthTitle}</h4>
      <div class="date-weekdays">${["日", "一", "二", "三", "四", "五", "六"].map((day) => `<span>${day}</span>`).join("")}</div>
      <div class="date-days">${cells.join("")}</div>
    </section>
  `;
}

function chooseDateRangeDay(config, value) {
  const range = state[config.stateKey];
  const { draftStart, draftEnd } = range;
  if (!draftStart || (draftStart && draftEnd)) {
    range.draftStart = value;
    range.draftEnd = "";
  } else if (value < draftStart) {
    range.draftEnd = draftStart;
    range.draftStart = value;
  } else {
    range.draftEnd = value;
  }
  renderDateRangeCalendars(config);
}

function isDateInsideDraftRange(config, value) {
  const { draftStart, draftEnd } = state[config.stateKey];
  return Boolean(draftStart && draftEnd && value > draftStart && value < draftEnd);
}

function latestTranscriptionMonth() {
  const latest = state.transcriptions.map((row) => dateOnly(row.created_at)).filter(Boolean).sort().pop();
  return latest || "";
}

function transcriptionDateRangeConfig() {
  return {
    rootId: "transcriptionDateFilter",
    triggerId: "transcriptionDateRangeBtn",
    textId: "transcriptionDateRangeText",
    startId: "transcriptionDateStart",
    endId: "transcriptionDateEnd",
    popoverId: "transcriptionDatePopover",
    calendarsId: "dateRangeCalendars",
    prevId: "dateRangePrevBtn",
    nextId: "dateRangeNextBtn",
    clearId: "dateRangeClearBtn",
    applyId: "dateRangeApplyBtn",
    stateKey: "dateRange",
    defaultMonth: latestTranscriptionMonth,
    onChange: renderTranscriptionCards,
  };
}

function historyDateRangeConfig() {
  return {
    rootId: "historyDateFilter",
    triggerId: "historyDateRangeBtn",
    textId: "historyDateRangeText",
    startId: "historyDateStart",
    endId: "historyDateEnd",
    popoverId: "historyDatePopover",
    calendarsId: "historyDateRangeCalendars",
    prevId: "historyDateRangePrevBtn",
    nextId: "historyDateRangeNextBtn",
    clearId: "historyDateRangeClearBtn",
    applyId: "historyDateRangeApplyBtn",
    stateKey: "historyDateRange",
    defaultMonth: todayDate,
    onChange: loadHistory,
  };
}

function transcriptPreview(row) {
  const text = String(row.transcript_text || row.error_message || "暂无转写文本").replace(/\s+/g, " ").trim();
  return text.length > 150 ? `${text.slice(0, 150)}...` : text;
}

function renderTranscriptionActions(row) {
  if (row.status === "failed") {
    return `
      ${renderTranscriptionActionMenu(["retry", "delete"])}
    `;
  }
  if (row.status === "analyzed" && row.analysis_id) {
    return `
      <button type="button" class="secondary small" data-action="view">查看转写</button>
      <button type="button" class="small" data-action="analysis">查看分析</button>
      ${renderTranscriptionActionMenu(["retry", "analyze", "delete"])}
    `;
  }
  if (row.status === "completed") {
    return `
      <button type="button" class="secondary small" data-action="view">查看</button>
      ${renderTranscriptionActionMenu(["retry", "analyze", "delete"])}
    `;
  }
  return "-";
}

function renderTranscriptionActionMenu(actions) {
  const labels = {
    retry: "重新转写",
    analyze: "直接分析",
    delete: "删除",
  };
  return `
    <div class="transcription-menu-wrap">
      <button type="button" class="secondary small transcription-more-btn" data-action="menu" aria-haspopup="menu" aria-expanded="false" aria-label="更多操作">...</button>
      <div class="transcription-action-menu hidden" role="menu">
        ${actions.map((action) => `<button type="button" class="${action === "delete" ? "danger-text" : ""}" data-action="${action}" role="menuitem">${labels[action]}</button>`).join("")}
      </div>
    </div>
  `;
}

async function handleTranscriptionRowAction(action, id) {
  if (action === "menu") return;
  if (action === "view") {
    const row = await api(`/api/transcriptions/${id}`);
    setCurrentTranscription(row);
    openTranscriptionDrawer();
    return;
  }
  if (action === "analyze") {
    const row = await api(`/api/transcriptions/${id}`);
    setCurrentTranscription(row);
    await analyzeTranscription(row);
    return;
  }
  if (action === "analysis") {
    const row = await api(`/api/transcriptions/${id}`);
    if (row.analysis_id) {
      const record = await api(`/api/analyses/${row.analysis_id}`);
      setCurrent(record);
      showView("result");
    }
    return;
  }
  if (action === "retry") {
    await retryTranscription(id);
    return;
  }
  if (action === "delete") {
    await deleteTranscription(id);
  }
}

function setCurrentTranscription(row, updateEditor = true) {
  state.currentTranscription = row;
  if (updateEditor) {
    document.getElementById("transcriptionText").value = row.transcript_text || "";
    document.getElementById("transcriptionDetailTitle").textContent = row.source_filename || "转写文本";
    document.getElementById("transcriptionDetailMeta").textContent = [
      statusLabel(row.status),
      Number(row.speaker_count || 0) > 0 && `发言人：${row.speaker_count}`,
      row.duration_label && `时长：${row.duration_label}`,
      row.engine && `引擎：${row.engine}`,
      row.model && `模型：${row.model}`,
    ].filter(Boolean).join(" · ") || "请选择左侧记录。";
  }
  updateTranscriptionButtons();
  document.querySelectorAll(".transcription-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.id === row.id);
  });
}

function openTranscriptionDrawer() {
  const drawer = document.getElementById("transcriptionDrawer");
  const textarea = document.getElementById("transcriptionText");
  drawer.classList.remove("hidden");
  drawer.setAttribute("aria-hidden", "false");
  drawer.scrollIntoView({ behavior: "smooth", block: "start" });
  textarea.focus({ preventScroll: true });
}

function closeTranscriptionDrawer() {
  const drawer = document.getElementById("transcriptionDrawer");
  drawer.classList.add("hidden");
  drawer.setAttribute("aria-hidden", "true");
}

function clearTranscriptionFilters() {
  document.getElementById("transcriptionSearch").value = "";
  document.getElementById("transcriptionStatusFilter").value = "";
  document.getElementById("transcriptionDateStart").value = "";
  document.getElementById("transcriptionDateEnd").value = "";
  updateDateRangeText();
  closeDateRangePopover();
  document.getElementById("transcriptionSort").value = "newest";
  renderTranscriptionCards();
}

function updateTranscriptionButtons() {
  const row = state.currentTranscription;
  const ready = row && ["completed", "analyzed"].includes(row.status);
  document.getElementById("saveTranscriptionBtn").disabled = !ready;
  document.getElementById("analyzeTranscriptionBtn").disabled = !ready;
  document.getElementById("deleteCurrentTranscriptionBtn").disabled = !row;
}

async function startTranscriptions() {
  const input = document.getElementById("transcriptionFiles");
  const files = Array.from(input.files || []);
  const button = document.getElementById("startTranscriptionBtn");
  if (!files.length) {
    setMessage("transcriptionMessage", "请先选择或拖入录音文件。");
    return;
  }
  if (files.length > 20) {
    setMessage("transcriptionMessage", "一次最多建议转写 20 个录音，请分批处理。");
    return;
  }

  button.disabled = true;
  setMessage("transcriptionMessage", `正在按顺序转写 ${files.length} 个录音。`);
  try {
    const form = new FormData();
    for (const file of files) {
      form.append("files", file, file.name);
    }
    const response = await fetch("/api/transcriptions", { method: "POST", body: form });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "录音转写失败");
    }
    state.transcriptions = data.rows || [];
    renderTranscriptionCards();
    if (data.rows?.length) setCurrentTranscription(data.rows[0]);
    const failed = (data.rows || []).filter((row) => row.status === "failed").length;
    setMessage("transcriptionMessage", `转写完成：成功 ${(data.rows || []).length - failed} 个，失败 ${failed} 个。`);
    input.value = "";
    updateSelectedTranscriptionFiles([]);
    await loadTranscriptions();
  } catch (error) {
    setMessage("transcriptionMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function saveTranscription() {
  if (!state.currentTranscription) return;
  const text = document.getElementById("transcriptionText").value.trim();
  setMessage("transcriptionMessage", "正在保存转写文本。");
  try {
    const row = await api(`/api/transcriptions/${state.currentTranscription.id}`, {
      method: "PUT",
      body: { transcript_text: text },
    });
    setCurrentTranscription(row);
    setMessage("transcriptionMessage", "转写文本已保存。");
    await loadTranscriptions();
  } catch (error) {
    setMessage("transcriptionMessage", error.message);
  }
}

function fillCreateFromSelectedTranscription() {
  if (!state.currentTranscription) return;
  fillCreateFromTranscription({
    ...state.currentTranscription,
    transcript_text: document.getElementById("transcriptionText").value,
  });
}

function fillCreateFromTranscription(row) {
  state.importedTranscription = row;
  document.querySelector("textarea[name='raw_text']").value = row.transcript_text || "";
  document.querySelector("input[name='source_filename']").value = row.source_filename || "";
  document.querySelector("input[name='source_transcription_id']").value = row.id || "";
  renderTranscriptionImportBanner();
  setMessage("createMessage", "");
  showView("create");
  document.querySelector("textarea[name='raw_text']").focus();
}

function renderTranscriptionImportBanner() {
  const banner = document.getElementById("transcriptionImportBanner");
  const row = state.importedTranscription;
  banner.classList.toggle("hidden", !row);
  if (row) {
    document.getElementById("transcriptionImportText").textContent = `已从转写记录导入：${row.source_filename || "-"}`;
  }
}

function clearTranscriptionImport() {
  state.importedTranscription = null;
  document.querySelector("input[name='source_filename']").value = "";
  document.querySelector("input[name='source_transcription_id']").value = "";
  renderTranscriptionImportBanner();
}

async function analyzeSelectedTranscription() {
  if (!state.currentTranscription) return;
  await analyzeTranscription(state.currentTranscription);
}

async function analyzeTranscription(row, options = {}) {
  const button = document.getElementById("analyzeTranscriptionBtn");
  button.disabled = true;
  if (!options.silent) setMessage("transcriptionMessage", "正在用这条转写文本创建分析。");
  try {
    if (state.currentTranscription?.id === row.id) {
      const editedText = document.getElementById("transcriptionText").value.trim();
      if (editedText && editedText !== (row.transcript_text || "").trim()) {
        row = await api(`/api/transcriptions/${row.id}`, {
          method: "PUT",
          body: { transcript_text: editedText },
        });
        setCurrentTranscription(row);
      }
    }
    const record = await api(`/api/transcriptions/${row.id}/analyze`, { method: "POST" });
    setCurrent(record);
    if (!options.silent) {
      setMessage("transcriptionMessage", "");
      await loadTranscriptions();
      await loadHistory();
      showView("result");
    }
    return record;
  } catch (error) {
    if (!options.silent) {
      setMessage("transcriptionMessage", error.message);
      await loadTranscriptions();
      return null;
    }
    throw error;
  } finally {
    button.disabled = false;
    updateTranscriptionButtons();
  }
}

async function analyzeSelectedTranscriptions() {
  const selectedIds = Array.from(document.querySelectorAll(".transcription-select:checked")).map((item) => item.value);
  if (!selectedIds.length) {
    alert("请先勾选要批量分析的转写素材。");
    return;
  }

  const rows = selectedIds.map((id) => state.transcriptions.find((row) => row.id === id)).filter(Boolean);
  const readyRows = rows.filter((row) => ["completed", "analyzed"].includes(row.status));
  const skippedCount = selectedIds.length - readyRows.length;
  if (!readyRows.length) {
    alert("选中的转写素材里没有可分析的记录。");
    return;
  }

  const confirmed = window.confirm(`确定批量分析 ${readyRows.length} 条转写记录吗？${skippedCount ? ` 将跳过 ${skippedCount} 条不可分析记录。` : ""}`);
  if (!confirmed) return;

  const button = document.getElementById("analyzeSelectedTranscriptionsBtn");
  const deleteButton = document.getElementById("deleteSelectedTranscriptionsBtn");
  button.disabled = true;
  deleteButton.disabled = true;

  let lastRecord = null;
  let successCount = 0;
  const failures = [];

  try {
    for (let index = 0; index < readyRows.length; index += 1) {
      const row = readyRows[index];
      setMessage("transcriptionMessage", `正在批量分析 ${index + 1}/${readyRows.length}：${row.source_filename || "转写记录"}`);
      try {
        lastRecord = await analyzeTranscription(row, { silent: true });
        successCount += 1;
      } catch (error) {
        failures.push(`${row.source_filename || row.id}：${error.message}`);
      }
    }

    await loadTranscriptions();
    await loadHistory();

    const failedCount = failures.length;
    const skippedText = skippedCount ? `，跳过 ${skippedCount} 条` : "";
    setMessage("transcriptionMessage", `批量分析完成：成功 ${successCount} 条，失败 ${failedCount} 条${skippedText}。`);
    if (failures.length) {
      console.warn("批量分析失败记录：", failures);
    }
    if (lastRecord) {
      setCurrent(lastRecord);
      showView("result");
    }
  } finally {
    button.disabled = false;
    deleteButton.disabled = false;
    updateTranscriptionButtons();
  }
}

async function retryTranscription(id) {
  setMessage("transcriptionMessage", "正在重试转写。");
  const row = await api(`/api/transcriptions/${id}/retry`, { method: "POST" });
  setCurrentTranscription(row);
  await loadTranscriptions();
  setMessage("transcriptionMessage", row.status === "failed" ? row.error_message : "重试完成。");
}

async function deleteTranscription(id) {
  const confirmed = window.confirm("确定删除这条转写记录吗？");
  if (!confirmed) return;
  await api(`/api/transcriptions/${id}`, { method: "DELETE" });
  if (state.currentTranscription?.id === id) {
    state.currentTranscription = null;
    document.getElementById("transcriptionText").value = "";
    document.getElementById("transcriptionDetailTitle").textContent = "转写文本";
    document.getElementById("transcriptionDetailMeta").textContent = "请选择左侧记录。";
    closeTranscriptionDrawer();
  }
  await loadTranscriptions();
}

async function deleteCurrentTranscription() {
  if (!state.currentTranscription) return;
  await deleteTranscription(state.currentTranscription.id);
}

async function deleteSelectedTranscriptions() {
  const ids = Array.from(document.querySelectorAll(".transcription-select:checked")).map((item) => item.value);
  if (!ids.length) {
    alert("请先勾选要删除的转写素材。");
    return;
  }
  const confirmed = window.confirm(`确定删除选中的 ${ids.length} 条转写记录吗？`);
  if (!confirmed) return;
  for (const id of ids) {
    await api(`/api/transcriptions/${id}`, { method: "DELETE" });
  }
  if (state.currentTranscription && ids.includes(state.currentTranscription.id)) {
    state.currentTranscription = null;
    closeTranscriptionDrawer();
  }
  await loadTranscriptions();
  setMessage("transcriptionMessage", `已删除 ${ids.length} 条转写记录。`);
}

function statusLabel(status) {
  const labels = {
    pending: "待转写",
    processing: "转写中",
    completed: "已完成",
    analyzing: "分析中",
    analyzed: "已分析",
    failed: "失败",
  };
  return labels[status] || status || "-";
}

function formatCompactDate(value) {
  const text = String(value || "");
  return text.length >= 16 ? text.slice(5, 16) : text || "-";
}

function dateOnly(value) {
  const match = String(value || "").match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "";
}

function normalizeDateRange(start, end) {
  if (start && end && end < start) {
    return { start: end, end: start };
  }
  return { start: start || "", end: end || "" };
}

function monthStart(value) {
  const date = parseLocalDate(value || todayDate());
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth(), 1));
}

function addMonths(value, offset) {
  const date = parseLocalDate(value || todayDate());
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth() + offset, 1));
}

function parseLocalDate(value) {
  const [year, month, day] = String(value || todayDate()).split("-").map(Number);
  return new Date(year || new Date().getFullYear(), (month || 1) - 1, day || 1);
}

function formatLocalDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

async function analyzeFiles() {
  const input = document.getElementById("batchFiles");
  const files = Array.from(input.files || []);
  const button = document.getElementById("analyzeFilesBtn");
  const singleButton = document.getElementById("analyzeBtn");
  const progress = document.getElementById("batchProgress");
  if (!files.length) {
    setMessage("createMessage", "请先选择要分析的文本文件。");
    return;
  }
  if (files.length > 20) {
    setMessage("createMessage", "一次最多建议分析 20 个文件，请分批处理。");
    return;
  }

  progress.innerHTML = "";
  button.disabled = true;
  singleButton.disabled = true;
  setMessage("createMessage", `开始批量分析 ${files.length} 个文件。`);
  let lastRecord = null;
  let successCount = 0;

  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const row = renderBatchRow(progress, file.name, `等待分析 ${index + 1}/${files.length}`);
    try {
      updateBatchRow(row, "读取文本");
      const text = await readTextFile(file);
      if (text.trim().length < 30) {
        throw new Error("文本内容太短，无法分析");
      }
      updateBatchRow(row, "GPT 分析中");
      const record = await api("/api/analyses", {
        method: "POST",
        body: { raw_text: text, source_filename: file.name },
      });
      lastRecord = record;
      successCount += 1;
      updateBatchRow(row, `完成：${record.title}`, "done");
    } catch (error) {
      updateBatchRow(row, error.message, "failed");
    }
  }

  await loadHistory();
  if (lastRecord) {
    setCurrent(lastRecord);
    showView("result");
  }
  setMessage("createMessage", `批量分析完成：成功 ${successCount} 个，失败 ${files.length - successCount} 个。`);
  button.disabled = false;
  singleButton.disabled = false;
}

function renderBatchRow(parent, filename, status) {
  const row = document.createElement("div");
  row.className = "batch-row";
  row.innerHTML = `<strong>${escapeHtml(filename)}</strong><span>${escapeHtml(status)}</span>`;
  parent.appendChild(row);
  return row;
}

function updateBatchRow(row, status, stateName = "") {
  row.classList.toggle("done", stateName === "done");
  row.classList.toggle("failed", stateName === "failed");
  const statusEl = row.querySelector("span");
  statusEl.textContent = status;
}

async function readTextFile(file) {
  const buffer = await file.arrayBuffer();
  const decoders = ["utf-8", "gb18030", "gbk"];
  for (const encoding of decoders) {
    try {
      return new TextDecoder(encoding, { fatal: true }).decode(buffer);
    } catch (error) {
      // Try the next common Chinese text encoding.
    }
  }
  return new TextDecoder("utf-8").decode(buffer);
}

async function loadHistory() {
  const dateStart = document.getElementById("historyDateStart")?.value || "";
  const dateEnd = document.getElementById("historyDateEnd")?.value || "";
  const filters = historyAdvancedFilters();
  const singleDate = dateStart && dateStart === dateEnd ? dateStart : "";
  const url = singleDate ? `/api/analyses?analysis_date=${encodeURIComponent(singleDate)}` : "/api/analyses";
  const data = await api(url);
  const rows = (data.rows || []).filter((row) => {
    const createdDate = dateOnly(row.created_at);
    const matchesDateStart = !dateStart || (createdDate && createdDate >= dateStart);
    const matchesDateEnd = !dateEnd || (createdDate && createdDate <= dateEnd);
    return matchesDateStart && matchesDateEnd && matchesHistoryAdvancedFilters(row, filters);
  });
  const body = document.getElementById("historyRows");
  const cards = document.getElementById("historyCards");
  body.innerHTML = "";
  cards.innerHTML = "";
  setSelectAllHistoryState(false, false);
  for (const row of rows) {
    body.appendChild(renderHistoryTableRow(row));
    cards.appendChild(renderHistoryCard(row));
  }
  if (!rows.length) {
    cards.innerHTML = `<div class="empty-repo">暂无分析记录</div>`;
  }
  setHistoryViewMode(state.historyViewMode);
  syncHistoryBatchMode();
}

function renderHistoryTableRow(row) {
  const item = document.createElement("article");
  item.className = "history-list-row";
  item.dataset.id = row.id;
  item.innerHTML = `
    <label class="select-col"><input class="history-select" type="checkbox" value="${escapeHtml(row.id)}" aria-label="选择 ${escapeHtml(row.title)}" /></label>
    <div class="history-list-title">
      <strong>${escapeHtml(row.title || "未命名分析")}</strong>
      <div class="history-list-tags">
        ${renderHistoryTag(row.lead_level || "-")}
        ${renderHistoryTag(row.product_fit || "-")}
        ${renderHistoryTag(row.business_opportunity || "-")}
      </div>
    </div>
    <div class="history-list-meta">
      <span>客户</span>
      <strong>${escapeHtml(row.customer_name || "-")}</strong>
      <span>销售</span>
      <strong>${escapeHtml(row.sales_name || "-")}</strong>
    </div>
    <div class="history-list-value">${escapeHtml(row.business_opportunity || "-")}</div>
    <div class="history-list-value">
      <span class="status-pill status-${historyLeadStatusClass(row.lead_level)}">${escapeHtml(row.lead_level || "-")}</span>
      <strong>${escapeHtml(row.sales_stage || "-")}</strong>
    </div>
    <div class="history-list-value">${escapeHtml(row.business_sent_status || "-")} / ${escapeHtml(row.product_sent_status || "-")}</div>
    <div class="history-list-time">${escapeHtml(row.created_at || "-")}</div>
    <div class="history-list-actions">
      <button type="button" class="secondary small view-history-btn">查看</button>
      ${renderHistoryActionMenu()}
    </div>
  `;
  bindHistoryRecordActions(item, row);
  return item;
}

function renderHistoryTag(value) {
  return `<span>${escapeHtml(value || "-")}</span>`;
}

function renderHistoryCard(row) {
  const card = document.createElement("article");
  card.className = "history-card";
  card.dataset.id = row.id;
  card.innerHTML = `
    <div class="history-card-top">
      <label class="card-check" aria-label="选择 ${escapeHtml(row.title)}">
        <input class="history-select" type="checkbox" value="${escapeHtml(row.id)}" />
      </label>
      <span class="status-pill status-${historyLeadStatusClass(row.lead_level)}">${escapeHtml(row.lead_level || "-")}</span>
      <span class="history-time">${escapeHtml(formatCompactDate(row.created_at))}</span>
    </div>
    <h3>${escapeHtml(row.title || "未命名分析")}</h3>
    <div class="history-card-fields">
      <div><span>客户</span><strong>${escapeHtml(row.customer_name || "-")}</strong></div>
      <div><span>销售</span><strong>${escapeHtml(row.sales_name || "-")}</strong></div>
      <div><span>业务机会</span><strong>${escapeHtml(row.business_opportunity || "-")}</strong></div>
      <div><span>阶段</span><strong>${escapeHtml(row.sales_stage || "-")}</strong></div>
      <div><span>产品适配</span><strong>${escapeHtml(row.product_fit || "-")}</strong></div>
      <div><span>发送</span><strong>${escapeHtml(row.business_sent_status || "-")} / ${escapeHtml(row.product_sent_status || "-")}</strong></div>
    </div>
    <div class="card-actions">
      <button type="button" class="secondary small view-history-btn">查看</button>
      ${renderHistoryActionMenu()}
    </div>
  `;
  bindHistoryRecordActions(card, row);
  return card;
}

function renderHistoryActionMenu() {
  return `
    <div class="history-menu-wrap">
      <button type="button" class="secondary small history-more-btn" aria-haspopup="menu" aria-expanded="false" aria-label="更多操作">...</button>
      <div class="history-action-menu hidden" role="menu">
        <button type="button" class="rename-history-btn" role="menuitem">重命名</button>
        <button type="button" class="delete-history-btn danger-text" role="menuitem">删除</button>
      </div>
    </div>
  `;
}

function bindHistoryRecordActions(container, row) {
  container.addEventListener("click", async (event) => {
    if (event.target.closest("button") || event.target.closest("input") || event.target.closest(".history-menu-wrap")) return;
    await openHistoryRecord(row.id);
  });
  container.querySelector(".view-history-btn")?.addEventListener("click", async (event) => {
    event.stopPropagation();
    await openHistoryRecord(row.id);
  });
  container.querySelector(".history-more-btn")?.addEventListener("click", (event) => {
    event.stopPropagation();
    const menu = event.currentTarget.closest(".history-menu-wrap")?.querySelector(".history-action-menu");
    const shouldOpen = menu?.classList.contains("hidden");
    closeHistoryMenus();
    if (!menu || !shouldOpen) return;
    menu.classList.remove("hidden");
    event.currentTarget.setAttribute("aria-expanded", "true");
  });
  container.querySelector(".rename-history-btn")?.addEventListener("click", async (event) => {
    event.stopPropagation();
    closeHistoryMenus();
    await renameHistoryRecord(row);
  });
  container.querySelector(".delete-history-btn")?.addEventListener("click", async (event) => {
    event.stopPropagation();
    closeHistoryMenus();
    await deleteHistoryRecord(row);
  });
  container.querySelector(".history-select").addEventListener("click", (event) => {
    event.stopPropagation();
    syncHistorySelection(event.target.value, event.target.checked);
    updateSelectAllHistoryState();
  });
}

function closeHistoryMenus() {
  document.querySelectorAll(".history-action-menu").forEach((menu) => {
    menu.classList.add("hidden");
  });
  document.querySelectorAll(".history-more-btn[aria-expanded='true']").forEach((button) => {
    button.setAttribute("aria-expanded", "false");
  });
}

async function openHistoryRecord(id) {
  state.historyReturnId = id;
  const record = await api(`/api/analyses/${id}`);
  setCurrent(record);
  showView("result");
}

async function returnToHistoryRecord() {
  const id = state.historyReturnId || state.current?.id;
  showView("history", { scrollTop: false });
  await loadHistory();
  if (id) requestAnimationFrame(() => scrollToHistoryRecord(id));
}

function scrollToHistoryRecord(id) {
  const escapedId = CSS.escape(id);
  const selector = state.historyViewMode === "list"
    ? `#historyRows .history-list-row[data-id="${escapedId}"]`
    : `#historyCards .history-card[data-id="${escapedId}"]`;
  const target = document.querySelector(selector);
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  target.classList.add("return-highlight");
  window.setTimeout(() => target.classList.remove("return-highlight"), 1800);
}

function setHistoryViewMode(mode) {
  state.historyViewMode = mode === "list" ? "list" : "card";
  document.getElementById("historyCards")?.classList.toggle("hidden", state.historyViewMode !== "card");
  document.getElementById("historyList")?.classList.toggle("hidden", state.historyViewMode !== "list");
  document.querySelectorAll("[data-history-view]").forEach((button) => {
    button.classList.toggle("active", button.dataset.historyView === state.historyViewMode);
  });
  syncHistoryBatchMode();
}

function syncHistorySelection(id, checked) {
  document.querySelectorAll(`.history-select[value="${CSS.escape(id)}"]`).forEach((checkbox) => {
    checkbox.checked = checked;
  });
}

function historyLeadStatusClass(leadLevel) {
  const value = String(leadLevel || "").toUpperCase();
  if (value === "A") return "analyzed";
  if (value === "B") return "processing";
  if (value === "C") return "completed";
  return "failed";
}

function historyAdvancedFilters() {
  return {
    lead: document.getElementById("historyLeadFilter").value.trim().toUpperCase(),
    opportunity: document.getElementById("historyOpportunityFilter").value.trim().toLowerCase(),
    sales: document.getElementById("historySalesFilter").value.trim().toLowerCase(),
    customer: document.getElementById("historyCustomerFilter").value.trim().toLowerCase(),
    stage: document.getElementById("historyStageFilter").value.trim().toLowerCase(),
    productFit: document.getElementById("historyProductFitFilter").value.trim().toLowerCase(),
    send: document.getElementById("historySendFilter").value.trim().toLowerCase(),
    keyword: document.getElementById("historyKeywordFilter").value.trim().toLowerCase(),
  };
}

function matchesHistoryAdvancedFilters(row, filters) {
  return (
    (!filters.lead || String(row.lead_level || "").toUpperCase() === filters.lead) &&
    includesFilter(row.business_opportunity, filters.opportunity) &&
    includesFilter(row.sales_name, filters.sales) &&
    includesFilter(row.customer_name, filters.customer) &&
    includesFilter(row.sales_stage, filters.stage) &&
    includesFilter(row.product_fit, filters.productFit) &&
    (!filters.send || includesFilter(`${row.business_sent_status || ""} ${row.product_sent_status || ""}`, filters.send)) &&
    includesFilter(row.title, filters.keyword)
  );
}

function includesFilter(value, query) {
  return !query || String(value || "").toLowerCase().includes(query);
}

function resetHistoryAdvancedFilters(shouldReload = true) {
  [
    "historyLeadFilter",
    "historyOpportunityFilter",
    "historySalesFilter",
    "historyCustomerFilter",
    "historyStageFilter",
    "historyProductFitFilter",
    "historySendFilter",
    "historyKeywordFilter",
  ].forEach((id) => {
    document.getElementById(id).value = "";
  });
  if (shouldReload) loadHistory();
}

function clearHistoryFilter() {
  setHistoryDateRange("", "");
  closeDateRangePopover(historyDateRangeConfig());
  resetHistoryAdvancedFilters(false);
  loadHistory();
}

function toggleAllHistoryRows(event) {
  document.querySelectorAll(".history-select").forEach((checkbox) => {
    checkbox.checked = event.target.checked;
  });
  setSelectAllHistoryState(event.target.checked, false);
  updateSelectedHistoryCount();
}

function updateSelectAllHistoryState() {
  const checkedById = new Map();
  document.querySelectorAll(".history-select").forEach((checkbox) => {
    checkedById.set(checkbox.value, checkedById.get(checkbox.value) || checkbox.checked);
  });
  const values = Array.from(checkedById.values());
  if (!values.length) {
    setSelectAllHistoryState(false, false);
    updateSelectedHistoryCount();
    return;
  }
  const allChecked = values.every(Boolean);
  const someChecked = values.some(Boolean);
  setSelectAllHistoryState(allChecked, someChecked && !allChecked);
  updateSelectedHistoryCount();
}

function getSelectAllHistoryInputs() {
  return Array.from(document.querySelectorAll("#selectAllHistory, #selectAllHistoryToolbar"));
}

function setSelectAllHistoryState(checked, indeterminate) {
  getSelectAllHistoryInputs().forEach((input) => {
    input.checked = checked;
    input.indeterminate = indeterminate;
  });
}

function setHistoryBatchMode(enabled) {
  state.historyBatchMode = Boolean(enabled);
  if (!state.historyBatchMode) {
    document.querySelectorAll(".history-select").forEach((checkbox) => {
      checkbox.checked = false;
    });
    setSelectAllHistoryState(false, false);
  }
  syncHistoryBatchMode();
  updateSelectedHistoryCount();
}

function syncHistoryBatchMode() {
  const historyView = document.getElementById("historyView");
  const batchActions = document.getElementById("historyBatchActions");
  const toggleButton = document.getElementById("toggleHistoryBatchBtn");
  historyView?.classList.toggle("history-batch-mode", state.historyBatchMode);
  batchActions?.classList.toggle("hidden", !state.historyBatchMode);
  toggleButton?.classList.toggle("hidden", state.historyBatchMode);
  updateSelectedHistoryCount();
}

function selectedHistoryIds() {
  return Array.from(new Set(Array.from(document.querySelectorAll(".history-select:checked")).map((item) => item.value)));
}

function updateSelectedHistoryCount() {
  const count = selectedHistoryIds().length;
  const countText = document.getElementById("historySelectedCount");
  const deleteButton = document.getElementById("deleteSelectedHistoryBtn");
  if (countText) countText.textContent = `已选择 ${count} 项`;
  if (deleteButton) deleteButton.disabled = state.historyBatchMode && count === 0;
}

async function deleteSelectedHistory() {
  const ids = selectedHistoryIds();
  if (!ids.length) {
    alert("请先勾选要删除的分析记录。");
    return;
  }
  const confirmed = window.confirm(`确定删除选中的 ${ids.length} 条分析记录吗？`);
  if (!confirmed) return;
  try {
    await api("/api/analyses/batch-delete", { method: "POST", body: { ids } });
    if (state.current && ids.includes(state.current.id)) {
      state.current = null;
      showView("history");
    }
    await loadHistory();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteHistoryRecord(row) {
  const confirmed = window.confirm(`确定删除这条分析记录吗？\n\n${row.title}`);
  if (!confirmed) return;
  try {
    await api(`/api/analyses/${row.id}`, { method: "DELETE" });
    if (state.current?.id === row.id) {
      state.current = null;
      showView("history");
    }
    await loadHistory();
  } catch (error) {
    alert(error.message);
  }
}

async function renameHistoryRecord(row) {
  const currentTitle = row.title || "未命名分析";
  const nextTitle = window.prompt("请输入新的分析标题", currentTitle);
  if (nextTitle == null) return;
  const title = nextTitle.trim();
  if (!title || title === currentTitle) return;
  try {
    const record = await api(`/api/analyses/${row.id}`);
    const payload = {
      title,
      call_type: record.call_type || "",
      customer_name: record.customer_name || "",
      sales_name: record.sales_name || "",
      business_message: record.business_message || "",
      product_message: record.product_message || "",
      business_result: record.business_result || {},
      product_result: record.product_result || {},
    };
    const updated = await api(`/api/analyses/${row.id}`, { method: "PUT", body: payload });
    if (state.current?.id === row.id) setCurrent(updated);
    await loadHistory();
  } catch (error) {
    alert(error.message);
  }
}

async function loadDailySummary() {
  const date = document.getElementById("summaryDate").value || todayDate();
  setMessage("summaryMessage", "正在读取汇总。");
  try {
    const data = await api(`/api/summaries?summary_date=${encodeURIComponent(date)}`);
    renderDailySummary(data.summary, data.record_count);
    setMessage("summaryMessage", data.summary ? "已读取已保存汇总。" : "这一天还没有汇总，可点击生成。");
  } catch (error) {
    setMessage("summaryMessage", error.message);
  }
}

async function generateDailySummary() {
  const button = document.getElementById("generateSummaryBtn");
  const date = document.getElementById("summaryDate").value || todayDate();
  button.disabled = true;
  setMessage("summaryMessage", "正在调用 GPT 生成今日汇总。");
  try {
    const summary = await api("/api/summaries/generate", {
      method: "POST",
      body: { summary_date: date },
    });
    renderDailySummary(summary, summary.record_count);
    setMessage("summaryMessage", "汇总已生成，可编辑后保存并发送。");
  } catch (error) {
    setMessage("summaryMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function saveDailySummary() {
  if (!state.currentSummary) {
    setMessage("summaryMessage", "请先生成汇总。");
    return;
  }
  const payload = {
    business_summary: document.getElementById("businessSummaryText").value.trim(),
    product_summary: document.getElementById("productSummaryText").value.trim(),
  };
  setMessage("summaryMessage", "正在保存汇总。");
  try {
    const summary = await api(`/api/summaries/${state.currentSummary.id}`, { method: "PUT", body: payload });
    renderDailySummary(summary, summary.record_count);
    setMessage("summaryMessage", "汇总已保存。");
  } catch (error) {
    setMessage("summaryMessage", error.message);
  }
}

async function sendDailySummary(channel) {
  if (!state.currentSummary) {
    setMessage("summaryMessage", "请先生成汇总。");
    return;
  }
  await saveDailySummary();
  const button = document.getElementById(channel === "business" ? "sendSummaryBusinessBtn" : "sendSummaryProductBtn");
  button.disabled = true;
  setMessage("summaryMessage", "正在发送钉钉群。");
  try {
    await api(`/api/summaries/${state.currentSummary.id}/send/${channel}`, { method: "POST" });
    const data = await api(`/api/summaries?summary_date=${encodeURIComponent(state.currentSummary.summary_date)}`);
    renderDailySummary(data.summary, data.record_count);
    setMessage("summaryMessage", "钉钉发送成功。");
  } catch (error) {
    setMessage("summaryMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

function renderDailySummary(summary, recordCount = 0) {
  state.currentSummary = summary || null;
  document.getElementById("summaryRecordCount").textContent = recordCount || summary?.record_count || 0;
  document.getElementById("summaryBusinessStatus").textContent = summary?.business_sent_status || "未生成";
  document.getElementById("summaryProductStatus").textContent = summary?.product_sent_status || "未生成";
  document.getElementById("businessSummaryText").value = summary?.business_summary || "";
  document.getElementById("productSummaryText").value = summary?.product_summary || "";
}

function setCurrent(record) {
  state.current = record;
  document.getElementById("backToHistoryBtn").classList.toggle("hidden", state.historyReturnId !== record.id);
  document.getElementById("resultTitle").textContent = record.title;
  const sourceLabel = record.source_transcription_id
    ? `来源：录音转写 / ${record.source_filename || "未命名录音"}`
    : record.source_filename
      ? `来源：文件 / ${record.source_filename}`
      : "";
  document.getElementById("resultMeta").textContent = [
    sourceLabel,
    record.customer_name && `客户：${record.customer_name}`,
    record.sales_name && `销售：${record.sales_name}`,
    record.call_type && `通话类型：${record.call_type}`,
    `创建：${record.created_at}`,
    `发送：${record.business_sent_status}/${record.product_sent_status}`,
  ].filter(Boolean).join(" · ");
  document.getElementById("metaTitle").value = record.title || "";
  document.getElementById("metaCallType").value = record.call_type || "";
  document.getElementById("metaCustomer").value = record.customer_name || "";
  document.getElementById("metaSales").value = record.sales_name || "";
  document.getElementById("rawText").value = record.raw_text || "";
  renderSummary(record.business_result);
  renderMessageEditor("businessPanel", "businessMessageText", record.business_message || "");
  renderMessageEditor("productPanel", "productMessageText", record.product_message || "");
  showTab(state.activeTab);
}

function renderMessageEditor(targetId, textareaId, value) {
  const target = document.getElementById(targetId);
  target.innerHTML = "";
  const textarea = document.createElement("textarea");
  textarea.id = textareaId;
  textarea.className = "message-editor";
  textarea.value = value || "";
  target.appendChild(textarea);
}

function renderSummary(business) {
  const pc = business.project_conclusion || {};
  setSelectValue("sumOpportunityInput", pc.business_opportunity || "");
  setSelectValue("sumLeadInput", pc.lead_level || "");
  setSelectValue("sumStageInput", pc.sales_stage || "");
  setSelectValue("sumFitInput", pc.product_fit || "");
  setSelectValue("sumConfidenceInput", pc.confidence || "");
}

function setSelectValue(id, value) {
  const select = document.getElementById(id);
  if (!select) return;
  const text = String(value || "").trim();
  const hasOption = Array.from(select.options).some((option) => option.value === text);
  if (text && !hasOption) {
    select.appendChild(new Option(text, text));
  }
  select.value = text;
}

function renderEditor(targetId, root, data) {
  const target = document.getElementById(targetId);
  target.innerHTML = "";
  for (const section of schemas[root]) {
    const block = document.createElement("section");
    block.className = "section";
    block.innerHTML = `<h3>${escapeHtml(section.title)}</h3>`;
    if (section.type === "evidence") {
      block.appendChild(renderEvidence(root, section.path, getPath(data, section.path) || []));
    } else if (section.type === "verify") {
      block.appendChild(renderVerify(root, section.path, getPath(data, section.path) || []));
    } else {
      block.appendChild(renderFields(root, section.path, getPath(data, section.path) || {}, section.fields));
    }
    target.appendChild(block);
  }
}

function renderFields(root, path, obj, fields) {
  const wrap = document.createElement("div");
  wrap.className = "field-grid";
  for (const field of fields) {
    const config = typeof field === "string" ? { key: field } : field;
    if (config.type === "array") {
      const item = document.createElement("label");
      item.className = "wide";
      item.innerHTML = `<span>${escapeHtml(config.label || fieldLabels[config.key] || config.key)}</span>`;
      item.appendChild(renderArray(root, `${path}.${config.key}`, obj[config.key] || [], config.max || 5));
      wrap.appendChild(item);
      continue;
    }
    if (config.type === "risk") {
      const item = document.createElement("label");
      item.className = "wide";
      item.innerHTML = `<span>${escapeHtml(config.label)}</span>`;
      item.appendChild(renderRisk(root, `${path}.${config.key}`, obj[config.key] || [], config.max || 3));
      wrap.appendChild(item);
      continue;
    }
    const label = document.createElement("label");
    if (["next_action", "reason", "verification_method", "customer_quote"].includes(config.key)) {
      label.className = "wide";
    }
    label.innerHTML = `<span>${escapeHtml(config.label || fieldLabels[config.key] || config.key)}</span>`;
    const input = document.createElement(config.type === "boolean" ? "input" : "textarea");
    if (config.type === "boolean") {
      input.type = "checkbox";
      input.checked = Boolean(obj[config.key]);
    } else {
      input.value = obj[config.key] || "";
    }
    input.dataset.path = `${root}.${path}.${config.key}`;
    label.appendChild(input);
    wrap.appendChild(label);
  }
  return wrap;
}

function renderArray(root, path, values, max) {
  const wrap = document.createElement("div");
  wrap.className = "array-list";
  for (let index = 0; index < max; index += 1) {
    const row = document.createElement("div");
    row.className = "array-row";
    row.innerHTML = `<span>${index + 1}</span>`;
    const textarea = document.createElement("textarea");
    textarea.value = values[index] || "";
    textarea.dataset.path = `${root}.${path}.${index}`;
    row.appendChild(textarea);
    wrap.appendChild(row);
  }
  return wrap;
}

function renderEvidence(root, path, values) {
  const wrap = document.createElement("div");
  for (let index = 0; index < 6; index += 1) {
    const item = values[index] || {};
    const row = document.createElement("div");
    row.className = "evidence-row";
    row.innerHTML = `
      <label><span>原话 ${index + 1}</span><textarea data-path="${root}.${path}.${index}.quote">${escapeHtml(item.quote || "")}</textarea></label>
      <label><span>能够确认的事实 ${index + 1}</span><textarea data-path="${root}.${path}.${index}.confirmed_fact">${escapeHtml(item.confirmed_fact || "")}</textarea></label>
    `;
    wrap.appendChild(row);
  }
  return wrap;
}

function renderVerify(root, path, values) {
  const wrap = document.createElement("div");
  for (let index = 0; index < 3; index += 1) {
    const item = values[index] || {};
    const row = document.createElement("div");
    row.className = "field-grid section";
    for (const key of ["question", "need_to_confirm", "why_important", "suggested_question"]) {
      const label = document.createElement("label");
      label.className = key === "suggested_question" ? "wide" : "";
      label.innerHTML = `<span>${escapeHtml(verifyLabel(key, index))}</span>`;
      const textarea = document.createElement("textarea");
      textarea.value = item[key] || "";
      textarea.dataset.path = `${root}.${path}.${index}.${key}`;
      label.appendChild(textarea);
      row.appendChild(label);
    }
    wrap.appendChild(row);
  }
  return wrap;
}

function renderRisk(root, path, values, max) {
  const wrap = document.createElement("div");
  for (let index = 0; index < max; index += 1) {
    const item = values[index] || {};
    const row = document.createElement("div");
    row.className = "field-grid section";
    for (const key of ["customer_question_or_node", "sales_response", "problem", "better_response"]) {
      const label = document.createElement("label");
      label.innerHTML = `<span>${escapeHtml(riskLabel(key, index))}</span>`;
      const textarea = document.createElement("textarea");
      textarea.value = item[key] || "";
      textarea.dataset.path = `${root}.${path}.${index}.${key}`;
      label.appendChild(textarea);
      row.appendChild(label);
    }
    wrap.appendChild(row);
  }
  return wrap;
}

async function saveAnalysis() {
  if (!state.current) return;
  const payload = collectEditorData();
  setMessage("resultMessage", "正在保存修改。");
  try {
    const record = await api(`/api/analyses/${state.current.id}`, { method: "PUT", body: payload });
    setCurrent(record);
    setMessage("resultMessage", "已保存。");
    loadHistory();
  } catch (error) {
    setMessage("resultMessage", error.message);
  }
}

async function refreshMeta() {
  if (!state.current) return;
  const button = document.getElementById("refreshMetaBtn");
  button.disabled = true;
  setMessage("resultMessage", "正在根据原文重新识别标题、客户和销售。");
  try {
    const record = await api(`/api/analyses/${state.current.id}/refresh-meta`, { method: "POST" });
    setCurrent(record);
    setMessage("resultMessage", "已重新识别信息。");
    loadHistory();
  } catch (error) {
    setMessage("resultMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function reanalyzeCurrent() {
  if (!state.current) return;
  const button = document.getElementById("reanalyzeBtn");
  button.disabled = true;
  setMessage("resultMessage", "正在重新调用 GPT 分析当前原文。");
  try {
    const record = await api(`/api/analyses/${state.current.id}/reanalyze`, { method: "POST" });
    setCurrent(record);
    setMessage("resultMessage", "已重新分析。");
    loadHistory();
  } catch (error) {
    setMessage("resultMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

async function sendAnalysis(channel) {
  if (!state.current) return;
  await saveAnalysis();
  const button = document.getElementById(channel === "business" ? "sendBusinessBtn" : "sendProductBtn");
  button.disabled = true;
  setMessage("resultMessage", "正在发送钉钉群。");
  try {
    await api(`/api/analyses/${state.current.id}/send/${channel}`, { method: "POST" });
    const record = await api(`/api/analyses/${state.current.id}`);
    setCurrent(record);
    setMessage("resultMessage", "钉钉发送成功。");
    loadHistory();
  } catch (error) {
    setMessage("resultMessage", error.message);
  } finally {
    button.disabled = false;
  }
}

function collectEditorData() {
  const business = structuredClone(state.current.business_result || {});
  const product = structuredClone(state.current.product_result || {});
  document.querySelectorAll("#businessPanel [data-path], #productPanel [data-path]").forEach((input) => {
    const [root, ...segments] = input.dataset.path.split(".");
    const target = root === "business" ? business : product;
    const value = input.type === "checkbox" ? input.checked : input.value.trim();
    setPath(target, segments, value);
  });
  applySummaryInputs(business);
  cleanupArrays(business);
  cleanupArrays(product);
  return {
    title: document.getElementById("metaTitle").value.trim(),
    call_type: document.getElementById("metaCallType").value.trim(),
    customer_name: document.getElementById("metaCustomer").value.trim(),
    sales_name: document.getElementById("metaSales").value.trim(),
    business_message: document.getElementById("businessMessageText")?.value.trim() || "",
    product_message: document.getElementById("productMessageText")?.value.trim() || "",
    business_result: business,
    product_result: product,
  };
}

function applySummaryInputs(business) {
  if (!business.project_conclusion) business.project_conclusion = {};
  const pc = business.project_conclusion;
  pc.business_opportunity = document.getElementById("sumOpportunityInput").value.trim();
  pc.lead_level = document.getElementById("sumLeadInput").value.trim();
  pc.sales_stage = document.getElementById("sumStageInput").value.trim();
  pc.product_fit = document.getElementById("sumFitInput").value.trim();
  pc.confidence = document.getElementById("sumConfidenceInput").value.trim();
}

function cleanupArrays(value) {
  if (Array.isArray(value)) {
    for (let index = value.length - 1; index >= 0; index -= 1) {
      cleanupArrays(value[index]);
      if (value[index] === "" || isEmptyObject(value[index])) value.splice(index, 1);
    }
    return;
  }
  if (value && typeof value === "object") {
    Object.values(value).forEach(cleanupArrays);
  }
}

function isEmptyObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) && Object.values(value).every((item) => item === "" || item == null);
}

function getPath(obj, path) {
  return path.split(".").reduce((acc, key) => acc && acc[key], obj);
}

function setPath(obj, segments, value) {
  let cursor = obj;
  for (let index = 0; index < segments.length - 1; index += 1) {
    const key = segments[index];
    const nextKey = segments[index + 1];
    if (cursor[key] == null) cursor[key] = /^\d+$/.test(nextKey) ? [] : {};
    cursor = cursor[key];
  }
  cursor[segments[segments.length - 1]] = value;
}

function verifyLabel(key, index) {
  const labels = {
    question: `问题 ${index + 1}`,
    need_to_confirm: "需要确认",
    why_important: "为什么重要",
    suggested_question: "建议销售怎么问",
  };
  return labels[key] || key;
}

function riskLabel(key, index) {
  const labels = {
    customer_question_or_node: `客户问题或关键节点 ${index + 1}`,
    sales_response: "销售实际回应",
    problem: "存在的问题",
    better_response: "更合理的回应",
  };
  return labels[key] || key;
}

async function api(url, options = {}) {
  const init = { method: options.method || "GET", headers: {} };
  if (options.body) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(options.body);
  }
  const response = await fetch(url, init);
  const text = await response.text();
  const data = text ? JSON.parse(text) : {};
  if (!response.ok) {
    throw new Error(data.detail || "请求失败");
  }
  return data;
}

function setMessage(id, text) {
  document.getElementById(id).textContent = text || "";
}

function todayDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", () => {
  setupUploadZone();
  setupTranscriptionUploadZone();
  updateTranscriptionButtons();
});

function setupUploadZone() {
  const input = document.getElementById("batchFiles");
  const zone = document.getElementById("dropZone");
  if (!input || !zone) return;

  zone.addEventListener("click", () => input.click());
  input.addEventListener("change", () => updateSelectedFiles(input.files));

  for (const eventName of ["dragenter", "dragover"]) {
    zone.addEventListener(eventName, (event) => {
      event.preventDefault();
      zone.classList.add("dragover");
    });
  }

  for (const eventName of ["dragleave", "drop"]) {
    zone.addEventListener(eventName, (event) => {
      event.preventDefault();
      zone.classList.remove("dragover");
    });
  }

  zone.addEventListener("drop", (event) => {
    const files = event.dataTransfer?.files;
    if (!files || !files.length) return;
    input.files = files;
    updateSelectedFiles(files);
  });
}

function setupTranscriptionUploadZone() {
  const input = document.getElementById("transcriptionFiles");
  const zone = document.getElementById("transcriptionDropZone");
  if (!input || !zone) return;

  zone.addEventListener("click", () => input.click());
  input.addEventListener("change", () => updateSelectedTranscriptionFiles(input.files));

  for (const eventName of ["dragenter", "dragover"]) {
    zone.addEventListener(eventName, (event) => {
      event.preventDefault();
      zone.classList.add("dragover");
    });
  }

  for (const eventName of ["dragleave", "drop"]) {
    zone.addEventListener(eventName, (event) => {
      event.preventDefault();
      zone.classList.remove("dragover");
    });
  }

  zone.addEventListener("drop", (event) => {
    const files = event.dataTransfer?.files;
    if (!files || !files.length) return;
    input.files = files;
    updateSelectedTranscriptionFiles(files);
  });
}

function updateSelectedTranscriptionFiles(files) {
  const items = Array.from(files || []);
  const label = document.getElementById("selectedTranscriptionFilesText");
  if (!label) return;
  if (!items.length) {
    label.textContent = "未选择录音";
    return;
  }
  const names = items.slice(0, 3).map((file) => file.name).join("、");
  label.textContent = items.length > 3 ? `已选择 ${items.length} 个录音：${names} 等` : `已选择 ${items.length} 个录音：${names}`;
}

function updateSelectedFiles(files) {
  const items = Array.from(files || []);
  const label = document.getElementById("selectedFilesText");
  if (!label) return;
  if (!items.length) {
    label.textContent = "未选择文件";
    return;
  }
  const names = items.slice(0, 3).map((file) => file.name).join("、");
  label.textContent = items.length > 3 ? `已选择 ${items.length} 个文件：${names} 等` : `已选择 ${items.length} 个文件：${names}`;
}

async function analyzeFiles() {
  const input = document.getElementById("batchFiles");
  const files = Array.from(input.files || []);
  const button = document.getElementById("analyzeFilesBtn");
  const singleButton = document.getElementById("analyzeBtn");
  const progress = document.getElementById("batchProgress");

  if (!files.length) {
    setMessage("createMessage", "请先选择或拖入要分析的文件。");
    return;
  }
  if (files.length > 20) {
    setMessage("createMessage", "一次最多建议分析 20 个文件，请分批处理。");
    return;
  }

  progress.innerHTML = "";
  button.disabled = true;
  singleButton.disabled = true;
  setMessage("createMessage", `开始解析 ${files.length} 个文件。`);

  const rowMap = new Map();
  for (const file of files) {
    rowMap.set(file.name, renderBatchRow(progress, file.name, "等待解析"));
  }

  let extracted = [];
  try {
    extracted = await extractFiles(files);
  } catch (error) {
    setMessage("createMessage", error.message);
    button.disabled = false;
    singleButton.disabled = false;
    return;
  }

  let lastRecord = null;
  let successCount = 0;
  setMessage("createMessage", `开始批量分析 ${extracted.length} 个文件。`);

  for (let index = 0; index < extracted.length; index += 1) {
    const file = extracted[index];
    const row = rowMap.get(file.name) || renderBatchRow(progress, file.name, "等待分析");
    try {
      if (file.error) {
        throw new Error(file.error);
      }
      const text = String(file.text || "");
      if (text.trim().length < 30) {
        throw new Error("文本内容太短，无法分析");
      }
      updateBatchRow(row, `GPT 分析中 ${index + 1}/${extracted.length}`);
      const record = await api("/api/analyses", {
        method: "POST",
        body: { raw_text: text, source_filename: file.name },
      });
      lastRecord = record;
      successCount += 1;
      updateBatchRow(row, `完成：${record.title}`, "done");
    } catch (error) {
      updateBatchRow(row, error.message, "failed");
    }
  }

  await loadHistory();
  if (lastRecord) {
    setCurrent(lastRecord);
    showView("result");
  }
  setMessage("createMessage", `批量分析完成：成功 ${successCount} 个，失败 ${extracted.length - successCount} 个。`);
  button.disabled = false;
  singleButton.disabled = false;
}

async function extractFiles(files) {
  const form = new FormData();
  for (const file of files) {
    form.append("files", file, file.name);
  }
  const response = await fetch("/api/extract-files", {
    method: "POST",
    body: form,
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "文件解析失败");
  }
  return data.files || [];
}
