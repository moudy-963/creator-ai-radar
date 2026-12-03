import { TOOLS, COMPARISONS } from "./data/tools.js";
import { FALLBACK_NEWS } from "./data/news-fallback.js";

const state = {
  search: "",
  category: "All",
  pricing: "all",
  sort: "popularity",
  activeComparison: COMPARISONS[0].id
};

const CATEGORIES = [
  "All",
  "Video Generation",
  "Voice & Dubbing",
  "Shorts & Clips",
  "Captions & Editing",
  "AI Avatars",
  "YouTube Growth"
];

// DOM Elements
const featuredGrid = document.getElementById("featuredGrid");
const categoryPills = document.getElementById("categoryPills");
const toolsGrid = document.getElementById("toolsGrid");
const resultsCounter = document.getElementById("resultsCounter");
const emptyState = document.getElementById("emptyState");
const heroSearchInput = document.getElementById("heroSearchInput");
const heroSearchBtn = document.getElementById("heroSearchBtn");
const pricingFilter = document.getElementById("pricingFilter");
const sortSelect = document.getElementById("sortSelect");
const resetFiltersBtn = document.getElementById("resetFiltersBtn");
const comparisonTabs = document.getElementById("comparisonTabs");
const comparisonStage = document.getElementById("comparisonStage");
const newsGrid = document.getElementById("newsGrid");

// Modals
const toolModalBackdrop = document.getElementById("toolModalBackdrop");
const toolModalBody = document.getElementById("toolModalBody");
const closeToolModalBtn = document.getElementById("closeToolModalBtn");

const sponsorModalBackdrop = document.getElementById("sponsorModalBackdrop");
const closeSponsorModalBtn = document.getElementById("closeSponsorModalBtn");
const sponsorForm = document.getElementById("sponsorForm");
const sponsorFeedback = document.getElementById("sponsorFeedback");

// Newsletter
const newsletterForm = document.getElementById("newsletterForm");
const newsletterEmail = document.getElementById("newsletterEmail");
const newsletterFeedback = document.getElementById("newsletterFeedback");

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderFeatured() {
  const featuredTools = TOOLS.filter((t) => t.featured);
  featuredGrid.innerHTML = featuredTools
    .map(
      (tool) => `
      <article class="featured-card">
        <div class="featured-top">
          <div class="tool-avatar" style="background: linear-gradient(135deg, ${tool.accent}, #1e1b4b);">
            ${escapeHtml(tool.initials)}
          </div>
          <span class="pill-badge ${tool.badge === "Best ROI" ? "pill-badge-emerald" : ""}">
            ${escapeHtml(tool.badge)}
          </span>
        </div>
        <h3>${escapeHtml(tool.name)}</h3>
        <p class="tool-tagline">${escapeHtml(tool.tagline)}</p>
        <div class="tool-meta-row">
          <span class="rating-chip">&#9733; ${tool.rating.toFixed(1)}</span>
          <span class="price-chip">${escapeHtml(tool.priceLabel)}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-secondary btn-sm" data-open-tool="${tool.id}" type="button">Details</button>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(tool.affiliateUrl)}" target="_blank" rel="noopener sponsored">
            Try Free &nearr;
          </a>
        </div>
      </article>
    `
    )
    .join("");
}

function renderCategoryPills() {
  categoryPills.innerHTML = CATEGORIES.map(
    (cat) => `
    <button
      class="cat-pill ${state.category === cat ? "active" : ""}"
      data-category="${escapeHtml(cat)}"
      role="tab"
      aria-selected="${state.category === cat}"
      type="button"
    >
      ${escapeHtml(cat)}
    </button>
  `
  ).join("");
}

function getFilteredTools() {
  const q = state.search.trim().toLowerCase();

  let list = TOOLS.filter((tool) => {
    const matchesCat = state.category === "All" || tool.category === state.category;
    const matchesPricing = state.pricing === "all" || tool.pricingType === state.pricing;
    const matchesSearch =
      !q ||
      tool.name.toLowerCase().includes(q) ||
      tool.tagline.toLowerCase().includes(q) ||
      tool.category.toLowerCase().includes(q) ||
      tool.bestFor.toLowerCase().includes(q);
    return matchesCat && matchesPricing && matchesSearch;
  });

  if (state.sort === "rating") {
    list = [...list].sort((a, b) => b.rating - a.rating || b.popularity - a.popularity);
  } else if (state.sort === "price-asc") {
    list = [...list].sort((a, b) => a.priceValue - b.priceValue);
  } else {
    list = [...list].sort((a, b) => b.popularity - a.popularity);
  }

  return list;
}

function renderDirectory() {
  const list = getFilteredTools();
  resultsCounter.textContent = `Showing ${list.length} of ${TOOLS.length} tools`;

  if (list.length === 0) {
    toolsGrid.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  toolsGrid.innerHTML = list
    .map(
      (tool) => `
      <article class="tool-card">
        <div class="tool-card-head">
          <div class="tool-avatar" style="background: linear-gradient(135deg, ${tool.accent}, #0f172a);">
            ${escapeHtml(tool.initials)}
          </div>
          <div>
            <h3>${escapeHtml(tool.name)}</h3>
            <span class="tool-cat-label">${escapeHtml(tool.category)}</span>
          </div>
        </div>
        <p class="tool-tagline">${escapeHtml(tool.tagline)}</p>
        <div class="tool-best-for">
          <strong>Best for:</strong> ${escapeHtml(tool.bestFor)}
        </div>
        <div class="tool-meta-row">
          <span class="rating-chip">&#9733; ${tool.rating.toFixed(1)}</span>
          <span class="price-chip">${escapeHtml(tool.priceLabel)}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-secondary btn-sm" data-open-tool="${tool.id}" type="button">Review</button>
          <a class="btn btn-primary btn-sm" href="${escapeHtml(tool.affiliateUrl)}" target="_blank" rel="noopener sponsored">
            Visit Tool &nearr;
          </a>
        </div>
      </article>
    `
    )
    .join("");
}

function renderComparisons() {
  comparisonTabs.innerHTML = COMPARISONS.map(
    (c) => `
    <button
      class="comp-tab ${state.activeComparison === c.id ? "active" : ""}"
      data-comp-id="${c.id}"
      role="tab"
      aria-selected="${state.activeComparison === c.id}"
      type="button"
    >
      ${escapeHtml(c.tabLabel)}
    </button>
  `
  ).join("");

  const current = COMPARISONS.find((c) => c.id === state.activeComparison) || COMPARISONS[0];
  comparisonStage.innerHTML = `
    <div class="comp-head">
      <h3>${escapeHtml(current.title)}</h3>
      <p>${escapeHtml(current.subtitle)}</p>
    </div>
    <div class="comp-columns">
      ${[current.left, current.right]
        .map(
          (side) => `
        <div class="comp-col ${side.winner ? "winner" : ""}">
          <div class="comp-col-header">
            <h4>${escapeHtml(side.name)}</h4>
            ${side.winner ? '<span class="pill-badge pill-badge-emerald">Winner</span>' : '<span class="pill-badge">Runner-Up</span>'}
          </div>
          <div class="comp-row">
            <strong>Pricing</strong>
            <span>${escapeHtml(side.price)}</span>
          </div>
          <div class="comp-row">
            <strong>Best For</strong>
            <span>${escapeHtml(side.bestFor)}</span>
          </div>
          <div class="comp-row">
            <strong>Standout Edge</strong>
            <span>${escapeHtml(side.standout)}</span>
          </div>
          <a class="btn ${side.winner ? "btn-primary" : "btn-secondary"} btn-full" href="${escapeHtml(side.url)}" target="_blank" rel="noopener sponsored">
            ${escapeHtml(side.ctaText)} &nearr;
          </a>
        </div>
      `
        )
        .join("")}
    </div>
    <div class="comp-verdict">
      <strong>CreatorAIRadar Verdict:</strong> ${escapeHtml(current.verdict)}
    </div>
  `;
}

async function loadAndRenderNews() {
  let newsItems = FALLBACK_NEWS;
  try {
    const res = await fetch("./data/news.json", { cache: "no-store" });
    if (res.ok) {
      const parsed = await res.json();
      if (Array.isArray(parsed) && parsed.length > 0) {
        newsItems = parsed;
      }
    }
  } catch {
    // Fallback is used automatically when opened directly via file://
  }

  newsGrid.innerHTML = newsItems
    .map(
      (item) => `
      <article class="news-card">
        <div class="news-meta">
          <span class="pill-badge">${escapeHtml(item.category)}</span>
          <time datetime="${escapeHtml(item.date)}">${escapeHtml(item.date)}</time>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p class="news-summary">${escapeHtml(item.summary)}</p>
        <ul class="news-bullets">
          ${(item.whyItMatters || []).map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
        </ul>
        <div class="news-footer">
          <span class="news-source">Source: ${escapeHtml(item.source)}</span>
          <a class="news-link" href="${escapeHtml(item.sourceUrl)}" target="_blank" rel="noopener">
            Read Source &nearr;
          </a>
        </div>
      </article>
    `
    )
    .join("");
}

function openToolModal(toolId) {
  const tool = TOOLS.find((t) => t.id === toolId);
  if (!tool) return;

  toolModalBody.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px;">
      <div class="tool-avatar" style="background: linear-gradient(135deg, ${tool.accent}, #0f172a);">
        ${escapeHtml(tool.initials)}
      </div>
      <div>
        <span class="section-kicker" style="margin-bottom:2px;">${escapeHtml(tool.category)}</span>
        <h3 class="modal-title" id="modalToolTitle" style="margin:0;">${escapeHtml(tool.name)}</h3>
      </div>
    </div>
    <p class="modal-sub">${escapeHtml(tool.tagline)}</p>
    <div class="tool-meta-row">
      <span class="rating-chip">&#9733; ${tool.rating.toFixed(1)} / 5.0</span>
      <span class="price-chip">${escapeHtml(tool.priceLabel)}</span>
    </div>
    <div class="tool-best-for">
      <strong>Best for:</strong> ${escapeHtml(tool.bestFor)}
    </div>
    <div class="modal-pros-cons">
      <div class="modal-box pros">
        <h4>Pros</h4>
        <ul>${tool.pros.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
      </div>
      <div class="modal-box cons">
        <h4>Cons</h4>
        <ul>${tool.cons.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
      </div>
    </div>
    <p style="font-size:0.84rem;color:var(--text-muted);margin:0 0 18px;">
      <strong>Top Alternatives:</strong> ${escapeHtml(tool.alternatives.join(", "))}
    </p>
    <a class="btn btn-primary btn-full" href="${escapeHtml(tool.affiliateUrl)}" target="_blank" rel="noopener sponsored">
      Try ${escapeHtml(tool.name)} Free &nearr;
    </a>
  `;

  toolModalBackdrop.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModals() {
  toolModalBackdrop.classList.add("hidden");
  sponsorModalBackdrop.classList.add("hidden");
  document.body.style.overflow = "";
}

function openSponsorModal() {
  sponsorFeedback.classList.add("hidden");
  sponsorModalBackdrop.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

// Event Listeners
document.addEventListener("click", (e) => {
  const catBtn = e.target.closest("[data-category]");
  if (catBtn) {
    state.category = catBtn.dataset.category;
    renderCategoryPills();
    renderDirectory();
    return;
  }

  const quickTag = e.target.closest("[data-quick-cat]");
  if (quickTag) {
    state.category = quickTag.dataset.quickCat;
    renderCategoryPills();
    renderDirectory();
    document.getElementById("directory").scrollIntoView({ behavior: "smooth" });
    return;
  }

  const compBtn = e.target.closest("[data-comp-id]");
  if (compBtn) {
    state.activeComparison = compBtn.dataset.compId;
    renderComparisons();
    return;
  }

  const openToolBtn = e.target.closest("[data-open-tool]");
  if (openToolBtn) {
    openToolModal(openToolBtn.dataset.openTool);
  }
});

heroSearchInput.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderDirectory();
});

heroSearchBtn.addEventListener("click", () => {
  state.search = heroSearchInput.value;
  renderDirectory();
  document.getElementById("directory").scrollIntoView({ behavior: "smooth" });
});

pricingFilter.addEventListener("change", (e) => {
  state.pricing = e.target.value;
  renderDirectory();
});

sortSelect.addEventListener("change", (e) => {
  state.sort = e.target.value;
  renderDirectory();
});

resetFiltersBtn.addEventListener("click", () => {
  state.search = "";
  state.category = "All";
  state.pricing = "all";
  state.sort = "popularity";
  heroSearchInput.value = "";
  pricingFilter.value = "all";
  sortSelect.value = "popularity";
  renderCategoryPills();
  renderDirectory();
});

// Modal controls
closeToolModalBtn.addEventListener("click", closeModals);
closeSponsorModalBtn.addEventListener("click", closeModals);
toolModalBackdrop.addEventListener("click", (e) => {
  if (e.target === toolModalBackdrop) closeModals();
});
sponsorModalBackdrop.addEventListener("click", (e) => {
  if (e.target === sponsorModalBackdrop) closeModals();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModals();
});

["openSponsorTopBtn", "openSponsorNavBtn", "openSponsorBannerBtn"].forEach((id) => {
  document.getElementById(id)?.addEventListener("click", openSponsorModal);
});

sponsorForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sponsorFeedback.textContent = "Request received! We'll review your tool and email you within 24 hours.";
  sponsorFeedback.classList.remove("hidden");
  sponsorForm.reset();
});
const FORMSPREE_ENDPOINT = "https://formspree.io/f/xdeznkwz";

async function sendToFormspree(payload) {
  const res = await fetch(FORMSPREE_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload)
  });
  return res.ok;
}

sponsorForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const inputs = sponsorForm.querySelectorAll("input, select");
  try {
    await sendToFormspree({
      formType: "Sponsor / Tool Submission",
      toolName: inputs[0]?.value || "",
      websiteUrl: inputs[1]?.value || "",
      contactEmail: inputs[2]?.value || "",
      tier: inputs[3]?.value || ""
    });
  } catch {}
  sponsorFeedback.textContent = "Request received! We'll review your tool and email you within 24 hours.";
  sponsorFeedback.classList.remove("hidden");
  sponsorForm.reset();
});

newsletterForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = newsletterEmail.value.trim();
  if (!email) return;
  try {
    await sendToFormspree({ formType: "Weekly Digest Signup", email });
  } catch {}
  newsletterFeedback.textContent = `You're in! Watch ${email} every Tuesday for the top 3 AI creator tools.`;
  newsletterFeedback.classList.add("success");
  newsletterEmail.value = "";
});
// Init
document.getElementById("currentYear").textContent = new Date().getFullYear();
renderFeatured();
renderCategoryPills();
renderDirectory();
renderComparisons();
loadAndRenderNews();
