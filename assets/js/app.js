/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const GLOBAL_STORAGE_KEY = "madrasati-arabic-poetry-global-v1";
const TOPIC_STORAGE_PREFIX = "madrasati-arabic-poetry-topic-";

// List of all topics loaded from window.TOPICS
const TOPICS = window.TOPICS;

// Global Application State (Shared across topics)
let globalState = {
  currentScreen: "home", // "home", "topics", "practice", "results"
  activeTopicId: null,   // "topic-01", "topic-02", "topic-03"
  theme: "light"
};

// Topic-Specific State Template
const createDefaultTopicState = (topicId) => {
  const defaultExpanded = {};
  if (topicId) {
    defaultExpanded[`${topicId}-q-01`] = true; // First question expanded by default
  }
  return {
    currentIndex: 0,
    answers: {},
    shownAnswers: {},
    ratings: {},
    mastery: {},
    expandedCards: defaultExpanded,
    filter: "all"
  };
};

// Active Topic State
let activeTopicState = createDefaultTopicState(null);

// Get the actual active topic object from window.TOPICS
function getActiveTopic() {
  if (!globalState.activeTopicId) return null;
  return TOPICS.find(t => t.id === globalState.activeTopicId);
}

// Academic rating label mapping (0 to 10 scale)
function getAcademicLabel(score) {
  if (score === undefined || score === null) return "غير مقيّم";
  const num = parseInt(score);
  if (isNaN(num)) return "غير مقيّم";
  if (num === 0) return "بحاجة لتركيز أكبر وتأسيس كامل ❌";
  if (num <= 2) return "تحتاج جهد إضافي ومراجعة دقيقة ⚠️";
  if (num <= 4) return "مقبول — تحتاج سد بعض الثغرات 👍";
  if (num <= 6) return "جيد — أداء مرضي ومتماسك ✨";
  if (num <= 8) return "جيد جداً — اقتربت من الإتقان الكامل 🌟";
  if (num <= 9) return "ممتاز — فهم عميق ومتميز 🏆";
  return "أداء عبقري ودرجة كاملة! 👑";
}

// Load states from localStorage
function loadAllStates() {
  // 1. Load Global State
  const savedGlobal = localStorage.getItem(GLOBAL_STORAGE_KEY);
  if (savedGlobal) {
    try {
      globalState = { ...globalState, ...JSON.parse(savedGlobal) };
    } catch (e) {
      console.error("Error parsing global state:", e);
    }
  }

  // 2. Load Active Topic State if a topic is active
  if (globalState.activeTopicId) {
    loadTopicState(globalState.activeTopicId);
  }
}

// Load a specific topic's state from localStorage
function loadTopicState(topicId) {
  const savedTopic = localStorage.getItem(TOPIC_STORAGE_PREFIX + topicId);
  if (savedTopic) {
    try {
      activeTopicState = { ...createDefaultTopicState(topicId), ...JSON.parse(savedTopic) };
    } catch (e) {
      console.error(`Error parsing state for topic ${topicId}:`, e);
      activeTopicState = createDefaultTopicState(topicId);
    }
  } else {
    activeTopicState = createDefaultTopicState(topicId);
  }
}

// Save all states to localStorage
function saveAllStates() {
  localStorage.setItem(GLOBAL_STORAGE_KEY, JSON.stringify(globalState));
  if (globalState.activeTopicId) {
    localStorage.setItem(TOPIC_STORAGE_PREFIX + globalState.activeTopicId, JSON.stringify(activeTopicState));
  }
}

// Helper to calculate statistics for a specific topic
function getTopicStats(topic) {
  const topicStateKey = TOPIC_STORAGE_PREFIX + topic.id;
  const saved = localStorage.getItem(topicStateKey);
  let topicAnswers = {};
  let topicRatings = {};
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      topicAnswers = parsed.answers || {};
      topicRatings = parsed.ratings || {};
    } catch (e) {}
  }

  const answeredCount = Object.keys(topicAnswers).filter(qId => (topicAnswers[qId] || "").trim().length > 0).length;
  const ratedCount = Object.keys(topicRatings).filter(qId => topicRatings[qId] !== undefined).length;
  const totalQuestions = topic.questions.length;
  const solvedPercent = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;
  const ratedPercent = totalQuestions > 0 ? Math.round((ratedCount / totalQuestions) * 100) : 0;

  return {
    answeredCount,
    ratedCount,
    totalQuestions,
    solvedPercent,
    ratedPercent
  };
}

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
  loadAllStates();
  applyTheme();
  renderApp();
  setupGlobalEvents();
});

// Setup modal behaviors & general screen elements
function setupGlobalEvents() {
  // Theme Toggle Button
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
  }

  // Navigation Brand click behavior
  const brand = document.getElementById("nav-brand");
  if (brand) {
    brand.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo("home");
    });
  }

  // Modal actions
  const btnCancelReset = document.getElementById("modal-cancel");
  const btnConfirmReset = document.getElementById("modal-confirm");
  const resetModal = document.getElementById("reset-modal");

  if (btnCancelReset && resetModal) {
    btnCancelReset.addEventListener("click", () => {
      resetModal.style.display = "none";
    });
  }

  if (btnConfirmReset && resetModal) {
    btnConfirmReset.addEventListener("click", () => {
      resetModal.style.display = "none";
      performReset();
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === resetModal) {
      resetModal.style.display = "none";
    }
  });
}

// Switch Themes between Light & Dark modes
function applyTheme() {
  const html = document.documentElement;
  html.setAttribute("data-theme", globalState.theme);
  
  const themeIcon = document.getElementById("theme-icon");
  if (themeIcon) {
    if (globalState.theme === "dark") {
      themeIcon.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
      `;
    } else {
      themeIcon.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-moon"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
      `;
    }
  }
}

function toggleTheme() {
  globalState.theme = globalState.theme === "dark" ? "light" : "dark";
  applyTheme();
  saveAllStates();
}

// Routing Navigation
function navigateTo(screen) {
  globalState.currentScreen = screen;
  if (screen === "home") {
    globalState.activeTopicId = null;
  }
  saveAllStates();
  renderApp();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Multi-topic Navigation helper
function selectTopic(topicId) {
  globalState.activeTopicId = topicId;
  globalState.currentScreen = "practice";
  loadTopicState(topicId);
  saveAllStates();
  renderApp();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Reset operations
function performReset() {
  if (globalState.activeTopicId) {
    // Isolated Reset: resets only the currently active topic state
    activeTopicState = createDefaultTopicState(globalState.activeTopicId);
    saveAllStates();
    navigateTo("practice");
  } else {
    // If no active topic, reset all topic data and return to home
    TOPICS.forEach(topic => {
      localStorage.removeItem(TOPIC_STORAGE_PREFIX + topic.id);
    });
    globalState.activeTopicId = null;
    activeTopicState = createDefaultTopicState(null);
    navigateTo("home");
  }
}

function promptReset() {
  const resetModal = document.getElementById("reset-modal");
  if (resetModal) {
    // Add custom wording dynamically if on active topic
    const textNode = resetModal.querySelector(".modal-text");
    if (textNode) {
      if (globalState.activeTopicId) {
        const topic = getActiveTopic();
        textNode.textContent = `هل أنت متأكد من رغبتك في حذف جميع إجاباتك السابقة، التقييمات الذاتية، ومستويات تمكنك الخاصة بموضوع (${topic.title}) وبدء محاولة نظيفة من الصفر؟ ملاحظة: ستظل إحصائياتك في الموضوعات الأخرى محفوظة بالكامل ولا يمكن التراجع عن هذا الإجراء.`;
      } else {
        textNode.textContent = "هل أنت متأكد من رغبتك في حذف جميع إجاباتك السابقة، التقييمات الذاتية، ومستويات تمكنك عبر كافة الموضوعات والبدء من الصفر؟ لا يمكن التراجع عن هذا الإجراء.";
      }
    }
    resetModal.style.display = "flex";
  } else {
    if (confirm("هل أنت متأكد من رغبتك في حذف بيانات هذا الموضوع والبدء من جديد؟")) {
      performReset();
    }
  }
}

// Render Page Content
function renderApp() {
  const mainContent = document.getElementById("main-content");
  if (!mainContent) return;

  const navHomeBtn = document.getElementById("nav-home-btn");
  if (navHomeBtn) {
    if (globalState.currentScreen === "home") {
      navHomeBtn.style.display = "none";
    } else {
      navHomeBtn.style.display = "inline-flex";
      // Update its action to return cleanly depending on state
      navHomeBtn.onclick = () => {
        if (globalState.currentScreen === "practice" || globalState.currentScreen === "results") {
          navigateTo("topics");
        } else {
          navigateTo("home");
        }
      };
      // If returning to topic list, change text to "قائمة الموضوعات"
      if (globalState.currentScreen === "practice" || globalState.currentScreen === "results" || globalState.currentScreen === "topics") {
        navHomeBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-book-open"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
          الموضوعات
        `;
      } else {
        navHomeBtn.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-home"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          الرئيسية
        `;
      }
    }
  }

  mainContent.innerHTML = "";

  if (globalState.currentScreen === "home") {
    renderHomeScreen(mainContent);
  } else if (globalState.currentScreen === "topics") {
    renderTopicsScreen(mainContent);
  } else if (globalState.currentScreen === "practice") {
    renderPracticeScreen(mainContent);
  } else if (globalState.currentScreen === "results") {
    renderResultsScreen(mainContent);
  }
}

// 1. Home Screen
function renderHomeScreen(container) {
  // Calculate total across all topics
  let totalSolved = 0;
  let totalAll = 0;
  TOPICS.forEach(t => {
    const stats = getTopicStats(t);
    totalSolved += stats.answeredCount;
    totalAll += stats.totalQuestions;
  });

  const hasHistory = totalSolved > 0;

  const homeHTML = `
    <div class="home-screen" id="home-screen">
      <h1 class="home-title" style="font-size: 1.8rem; line-height: 1.4; max-width: 800px; margin: 0 auto;">الأسئلة الوزارية وأسئلة المناقشة: شعر القضية الفلسطينية، فدوى طوقان، محمود درويش</h1>
      <p class="home-subtitle" style="margin-top: 0.5rem;">تطبيق مدرسي — مراجعة شاملة لأسئلة المنهج والامتحانات الوزارية للصف السادس الإعدادي</p>
      
      <div class="home-steps-card">
        <h3 class="home-steps-title">آلية العمل في تطبيق مدرسي:</h3>
        <ul class="home-steps-list">
          <li>
            <span class="home-steps-num">١</span>
            <span>اختر الموضوع الدراسي المراد التدرب على أسئلته ومراجعته.</span>
          </li>
          <li>
            <span class="home-steps-num">٢</span>
            <span>اكتب جوابك الشخصي كاملاً وبمنتهى الأمانة العلمية في الحقل.</span>
          </li>
          <li>
            <span class="home-steps-num">٣</span>
            <span>اضغط على زر (أظهر الجواب النموذجي) لمقارنة جوابك بالمصدر الرسمي.</span>
          </li>
          <li>
            <span class="home-steps-num">٤</span>
            <span>قيّم إجابتك بموضوعية على الميزان الأكاديمي، وحدد مستوى تمكنك لمراجعة نقاط ضعفك.</span>
          </li>
        </ul>
      </div>

      <div class="home-stats-preview">
        يحتوي هذا التدريب المنهجي على ${TOPICS.length} موضوعات أساسية مأخوذة من المنهج بـ ${totalAll} سؤالاً وزارياً ومناقشة.
        ${hasHistory ? `<br><span style="color:var(--color-primary);">لقد قطعت شوطاً وأجبت على ${totalSolved} من أصل ${totalAll} سؤالاً عبر الموضوعات.</span>` : ""}
      </div>

      <div class="home-actions">
        ${hasHistory ? `
          <button class="btn btn-primary" id="btn-continue">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-play"><polygon points="6 3 20 12 6 21 6 3"/></svg>
            متابعة التدريب والموضوعات
          </button>
          <button class="btn btn-secondary" id="btn-new-attempt">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-rotate-ccw"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            إعادة تعيين وبدء من الصفر
          </button>
        ` : `
          <button class="btn btn-primary" id="btn-start">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-graduation-cap"><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M6 18.8 6 12"/><path d="M18 12v6.8a2 2 0 0 1-1.332 1.888L12 22"/></svg>
            ابدأ التدريب الآن
          </button>
        `}
      </div>
    </div>
  `;

  container.innerHTML = homeHTML;

  const btnStart = document.getElementById("btn-start");
  const btnContinue = document.getElementById("btn-continue");
  const btnNewAttempt = document.getElementById("btn-new-attempt");

  if (btnStart) {
    btnStart.addEventListener("click", () => navigateTo("topics"));
  }
  if (btnContinue) {
    btnContinue.addEventListener("click", () => navigateTo("topics"));
  }
  if (btnNewAttempt) {
    btnNewAttempt.addEventListener("click", () => promptReset());
  }
}

// 2. Topics Selection Screen (Required Multi-Topic Curriculum layout)
function renderTopicsScreen(container) {
  const topicsHTML = `
    <div class="topics-screen">
      <h2 class="topics-title">موضوعات التدريب والتقييم الذاتي</h2>
      
      <div class="topics-grid">
        ${TOPICS.map(topic => {
          const stats = getTopicStats(topic);
          return `
            <div class="topic-card" onclick="selectTopic('${topic.id}')">
              <div class="topic-card-num">${topic.num}</div>
              <div class="topic-card-details">
                <h3 class="topic-card-title">${topic.title}</h3>
                <p class="topic-card-subtitle">${topic.subtitle}</p>
                <div class="topic-card-meta">
                  <span class="topic-card-count">الأسئلة: ${stats.totalQuestions}</span>
                  <span class="topic-card-progress">تقدم الحل والتقييم: ${stats.solvedPercent}%</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div style="margin-top: 2rem;">
        <button class="btn btn-secondary" onclick="navigateTo('home')">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
          العودة للرئيسية
        </button>
      </div>
    </div>
  `;

  container.innerHTML = topicsHTML;
}

// Topic-specific Question Filters
function getFilteredQuestions() {
  const topic = getActiveTopic();
  if (!topic) return [];
  
  return topic.questions.filter(q => {
    const isAnswered = !!activeTopicState.answers[q.id] && activeTopicState.answers[q.id].trim().length > 0;
    const hasRating = activeTopicState.ratings[q.id] !== undefined;
    const masteryStatus = activeTopicState.mastery[q.id];

    if (activeTopicState.filter === "unanswered") {
      return !isAnswered;
    }
    if (activeTopicState.filter === "unrated") {
      return !hasRating;
    }
    if (activeTopicState.filter === "needs_review") {
      return masteryStatus === "mid";
    }
    if (activeTopicState.filter === "not_mastered") {
      return masteryStatus === "low";
    }
    if (activeTopicState.filter === "mastered") {
      return masteryStatus === "high";
    }
    return true; // "all"
  });
}

function getFilteredIndex() {
  const filtered = getFilteredQuestions();
  const topic = getActiveTopic();
  if (!topic) return -1;

  const currentQ = topic.questions[activeTopicState.currentIndex];
  if (!currentQ) return -1;
  return filtered.findIndex(q => q.id === currentQ.id);
}

function ensureValidFilterSelection() {
  const filtered = getFilteredQuestions();
  const topic = getActiveTopic();
  if (!topic || filtered.length === 0) return;
  const idx = getFilteredIndex();
  if (idx === -1) {
    const targetQ = filtered[0];
    const origIndex = topic.questions.findIndex(q => q.id === targetQ.id);
    if (origIndex !== -1) {
      activeTopicState.currentIndex = origIndex;
      activeTopicState.expandedCards = {};
      activeTopicState.expandedCards[targetQ.id] = true;
      saveAllStates();
    }
  }
}

window.setFilter = function(newFilter) {
  activeTopicState.filter = newFilter;
  ensureValidFilterSelection();
  saveAllStates();
  renderApp();
};

// 3. Practice Screen
function renderPracticeScreen(container) {
  const topic = getActiveTopic();
  if (!topic) {
    navigateTo("topics");
    return;
  }

  const totalQuestions = topic.questions.length;
  ensureValidFilterSelection();
  
  const filtered = getFilteredQuestions();
  const filteredIdx = getFilteredIndex();
  
  // Solved and Rated metrics specific to this topic
  const answeredCount = topic.questions.filter(q => (activeTopicState.answers[q.id] || "").trim().length > 0).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const ratedCount = topic.questions.filter(q => activeTopicState.ratings[q.id] !== undefined).length;
  const ratedPercent = Math.round((ratedCount / totalQuestions) * 100);

  const practiceHTML = `
    <div class="practice-header">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 2px solid var(--color-border); padding-bottom: 0.5rem;">
        <h2 style="font-size: 1.35rem; color: var(--color-primary); font-weight: 800;">الموضوع ${topic.num}: ${topic.title}</h2>
        <button class="btn btn-secondary" onclick="navigateTo('topics')" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
          تغيير الموضوع
        </button>
      </div>

      <div class="progress-container" style="margin-bottom: 0.4rem;">
        <span class="progress-label" style="font-size: 0.85rem; color: var(--color-text-muted); display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--madrasati-medium-purple); display: inline-block;"></span>
          تقدم الحل: ${answeredCount} من ${totalQuestions} سؤالاً
        </span>
        <span class="progress-label" style="font-size: 0.85rem; color: var(--madrasati-medium-purple); font-weight: 600;">${progressPercent}%</span>
      </div>
      <div class="progress-bar-outer" style="height: 6px; margin-bottom: 0.75rem;">
        <div class="progress-bar-inner" style="width: ${progressPercent}%; background-color: var(--madrasati-medium-purple);"></div>
      </div>

      <div class="progress-container" style="margin-bottom: 0.4rem;">
        <span class="progress-label" style="font-size: 0.9rem; color: var(--color-text-main); font-weight: 700; display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 8px; height: 8px; border-radius: 50%; background-color: var(--color-primary); display: inline-block;"></span>
          نسبة التقييم الذاتي: ${ratedCount} من ${totalQuestions}
        </span>
        <span class="progress-label" style="font-size: 0.9rem; color: var(--color-primary); font-weight: 700;">${ratedPercent}%</span>
      </div>
      <div class="progress-bar-outer" style="height: 8px; margin-bottom: 1.5rem;">
        <div class="progress-bar-inner" style="width: ${ratedPercent}%; background-color: var(--color-primary);"></div>
      </div>

      <!-- Filters -->
      <div class="filter-bar">
        <span class="filter-label">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-filter"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          تصفية الأسئلة:
        </span>
        <div class="filter-options">
          <button class="filter-btn ${activeTopicState.filter === 'all' ? 'active' : ''}" onclick="setFilter('all')">الكل</button>
          <button class="filter-btn ${activeTopicState.filter === 'unanswered' ? 'active' : ''}" onclick="setFilter('unanswered')">غير المحلولة</button>
          <button class="filter-btn ${activeTopicState.filter === 'unrated' ? 'active' : ''}" onclick="setFilter('unrated')">لم يتم التقييم</button>
          <button class="filter-btn ${activeTopicState.filter === 'needs_review' ? 'active' : ''}" onclick="setFilter('needs_review')">تحتاج مراجعة</button>
          <button class="filter-btn ${activeTopicState.filter === 'not_mastered' ? 'active' : ''}" onclick="setFilter('not_mastered')">غير متمكن</button>
          <button class="filter-btn ${activeTopicState.filter === 'mastered' ? 'active' : ''}" onclick="setFilter('mastered')">متمكن</button>
        </div>
      </div>
      
      <!-- Horizontal Navigation Dots -->
      <div class="question-navigator" id="nav-rail"></div>
    </div>

    <div class="questions-list" id="accordion-container"></div>

    <!-- Bottom Pagination Quick Jump Grid -->
    <div class="bottom-pagination-container">
      <div class="pagination-header">
        <span class="pagination-title">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-layout-grid"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
          الوصول السريع للأسئلة:
        </span>
        <div class="pagination-legend">
          <span class="legend-item"><span class="legend-dot unanswered"></span>غير مُجاب</span>
          <span class="legend-item"><span class="legend-dot answered"></span>مُجاب</span>
          <span class="legend-item"><span class="legend-dot active"></span>الحالي</span>
        </div>
      </div>
      <div class="pagination-list" id="bottom-pagination-list"></div>
    </div>

    <div class="bottom-nav">
      <button class="btn btn-secondary" id="btn-prev-q">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
        السؤال السابق
      </button>

      <button class="btn btn-primary" id="btn-finish-practice">
        إنهاء وعرض تقرير التمكن
      </button>

      <button class="btn btn-secondary" id="btn-next-q">
        السؤال التالي
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-left"><path d="m12 19 7-7-7-7"/><path d="M5 12h14"/></svg>
      </button>
    </div>
  `;

  container.innerHTML = practiceHTML;

  renderNavigationRail();
  renderBottomPagination();
  renderAccordionCards();

  const btnPrev = document.getElementById("btn-prev-q");
  const btnNext = document.getElementById("btn-next-q");
  const btnFinish = document.getElementById("btn-finish-practice");

  if (btnPrev) {
    btnPrev.disabled = filtered.length === 0 || filteredIdx <= 0;
    btnPrev.addEventListener("click", () => {
      if (filteredIdx > 0) {
        const targetQ = filtered[filteredIdx - 1];
        const origIndex = topic.questions.findIndex(q => q.id === targetQ.id);
        if (origIndex !== -1) {
          setFocusedIndex(origIndex);
        }
      }
    });
  }

  if (btnNext) {
    btnNext.disabled = filtered.length === 0 || filteredIdx === -1 || filteredIdx >= filtered.length - 1;
    btnNext.addEventListener("click", () => {
      if (filteredIdx < filtered.length - 1) {
        const targetQ = filtered[filteredIdx + 1];
        const origIndex = topic.questions.findIndex(q => q.id === targetQ.id);
        if (origIndex !== -1) {
          setFocusedIndex(origIndex);
        }
      }
    });
  }

  if (btnFinish) {
    btnFinish.addEventListener("click", () => {
      navigateTo("results");
    });
  }
}

// Render horizontal navigation dots
function renderNavigationRail() {
  const rail = document.getElementById("nav-rail");
  if (!rail) return;

  const topic = getActiveTopic();
  const filtered = getFilteredQuestions();

  filtered.forEach((q) => {
    const originalIndex = topic.questions.findIndex(item => item.id === q.id);
    const originalNum = originalIndex + 1;
    const isDotActive = activeTopicState.currentIndex === originalIndex;

    const dot = document.createElement("div");
    dot.className = `nav-dot ${isDotActive ? 'active' : ''} ${activeTopicState.answers[q.id] ? 'answered' : ''}`;
    dot.dataset.qId = q.id;
    dot.textContent = originalNum;
    dot.title = `سؤال ${originalNum}`;
    
    dot.addEventListener("click", () => {
      if (originalIndex !== -1) {
        setFocusedIndex(originalIndex);
      }
    });

    rail.appendChild(dot);
  });

  const activeDot = rail.querySelector(".nav-dot.active");
  if (activeDot) {
    activeDot.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

// Render the bottom quick-jump dots
function renderBottomPagination() {
  const list = document.getElementById("bottom-pagination-list");
  if (!list) return;

  list.innerHTML = "";

  const topic = getActiveTopic();
  const filtered = getFilteredQuestions();

  filtered.forEach((q) => {
    const originalIndex = topic.questions.findIndex(item => item.id === q.id);
    const originalNum = originalIndex + 1;
    const isCurrent = activeTopicState.currentIndex === originalIndex;
    const isAnswered = !!activeTopicState.answers[q.id] && activeTopicState.answers[q.id].trim().length > 0;

    const btn = document.createElement("button");
    btn.className = `pagination-item-btn ${isCurrent ? 'active' : ''} ${isAnswered ? 'answered' : 'unanswered'}`;
    btn.dataset.qId = q.id;
    
    let indicatorHTML = isAnswered 
      ? `
        <span class="status-indicator-badge answered-badge">
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check"><path d="M20 6 9 17l-5-5"/></svg>
        </span>
      ` 
      : `<span class="status-indicator-badge unanswered-badge"></span>`;

    btn.innerHTML = `
      <span class="btn-num">${originalNum}</span>
      ${indicatorHTML}
    `;
    btn.title = `سؤال ${originalNum}: ${isAnswered ? 'مُجاب' : 'غير مُجاب'}`;

    btn.addEventListener("click", () => {
      setFocusedIndex(originalIndex);
    });

    list.appendChild(btn);
  });

  const activeBtn = list.querySelector(".pagination-item-btn.active");
  if (activeBtn) {
    activeBtn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }
}

// Change focused question cleanly
function setFocusedIndex(idx) {
  const topic = getActiveTopic();
  if (!topic) return;

  activeTopicState.currentIndex = idx;
  activeTopicState.expandedCards = {};
  
  const targetQ = topic.questions[idx];
  activeTopicState.expandedCards[targetQ.id] = true;

  saveAllStates();
  renderApp();

  setTimeout(() => {
    const activeCard = document.getElementById(`card-${targetQ.id}`);
    if (activeCard) {
      activeCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, 50);
}

// Render Question Cards & Poetry Formats (RTL Textbooks layout locks)
function renderAccordionCards() {
  const container = document.getElementById("accordion-container");
  if (!container) return;

  const topic = getActiveTopic();
  const filtered = getFilteredQuestions();
  
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-filter-state">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-filter-x"><path d="M13.013 3H21v2l-7.381 7.381a1 1 0 0 0-.262.535l-.757 3.533-3.411-3.411M3 3l18 18M9 3h1.243a1 1 0 0 1 .707.293L13.01 5.36M9 9.172 4.381 4.552A1 1 0 0 0 3 5v2l6 6v6l3 3v-7"/></svg>
        <h3>لا توجد أسئلة تطابق التصفية الحالية</h3>
        <p>جرب اختيار تصنيف تصفية آخر أو عرض جميع الأسئلة للحل والتقييم.</p>
        <button class="btn btn-primary" onclick="setFilter('all')">عرض جميع الأسئلة</button>
      </div>
    `;
    return;
  }

  const filteredIdx = getFilteredIndex();
  if (filteredIdx === -1) return;

  const q = filtered[filteredIdx];
  const originalIndex = topic.questions.findIndex(item => item.id === q.id);
  const originalNum = originalIndex + 1;

  const isAnswered = !!activeTopicState.answers[q.id] && activeTopicState.answers[q.id].trim().length > 0;
  const isShown = !!activeTopicState.shownAnswers[q.id];
  const hasRating = activeTopicState.ratings[q.id] !== undefined;
  const masteryStatus = activeTopicState.mastery[q.id];

  let statusText = "لم تتم الإجابة";
  let statusClass = "status-unanswered";

  if (hasRating) {
    statusText = "تم التقييم";
    statusClass = "status-rated";
  } else if (isShown) {
    statusText = "تم عرض الجواب";
    statusClass = "status-viewed";
  } else if (isAnswered) {
    statusText = "تمت الإجابة";
    statusClass = "status-answered";
  }

  let masteryBadgeHTML = "";
  if (masteryStatus) {
    let mText = "";
    let mClass = "";
    if (masteryStatus === "high") {
      mText = "متمكن";
      mClass = "mastery-high";
    } else if (masteryStatus === "mid") {
      mText = "يحتاج مراجعة";
      mClass = "mastery-mid";
    } else if (masteryStatus === "low") {
      mText = "غير متمكن";
      mClass = "mastery-low";
    }
    masteryBadgeHTML = `<span class="mastery-badge ${mClass}">${mText}</span>`;
  }

  const card = document.createElement("div");
  card.id = `card-${q.id}`;
  card.className = `accordion-card active`;

  const questionSnippet = q.question.substring(0, 45).replace(/\n/g, " ") + (q.question.length > 45 ? "..." : "");

  // Render prompt poetry if present inside the question itself
  let promptPoetryHTML = "";
  if (q.promptPoetry && q.promptPoetry.length > 0) {
    promptPoetryHTML = `
      <div class="poetry-wrapper" style="margin: 1.25rem 0;">
        <div class="poetry-verse" dir="rtl" lang="ar">
          ${q.promptPoetry.map(p => `
            <div class="poetry-line">
              ${p.sadr ? `<span class="poetry-hemistich">${p.sadr}</span>` : ''}
              ${p.ajuz ? `<span class="poetry-hemistich" style="margin-right: 2rem;">${p.ajuz}</span>` : ''}
              ${p.line ? `<span class="poetry-line">${p.line}</span>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // Render hidden model answer poetry only when shown (Strict Answer-Gate requirement)
  let answerPoetryHTML = "";
  if (isShown && q.answerPoetry && q.answerPoetry.length > 0) {
    answerPoetryHTML = `
      <div class="poetry-wrapper" style="margin-top: 1.25rem; border-top: 1px dashed var(--color-border); padding-top: 1rem;">
        <div style="font-family: 'Cairo', sans-serif; font-size: 0.9rem; font-weight: 700; color: var(--color-primary); margin-bottom: 0.5rem; text-align: right;">الشواهد والأبيات الشعرية المطلوبة:</div>
        <div class="poetry-verse" dir="rtl" lang="ar" style="background-color: var(--color-bg); border-style: solid; border-color: var(--color-border);">
          ${q.answerPoetry.map(p => `
            <div class="poetry-line" style="display: flex; justify-content: center; gap: 3rem; flex-wrap: wrap; margin-bottom: 0.5rem;">
              ${p.sadr ? `<span class="poetry-hemistich">${p.sadr}</span>` : ''}
              ${p.ajuz ? `<span class="poetry-hemistich">${p.ajuz}</span>` : ''}
              ${p.line ? `<span class="poetry-line" style="text-align: center; width: 100%;">${p.line}</span>` : ''}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  card.innerHTML = `
    <div class="card-header" style="cursor: default;">
      <div class="card-header-left">
        <span class="question-num-badge">${originalNum}</span>
        <span class="question-preview-text">${questionSnippet}</span>
      </div>
      <div class="card-header-right">
        ${masteryBadgeHTML}
        <span class="status-badge ${statusClass}">${statusText}</span>
      </div>
    </div>

    <div class="card-body" style="display: block;">
      <div class="badges-row">
        ${q.years ? `<span class="year-badge">${q.years}</span>` : ''}
        <span class="year-badge" style="background-color: var(--color-accent-bg); border-color: var(--color-border); color: var(--color-primary);">${q.subheading || 'سؤال منهجي'}</span>
      </div>

      <h3 class="question-text">${q.question}</h3>
      ${promptPoetryHTML}

      <div class="answer-input-container">
        <label class="answer-label" for="textarea-${q.id}">اكتب جوابك الشخصي النحوي/الأدبي كاملاً وبكل أمانة:</label>
        <textarea 
          class="answer-textarea" 
          id="textarea-${q.id}" 
          placeholder="اكتب إجابتك الكاملة قبل عرض الإجابة النموذجية..."
          ${isShown ? 'disabled' : ''}
        >${activeTopicState.answers[q.id] || ""}</textarea>
      </div>

      <div class="submit-action-row">
        <button 
          class="btn btn-primary" 
          id="btn-show-${q.id}" 
          onclick="revealModelAnswer('${q.id}')"
          ${(!activeTopicState.answers[q.id] || activeTopicState.answers[q.id].trim().length === 0 || isShown) ? 'disabled' : ''}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-eye"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>
          تمت الإجابة — أظهر الجواب النموذجي
        </button>
      </div>

      <!-- Model Answer Area (Locked behind answer gate) -->
      <div class="model-answer-section" id="model-${q.id}" style="${isShown ? 'display:block;' : 'display:none;'}">
        <h4 class="model-answer-title">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle-2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
          الجواب النموذجي من المصدر المنهجي:
        </h4>
        <p class="model-answer-text">${q.modelAnswer}</p>
        ${answerPoetryHTML}
      </div>

      <!-- Self Evaluation Area -->
      <div class="evaluation-section" id="eval-${q.id}" style="${isShown ? 'display:block;' : 'display:none;'}">
        <h4 class="eval-title">
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-award"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
          ميزان التقييم الذاتي الأكاديمي المنهجي (0 - 10 درجات)
        </h4>
        <p class="eval-subtitle">قارن إجابتك بالحل النموذجي أعلاه بدقة وموضوعية، ثم اختر الدرجة الأكاديمية المستحقة لجوابك:</p>
        
        <div class="academic-slider-wrapper">
          <div class="academic-badge-container">
            <span class="academic-score-title">التقدير الأكاديمي لجوابك:</span>
            <div class="academic-score-badge" id="score-badge-${q.id}">
              ${activeTopicState.ratings[q.id] !== undefined ? `${activeTopicState.ratings[q.id]} / 10 — ${getAcademicLabel(activeTopicState.ratings[q.id])}` : 'يرجى اختيار درجة التقييم'}
            </div>
          </div>

          <div class="academic-slider-container">
            <div class="academic-slider-track">
              <div class="academic-slider-fill" id="slider-fill-${q.id}" style="width: ${activeTopicState.ratings[q.id] !== undefined ? (activeTopicState.ratings[q.id] * 10) : 0}%;"></div>
            </div>

            <div class="academic-slider-steps">
              ${Array.from({length: 11}).map((_, i) => {
                const isSelected = activeTopicState.ratings[q.id] === i;
                const leftPos = i * 10;
                return `
                  <button 
                    class="step-node ${isSelected ? 'selected' : ''}" 
                    style="left: ${leftPos}%;" 
                    onclick="rateQuestion('${q.id}', ${i})"
                    title="تقييم بـ ${i} درجات"
                  >
                    <span class="step-dot"></span>
                    <span class="step-number">${i}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="academic-milestones">
            <span class="milestone milestone-low">تأسيس وتركيز مكثف (0-2)</span>
            <span class="milestone milestone-mid">مقبول إلى جيد (3-6)</span>
            <span class="milestone milestone-high">ممتاز ومتمكن (7-10)</span>
          </div>
        </div>

        <!-- Mastery Choices -->
        <div class="mastery-section">
          <h4 class="mastery-title">صنف مستوى تمكنك العملي من السؤال لفلترته ومراجعته لاحقاً:</h4>
          <div class="mastery-buttons">
            <button 
              class="btn-mastery ${activeTopicState.mastery[q.id] === 'high' ? 'selected-high' : ''}" 
              onclick="setMasteryStatus('${q.id}', 'high')"
            >
              متمكن من السؤال
            </button>
            <button 
              class="btn-mastery ${activeTopicState.mastery[q.id] === 'mid' ? 'selected-mid' : ''}" 
              onclick="setMasteryStatus('${q.id}', 'mid')"
            >
              أحتاج مراجعة وتثبيت
            </button>
            <button 
              class="btn-mastery ${activeTopicState.mastery[q.id] === 'low' ? 'selected-low' : ''}" 
              onclick="setMasteryStatus('${q.id}', 'low')"
            >
              غير متمكن
            </button>
          </div>
        </div>

      </div>
    </div>
  `;

  container.appendChild(card);

  const textarea = card.querySelector(`.answer-textarea`);
  const btnShow = card.querySelector(`#btn-show-${q.id}`);

  if (textarea && btnShow) {
    textarea.addEventListener("input", (e) => {
      const val = e.target.value;
      activeTopicState.answers[q.id] = val;
      saveAllStates();

      const hasText = val.trim().length > 0;

      const dot = document.querySelector(`.nav-dot[data-q-id="${q.id}"]`);
      if (dot) {
        if (hasText) {
          dot.classList.add("answered");
        } else {
          dot.classList.remove("answered");
        }
      }

      const pBtn = document.querySelector(`.pagination-item-btn[data-q-id="${q.id}"]`);
      if (pBtn) {
        if (hasText) {
          pBtn.classList.add("answered");
          pBtn.classList.remove("unanswered");
          const dotIcon = pBtn.querySelector(".unanswered-badge");
          if (dotIcon) {
            dotIcon.outerHTML = `
              <span class="status-indicator-badge answered-badge">
                <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check"><path d="M20 6 9 17l-5-5"/></svg>
              </span>
            `;
          }
        } else {
          pBtn.classList.remove("answered");
          pBtn.classList.add("unanswered");
          const checkIcon = pBtn.querySelector(".answered-badge");
          if (checkIcon) {
            checkIcon.outerHTML = `<span class="status-indicator-badge unanswered-badge"></span>`;
          }
        }
      }

      if (hasText && !activeTopicState.shownAnswers[q.id]) {
        btnShow.disabled = false;
      } else {
        btnShow.disabled = true;
      }
    });
  }
}

// Reveal Model Answer (Strict Answer-Gate check)
window.revealModelAnswer = function(qId) {
  const typedAnswer = (activeTopicState.answers[qId] || "").trim();
  if (!typedAnswer || activeTopicState.shownAnswers[qId] === true) return;

  activeTopicState.shownAnswers[qId] = true;
  saveAllStates();

  const textarea = document.getElementById(`textarea-${qId}`);
  if (textarea) textarea.disabled = true;

  const btnShow = document.getElementById(`btn-show-${qId}`);
  if (btnShow) {
    btnShow.disabled = true;
    btnShow.style.display = "none";
  }

  const modelSection = document.getElementById(`model-${qId}`);
  const evalSection = document.getElementById(`eval-${qId}`);

  if (modelSection) modelSection.style.display = "block";
  if (evalSection) evalSection.style.display = "block";

  const cardHeader = document.getElementById(`card-${qId}`);
  if (cardHeader) {
    const badge = cardHeader.querySelector(".status-badge");
    if (badge) {
      badge.textContent = "تم عرض الجواب";
      badge.className = "status-badge status-viewed";
    }
  }

  // Trigger dynamic re-render of model answer poetry if any
  const topic = getActiveTopic();
  const q = topic.questions.find(item => item.id === qId);
  if (q && q.answerPoetry && q.answerPoetry.length > 0) {
    renderApp();
  } else {
    renderPracticeScreenProgressOnly();
  }
};

// Rate Question (Slider steps)
window.rateQuestion = function(qId, score) {
  activeTopicState.ratings[qId] = score;
  saveAllStates();

  const evalSec = document.getElementById(`eval-${qId}`);
  if (evalSec) {
    const nodes = evalSec.querySelectorAll(".step-node");
    nodes.forEach((node, i) => {
      if (i === score) node.classList.add("selected");
      else node.classList.remove("selected");
    });

    const fill = document.getElementById(`slider-fill-${qId}`);
    if (fill) fill.style.width = `${score * 10}%`;

    const badge = document.getElementById(`score-badge-${qId}`);
    if (badge) {
      badge.textContent = `${score} / 10 — ${getAcademicLabel(score)}`;
      badge.classList.remove("badge-pulse");
      void badge.offsetWidth;
      badge.classList.add("badge-pulse");
    }
  }

  const cardHeader = document.getElementById(`card-${qId}`);
  if (cardHeader) {
    const badge = cardHeader.querySelector(".status-badge");
    if (badge) {
      badge.textContent = "تم التقييم";
      badge.className = "status-badge status-rated";
    }
  }
};

// Set Mastery
window.setMasteryStatus = function(qId, status) {
  activeTopicState.mastery[qId] = status;
  saveAllStates();

  const evalSec = document.getElementById(`eval-${qId}`);
  if (evalSec) {
    const btns = evalSec.querySelectorAll(".btn-mastery");
    btns.forEach((btn, idx) => {
      btn.className = "btn-mastery";
      if (idx === 0 && status === "high") btn.classList.add("selected-high");
      if (idx === 1 && status === "mid") btn.classList.add("selected-mid");
      if (idx === 2 && status === "low") btn.classList.add("selected-low");
    });
  }

  const cardHeader = document.getElementById(`card-${qId}`);
  if (cardHeader) {
    let badgeContainer = cardHeader.querySelector(".mastery-badge");
    if (!badgeContainer) {
      badgeContainer = document.createElement("span");
      const statusBadge = cardHeader.querySelector(".status-badge");
      cardHeader.querySelector(".card-header-right").insertBefore(badgeContainer, statusBadge);
    }

    badgeContainer.className = "mastery-badge";
    if (status === "high") {
      badgeContainer.textContent = "متمكن";
      badgeContainer.classList.add("mastery-high");
    } else if (status === "mid") {
      badgeContainer.textContent = "يحتاج مراجعة";
      badgeContainer.classList.add("mastery-mid");
    } else if (status === "low") {
      badgeContainer.textContent = "غير متمكن";
      badgeContainer.classList.add("mastery-low");
    }
  }
};

// Progressive update of header bars cleanly
function renderPracticeScreenProgressOnly() {
  const topic = getActiveTopic();
  if (!topic) return;

  const totalQuestions = topic.questions.length;
  const answeredCount = topic.questions.filter(q => (activeTopicState.answers[q.id] || "").trim().length > 0).length;
  const progressPercent = Math.round((answeredCount / totalQuestions) * 100);

  const labels = document.querySelectorAll(".progress-label");
  if (labels.length >= 2) {
    labels[0].textContent = `تقدم الحل: ${answeredCount} من ${totalQuestions} سؤالاً`;
    labels[1].textContent = `${progressPercent}%`;
  }
  const bar = document.querySelector(".progress-bar-inner");
  if (bar) {
    bar.style.width = `${progressPercent}%`;
  }

  const rail = document.getElementById("nav-rail");
  if (rail) {
    const dots = rail.querySelectorAll(".nav-dot");
    topic.questions.forEach((q, idx) => {
      if (dots[idx]) {
        if (activeTopicState.answers[q.id]) {
          dots[idx].classList.add("answered");
        } else {
          dots[idx].classList.remove("answered");
        }
      }
    });
  }
}

// Generate Interactive Recharts SVG
function generateMasteryChartSVG(high, mid, low) {
  const maxVal = Math.max(high, mid, low, 4);
  const scaleVal = 140 / maxVal;
  
  const hHigh = high * scaleVal;
  const hMid = mid * scaleVal;
  const hLow = low * scaleVal;
  
  const yHigh = 190 - hHigh;
  const yMid = 190 - hMid;
  const yLow = 190 - hLow;

  const yTicks = [
    { y: 190, val: 0 },
    { y: 143, val: Math.round(maxVal * 0.33) },
    { y: 96, val: Math.round(maxVal * 0.67) },
    { y: 50, val: maxVal }
  ];

  return `
    <div class="recharts-wrapper" style="direction: ltr; position: relative; width: 100%; max-width: 480px; margin: 1.5rem auto; padding: 1.25rem; background: var(--color-card-bg); border: 2px solid var(--color-border); border-radius: 20px; box-shadow: var(--shadow-md);">
      <h4 style="text-align: right; font-family: var(--font-sans); font-size: 1rem; font-weight: 800; color: var(--color-text-main); margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; direction: rtl;">
        <span>📊 توزيع مستويات التمكن الأكاديمي</span>
        <span style="font-size: 0.8rem; color: var(--color-text-muted); font-weight: normal;">(تقييم تفاعلي)</span>
      </h4>
      
      <svg viewBox="0 0 450 250" width="100%" height="100%" style="overflow: visible;">
        <defs>
          <linearGradient id="colorHigh" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="#10B981" stop-opacity="0.9"/>
            <stop offset="95%" stop-color="#047857" stop-opacity="0.9"/>
          </linearGradient>
          <linearGradient id="colorMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="#F59E0B" stop-opacity="0.9"/>
            <stop offset="95%" stop-color="#B45309" stop-opacity="0.9"/>
          </linearGradient>
          <linearGradient id="colorLow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stop-color="#EF4444" stop-opacity="0.9"/>
            <stop offset="95%" stop-color="#B91C1C" stop-opacity="0.9"/>
          </linearGradient>
        </defs>

        <!-- Y Grid -->
        ${yTicks.map(tick => `
          <line x1="50" y1="${tick.y}" x2="400" y2="${tick.y}" stroke="var(--color-border)" stroke-dasharray="3 3" opacity="0.5" />
          <text x="35" y="${tick.y + 4}" fill="var(--color-text-muted)" font-family="var(--font-sans)" font-size="11" text-anchor="end" font-weight="600">${tick.val}</text>
        `).join("")}

        <!-- X line -->
        <line x1="50" y1="190" x2="400" y2="190" stroke="var(--color-border)" stroke-width="1.5" />

        <!-- Bars -->
        <g class="chart-bar-group" style="cursor: pointer;">
          <rect class="chart-bar" x="90" y="${yHigh}" width="45" height="${hHigh || 2}" rx="6" ry="6" fill="url(#colorHigh)" style="transition: all 0.5s ease-out;">
            <animate attributeName="height" from="0" to="${hHigh || 2}" dur="0.8s" fill="freeze" />
            <animate attributeName="y" from="190" to="${yHigh}" dur="0.8s" fill="freeze" />
          </rect>
          <text x="112.5" y="${yHigh - 8}" fill="#10B981" font-family="var(--font-sans)" font-size="12" font-weight="800" text-anchor="middle">${high}</text>
          <g class="chart-tooltip" style="pointer-events: none;">
            <rect x="72.5" y="${yHigh - 45}" width="80" height="30" rx="6" fill="var(--madrasati-dark-ink)" opacity="0.95" />
            <text x="112.5" y="${yHigh - 26}" fill="white" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">متمكن: ${high}</text>
          </g>
        </g>

        <g class="chart-bar-group" style="cursor: pointer;">
          <rect class="chart-bar" x="202.5" y="${yMid}" width="45" height="${hMid || 2}" rx="6" ry="6" fill="url(#colorMid)" style="transition: all 0.5s ease-out;">
            <animate attributeName="height" from="0" to="${hMid || 2}" dur="0.8s" fill="freeze" />
            <animate attributeName="y" from="190" to="${yMid}" dur="0.8s" fill="freeze" />
          </rect>
          <text x="225" y="${yMid - 8}" fill="#F59E0B" font-family="var(--font-sans)" font-size="12" font-weight="800" text-anchor="middle">${mid}</text>
          <g class="chart-tooltip" style="pointer-events: none;">
            <rect x="180" y="${yMid - 45}" width="90" height="30" rx="6" fill="var(--madrasati-dark-ink)" opacity="0.95" />
            <text x="225" y="${yMid - 26}" fill="white" font-family="var(--font-sans)" font-size="10" font-weight="bold" text-anchor="middle">مراجعة: ${mid}</text>
          </g>
        </g>

        <g class="chart-bar-group" style="cursor: pointer;">
          <rect class="chart-bar" x="315" y="${yLow}" width="45" height="${hLow || 2}" rx="6" ry="6" fill="url(#colorLow)" style="transition: all 0.5s ease-out;">
            <animate attributeName="height" from="0" to="${hLow || 2}" dur="0.8s" fill="freeze" />
            <animate attributeName="y" from="190" to="${yLow}" dur="0.8s" fill="freeze" />
          </rect>
          <text x="337.5" y="${yLow - 8}" fill="#EF4444" font-family="var(--font-sans)" font-size="12" font-weight="800" text-anchor="middle">${low}</text>
          <g class="chart-tooltip" style="pointer-events: none;">
            <rect x="292.5" y="${yLow - 45}" width="90" height="30" rx="6" fill="var(--madrasati-dark-ink)" opacity="0.95" />
            <text x="337.5" y="${yLow - 26}" fill="white" font-family="var(--font-sans)" font-size="10" font-weight="bold" text-anchor="middle">غير متمكن: ${low}</text>
          </g>
        </g>

        <!-- Labels -->
        <text x="112.5" y="212" fill="var(--color-text-main)" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">متمكن</text>
        <text x="225" y="212" fill="var(--color-text-main)" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">يحتاج مراجعة</text>
        <text x="337.5" y="212" fill="var(--color-text-main)" font-family="var(--font-sans)" font-size="11" font-weight="bold" text-anchor="middle">غير متمكن</text>
      </svg>

      <div style="display: flex; justify-content: center; gap: 1rem; margin-top: 1rem; font-family: var(--font-sans); font-size: 0.8rem; direction: rtl; font-weight: 700;">
        <span style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: linear-gradient(#10B981, #047857); display: inline-block;"></span>
          متمكن
        </span>
        <span style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: linear-gradient(#F59E0B, #B45309); display: inline-block;"></span>
          أحتاج مراجعة
        </span>
        <span style="display: flex; align-items: center; gap: 0.25rem;">
          <span style="width: 10px; height: 10px; border-radius: 2px; background: linear-gradient(#EF4444, #B91C1C); display: inline-block;"></span>
          غير متمكن
        </span>
      </div>
    </div>
  `;
}

// 4. Results Screen (Isolated Topic Calculations)
function renderResultsScreen(container) {
  const topic = getActiveTopic();
  if (!topic) {
    navigateTo("topics");
    return;
  }

  const totalQuestions = topic.questions.length;
  const answeredCount = topic.questions.filter(q => (activeTopicState.answers[q.id] || "").trim().length > 0).length;
  const shownCount = topic.questions.filter(q => activeTopicState.shownAnswers[q.id]).length;
  const ratedCount = topic.questions.filter(q => activeTopicState.ratings[q.id] !== undefined).length;
  
  const maxScore = totalQuestions * 10;
  let totalScore = 0;
  topic.questions.forEach(q => {
    if (activeTopicState.ratings[q.id] !== undefined) {
      totalScore += activeTopicState.ratings[q.id];
    }
  });

  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  let masteryHigh = 0;
  let masteryMid = 0;
  let masteryLow = 0;

  topic.questions.forEach(q => {
    const m = activeTopicState.mastery[q.id];
    if (m === "high") masteryHigh++;
    else if (m === "mid") masteryMid++;
    else if (m === "low") masteryLow++;
  });

  const unratedQuestions = [];
  topic.questions.forEach((q, idx) => {
    if (activeTopicState.shownAnswers[q.id] && activeTopicState.ratings[q.id] === undefined) {
      unratedQuestions.push({ num: idx + 1, id: q.id });
    }
  });

  // Calculate Badge Tier for the current topic
  let badgeHTML = "";
  if (answeredCount === totalQuestions) {
    let badgeTitle = "";
    let badgeColorClass = "";
    let badgeDesc = "";

    if (percentage >= 90) {
      badgeTitle = "وسام التميز الأكاديمي الذهبي";
      badgeColorClass = "badge-gold";
      badgeDesc = `ألف مبروك! لقد أتممت مراجعة موضوع (${topic.title}) بالكامل، وحققت مستوى تمكن استثنائي باهر بنسبة (${percentage}%). أنت متميز ومبدع لغوياً!`;
    } else if (percentage >= 70) {
      badgeTitle = "وسام الإبداع اللغوي الفضي";
      badgeColorClass = "badge-silver";
      badgeDesc = `أداء رائع جداً! أتممت مراجعة موضوع (${topic.title}) بمهارة عالية ودقة ممتازة بنسبة (${percentage}%). واصل جهودك للوصول للذهب دائماً!`;
    } else {
      badgeTitle = "وسام المثابرة والاجتهاد البرونزي";
      badgeColorClass = "badge-bronze";
      badgeDesc = `أحسنت صنعاً! لقد أثبت التزامك وحللت جميع أسئلة موضوع (${topic.title}) بجد واجتهاد. استمر في المراجعة وستحوز الذهبي قريباً!`;
    }

    // Embed pristine inline SVG for Madrasati Medals - perfectly complying with "neutral original SVG medal/ribbon/star/geometric artwork only"
    let medalSvg = "";
    if (badgeColorClass === "badge-gold") {
      medalSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" fill="none">
          <circle cx="50" cy="50" r="40" fill="url(#goldGradient)" stroke="#EAB308" stroke-width="4"/>
          <path d="M50 20 L58 38 L78 38 L62 50 L68 68 L50 56 L32 68 L38 50 L22 38 L42 38 Z" fill="#FDE047"/>
          <defs>
            <radialGradient id="goldGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#FEF08A"/>
              <stop offset="100%" stop-color="#CA8A04"/>
            </radialGradient>
          </defs>
        </svg>
      `;
    } else if (badgeColorClass === "badge-silver") {
      medalSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" fill="none">
          <circle cx="50" cy="50" r="40" fill="url(#silverGradient)" stroke="#94A3B8" stroke-width="4"/>
          <path d="M50 20 L58 38 L78 38 L62 50 L68 68 L50 56 L32 68 L38 50 L22 38 L42 38 Z" fill="#E2E8F0"/>
          <defs>
            <radialGradient id="silverGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#F1F5F9"/>
              <stop offset="100%" stop-color="#475569"/>
            </radialGradient>
          </defs>
        </svg>
      `;
    } else {
      medalSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%" fill="none">
          <circle cx="50" cy="50" r="40" fill="url(#bronzeGradient)" stroke="#D97706" stroke-width="4"/>
          <path d="M50 20 L58 38 L78 38 L62 50 L68 68 L50 56 L32 68 L38 50 L22 38 L42 38 Z" fill="#F59E0B"/>
          <defs>
            <radialGradient id="bronzeGradient" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#FDE68A"/>
              <stop offset="100%" stop-color="#92400E"/>
            </radialGradient>
          </defs>
        </svg>
      `;
    }

    badgeHTML = `
      <div class="achievement-badge-card ${badgeColorClass}">
        <div class="badge-ribbon">وسام التمكن لموضوع: ${topic.title}</div>
        <div class="badge-image-container">
          <div style="width: 110px; height: 110px; display: flex; align-items: center; justify-content: center; z-index: 2;">
            ${medalSvg}
          </div>
        </div>
        <h3 class="badge-card-title">${badgeTitle}</h3>
        <p class="badge-card-desc">${badgeDesc}</p>
      </div>
    `;
  } else {
    badgeHTML = `
      <div class="achievement-badge-card badge-locked">
        <div class="badge-image-container">
          <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-lock" style="color: var(--color-text-muted);"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        </div>
        <h3 class="badge-card-title">وسام التمكن الدراسي مغلق</h3>
        <p class="badge-card-desc">أكمل حل جميع أسئلة هذا الموضوع (${answeredCount} من أصل ${totalQuestions}) لتفتح وسام التميز وتتوج به إنجازك الأكاديمي!</p>
      </div>
    `;
  }

  const resultsHTML = `
    <div class="results-screen">
      <div style="text-align: right; margin-bottom: 1rem;">
        <button class="btn btn-secondary" onclick="navigateTo('topics')" style="padding: 0.4rem 0.8rem; font-size: 0.85rem;">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-book-open"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
          قائمة الموضوعات
        </button>
      </div>

      <h2 class="results-title">تقرير الأداء الذاتي لموضوع:<br>${topic.title}</h2>
      
      <div class="score-circle-container">
        <div class="score-circle">
          <span class="score-value">${totalScore}/${maxScore}</span>
          <span class="score-label">النسبة المئوية: ${percentage}%</span>
        </div>
      </div>

      ${badgeHTML}

      ${generateMasteryChartSVG(masteryHigh, masteryMid, masteryLow)}

      <div class="results-grid">
        <div class="stat-item">
          <span class="stat-label">عدد أسئلة الموضوع الكلي:</span>
          <span class="stat-val">${totalQuestions}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">الأسئلة التي أجبت عليها:</span>
          <span class="stat-val">${answeredCount}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">الإجابات النموذجية المعروضة:</span>
          <span class="stat-val">${shownCount}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">الأسئلة التي تم تقييمها:</span>
          <span class="stat-val">${ratedCount}</span>
        </div>
      </div>

      <div class="mastery-summary">
        <h3 class="mastery-summary-title">ملخص مستويات التمكن:</h3>
        <div class="mastery-summary-grid">
          <div class="mastery-sum-card high">
            <span class="mastery-sum-count">${masteryHigh}</span>
            <span class="mastery-sum-label">متمكن من السؤال</span>
          </div>
          <div class="mastery-sum-card mid">
            <span class="mastery-sum-count">${masteryMid}</span>
            <span class="mastery-sum-label">يحتاج مراجعة</span>
          </div>
          <div class="mastery-sum-card low">
            <span class="mastery-sum-count">${masteryLow}</span>
            <span class="mastery-sum-label">غير متمكن</span>
          </div>
        </div>
      </div>

      ${unratedQuestions.length > 0 ? `
        <div class="unrated-list">
          <div class="unrated-title">تنبيه: لقد كشفت الأجوبة لبعض الأسئلة ولم تقيمها بعد:</div>
          <div class="unrated-items">
            ${unratedQuestions.map(q => `
              <span class="unrated-link" onclick="jumpToQuestion(${topic.questions.findIndex(item => item.id === q.id)})">
                سؤال ${q.num}
              </span>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="results-actions">
        <button class="btn btn-primary" id="btn-return-practice">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-edit-3"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          متابعة حل وتعديل التقييمات
        </button>
        <button class="btn btn-secondary" id="btn-results-reset" style="background-color: #991b1b; color: white;">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-rotate-ccw"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          إعادة المحاولة لهذا الموضوع
        </button>
      </div>
    </div>
  `;

  container.innerHTML = resultsHTML;

  const btnReturn = document.getElementById("btn-return-practice");
  const btnReset = document.getElementById("btn-results-reset");

  if (btnReturn) btnReturn.addEventListener("click", () => navigateTo("practice"));
  if (btnReset) btnReset.addEventListener("click", () => promptReset());
}

// Result navigation link
window.jumpToQuestion = function(idx) {
  navigateTo("practice");
  setFocusedIndex(idx);
};

// Bind all to window scope
window.navigateTo = navigateTo;
window.selectTopic = selectTopic;
window.getAcademicLabel = getAcademicLabel;
window.loadAllStates = loadAllStates;
window.saveAllStates = saveAllStates;
window.setupGlobalEvents = setupGlobalEvents;
window.applyTheme = applyTheme;
window.toggleTheme = toggleTheme;
window.performReset = performReset;
window.promptReset = promptReset;
window.renderApp = renderApp;
window.getFilteredQuestions = getFilteredQuestions;
window.getFilteredIndex = getFilteredIndex;
window.ensureValidFilterSelection = ensureValidFilterSelection;
window.renderPracticeScreen = renderPracticeScreen;
window.renderNavigationRail = renderNavigationRail;
window.renderBottomPagination = renderBottomPagination;
window.setFocusedIndex = setFocusedIndex;
window.renderAccordionCards = renderAccordionCards;
window.renderPracticeScreenProgressOnly = renderPracticeScreenProgressOnly;
window.renderResultsScreen = renderResultsScreen;
