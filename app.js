const STORAGE_KEY = 'zustudy_exam_attempts_v1';

let quizPacks = [];
let activeQuizIndex = 0;
let activeQuestions = [];
let activeConfig = { positiveMarks: 3, negativeMarks: 1, durationMinutes: 120 };
let qIndex = 0;
let selectedMap = {};
let isReviewMode = false;
let langMode = 'both'; // 'both' | 'en' | 'hi'
let timerId = null;
let remainingSec = 120 * 60;
let deferredInstallPrompt = null;

const UI_TEXT = {
  en: {
    installBtnLabel: 'Install App',
    heroTag: 'ALL-INDIA COMPETITIVE EXAM PORTAL',
    heroHeading: 'Master Every Government Exam with Unlimited Mock Tests',
    heroDesc: 'Practice bilingual full-length and subject-wise mock papers for SSC, Banking, Railways, Teaching, State PCS, and Defence exams with instant scorecards and detailed solutions.',
    packsLabel: 'Mock Tests',
    attemptsLabel: 'Your Attempts',
    availableTitle: 'Mock Test Series',
    allExamsOption: 'All Exams & Subjects',
    searchPlaceholder: 'Search mock test...',
    startBtn: 'Start Test',
    retakeBtn: 'Attempt Again',
    bestPrefix: 'Best Score: ',
    noBest: 'Not attempted yet',
    pctLabel: 'Percentage',
    accLabel: 'Accuracy',
    bestLabel: 'Personal Best',
    reviewAnswersBtn: 'Review All Solutions',
    retakeQuizBtn: 'Attempt Again',
    backHomeBtn: 'All Mock Tests',
    breakdownHeading: 'Subject-Wise Performance',
    historyHeading: 'Your Previous Attempts'
  },
  hi: {
    installBtnLabel: 'ऐप इंस्टॉल करें',
    heroTag: 'अखिल भारतीय प्रतियोगी परीक्षा पोर्टल',
    heroHeading: 'असीमित मॉक टेस्ट के साथ हर सरकारी परीक्षा की तैयारी करें',
    heroDesc: 'SSC, बैंकिंग, रेलवे, शिक्षक भर्ती, राज्य PCS और रक्षा परीक्षाओं के लिए द्विभाषी मॉक पेपर हल करें तथा तुरंत स्कोरकार्ड और विस्तृत व्याख्या देखें।',
    packsLabel: 'मॉक टेस्ट',
    attemptsLabel: 'आपके प्रयास',
    availableTitle: 'मॉक टेस्ट शृंखला',
    allExamsOption: 'सभी परीक्षाएँ और विषय',
    searchPlaceholder: 'मॉक टेस्ट खोजें...',
    startBtn: 'टेस्ट शुरू करें',
    retakeBtn: 'पुनः प्रयास करें',
    bestPrefix: 'सर्वश्रेष्ठ स्कोर: ',
    noBest: 'अभी प्रयास नहीं किया गया',
    pctLabel: 'प्रतिशत',
    accLabel: 'सटीकता',
    bestLabel: 'सर्वश्रेष्ठ प्रयास',
    reviewAnswersBtn: 'सभी व्याख्या देखें',
    retakeQuizBtn: 'पुनः प्रयास करें',
    backHomeBtn: 'सभी मॉक टेस्ट',
    breakdownHeading: 'विषय-वार प्रदर्शन',
    historyHeading: 'आपके पिछले प्रयास'
  }
};

function getHistoryStore() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveAttemptToStore(quizKey, attemptRecord) {
  const store = getHistoryStore();
  if (!store[quizKey]) store[quizKey] = [];
  store[quizKey].unshift(attemptRecord);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function getTotalAttemptsCount() {
  const store = getHistoryStore();
  return Object.values(store).reduce((acc, list) => acc + (Array.isArray(list) ? list.length : 0), 0);
}

// Hide Install button automatically when running as an installed app on mobile/desktop
function isAppInstalled() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

function syncInstallButtonVisibility() {
  const installBtn = document.getElementById('navbarInstallBtn');
  if (!installBtn) return;
  if (isAppInstalled()) {
    installBtn.classList.add('hidden');
  } else {
    installBtn.classList.remove('hidden');
  }
}

syncInstallButtonVisibility();
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  document.getElementById('navbarInstallBtn').classList.add('hidden');
});

// Service Worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  syncInstallButtonVisibility();
});

document.getElementById('navbarInstallBtn').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (choice && choice.outcome === 'accepted') {
      document.getElementById('navbarInstallBtn').classList.add('hidden');
    }
  } else {
    document.getElementById('installModal').classList.remove('hidden');
  }
});

document.getElementById('closeInstallModalBtn').addEventListener('click', () => {
  document.getElementById('installModal').classList.add('hidden');
});

// Flexible Navbar: hides when scrolling down (moving page up), reveals when scrolling up (bringing page down)
let lastScrollY = window.scrollY;
const navbarEl = document.getElementById('smartNavbar');

window.addEventListener('scroll', () => {
  const currentScrollY = window.scrollY;
  if (currentScrollY <= 20) {
    navbarEl.classList.remove('nav-hidden');
  } else if (currentScrollY > lastScrollY + 6) {
    navbarEl.classList.add('nav-hidden');
    document.getElementById('langMenu').classList.add('hidden');
  } else if (currentScrollY < lastScrollY - 6) {
    navbarEl.classList.remove('nav-hidden');
  }
  lastScrollY = currentScrollY;
}, { passive: true });

// Language Dropdown Menu
const langDropdownBtn = document.getElementById('langDropdownBtn');
const langMenu = document.getElementById('langMenu');

langDropdownBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = !langMenu.classList.contains('hidden');
  langMenu.classList.toggle('hidden', isOpen);
  langDropdownBtn.setAttribute('aria-expanded', String(!isOpen));
});

document.addEventListener('click', () => {
  langMenu.classList.add('hidden');
  langDropdownBtn.setAttribute('aria-expanded', 'false');
});

document.querySelectorAll('.dropdown-item').forEach((item) => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.dropdown-item').forEach((el) => el.classList.remove('active'));
    item.classList.add('active');
    langMode = item.dataset.lang;
    document.getElementById('currentLangLabel').textContent = item.textContent.trim();
    langMenu.classList.add('hidden');
    applyUiLanguage();
    renderCatalog();
    if (!document.getElementById('examView').classList.contains('hidden')) {
      renderQuestion();
    }
  });
});

function applyUiLanguage() {
  const dict = langMode === 'hi' ? UI_TEXT.hi : UI_TEXT.en;
  document.getElementById('installBtnLabel').textContent = dict.installBtnLabel;
  document.getElementById('heroTag').textContent = dict.heroTag;
  document.getElementById('heroHeading').textContent = dict.heroHeading;
  document.getElementById('heroDesc').textContent = dict.heroDesc;
  document.getElementById('packsLabel').textContent = dict.packsLabel;
  document.getElementById('attemptsLabel').textContent = dict.attemptsLabel;
  document.getElementById('availableTitle').textContent = dict.availableTitle;
  document.getElementById('searchQuizInput').placeholder = dict.searchPlaceholder;
  document.getElementById('pctLabel').textContent = dict.pctLabel;
  document.getElementById('accLabel').textContent = dict.accLabel;
  document.getElementById('bestLabel').textContent = dict.bestLabel;
  document.getElementById('reviewAnswersBtn').textContent = dict.reviewAnswersBtn;
  document.getElementById('retakeQuizBtn').textContent = dict.retakeQuizBtn;
  document.getElementById('backHomeBtn').textContent = dict.backHomeBtn;
  document.getElementById('breakdownHeading').textContent = dict.breakdownHeading;
  document.getElementById('historyHeading').textContent = dict.historyHeading;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatBilingualField(obj) {
  if (!obj) return '';
  if (typeof obj === 'string') return escapeHtml(obj);
  const en = (obj.en || '').trim();
  const hi = (obj.hi || '').trim();
  if (en && !hi) return escapeHtml(en);
  if (hi && !en) return escapeHtml(hi);
  if (langMode === 'en') return escapeHtml(en);
  if (langMode === 'hi') return escapeHtml(hi);
  return `${escapeHtml(en)}<span class="bilingual-hi">${escapeHtml(hi)}</span>`;
}

function extractSubjectsSummary(questions) {
  const set = new Set();
  questions.forEach((q) => {
    if (q && q.category) set.add(String(q.category).trim());
  });
  return Array.from(set);
}

async function loadAllQuizzes() {
  const catalogEl = document.getElementById('quizCatalog');
  catalogEl.innerHTML = `<div class="skeleton-card">Loading mock tests...</div>`;
  quizPacks = [];

  let entries = [];
  try {
    const listRes = await fetch('quizzes/list.json', { cache: 'no-store' });
    if (listRes.ok) {
      const listData = await listRes.json();
      if (Array.isArray(listData.quizzes)) {
        entries = listData.quizzes;
      }
    }
  } catch {
    // Fallback below if list.json is absent
  }

  if (entries.length === 0) {
    let idx = 1;
    while (idx <= 100) {
      const fname = `quiz${idx}.json`;
      try {
        const res = await fetch(`quizzes/${fname}`, { cache: 'no-store' });
        if (!res.ok) break;
        const items = await res.json();
        if (Array.isArray(items) && items.length > 0) {
          const subjects = extractSubjectsSummary(items);
          quizPacks.push({
            key: `quiz_${idx}`,
            number: idx,
            title: `Mock Test ${idx}`,
            exam: subjects[0] || 'General Competitive Exam',
            subjects,
            durationMinutes: items.length,
            positiveMarks: 3,
            negativeMarks: 1,
            questions: items
          });
        }
        idx++;
      } catch {
        break;
      }
    }
  } else {
    for (let i = 0; i < entries.length; i++) {
      const entry = typeof entries[i] === 'string' ? { file: entries[i] } : entries[i];
      if (!entry || !entry.file) continue;
      try {
        const res = await fetch(`quizzes/${entry.file}`, { cache: 'no-store' });
        if (!res.ok) continue;
        const items = await res.json();
        if (Array.isArray(items) && items.length > 0) {
          const subjects = extractSubjectsSummary(items);
          const numMatch = entry.file.match(/(\d+)/);
          const num = numMatch ? Number(numMatch[1]) : i + 1;
          quizPacks.push({
            key: entry.file.replace(/\.json$/i, ''),
            number: num,
            title: entry.title || `Mock Test ${num}`,
            exam: entry.exam || subjects[0] || 'Competitive Exam',
            subjects,
            durationMinutes: Number(entry.durationMinutes) || items.length,
            positiveMarks: entry.positiveMarks !== undefined ? Number(entry.positiveMarks) : 3,
            negativeMarks: entry.negativeMarks !== undefined ? Number(entry.negativeMarks) : 1,
            questions: items
          });
        }
      } catch {
        // Skip invalid entry gracefully
      }
    }
  }

  populateExamFilter();
  document.getElementById('totalPacksCount').textContent = quizPacks.length;
  document.getElementById('totalAttemptsCount').textContent = getTotalAttemptsCount();
  renderCatalog();
}

function populateExamFilter() {
  const selectEl = document.getElementById('examFilterSelect');
  const dict = langMode === 'hi' ? UI_TEXT.hi : UI_TEXT.en;
  const exams = new Set();
  quizPacks.forEach((p) => {
    if (p.exam) exams.add(p.exam);
  });

  selectEl.innerHTML = `<option value="ALL">${dict.allExamsOption}</option>` +
    Array.from(exams).map((ex) => `<option value="${escapeHtml(ex)}">${escapeHtml(ex)}</option>`).join('');
}

function renderCatalog() {
  const catalogEl = document.getElementById('quizCatalog');
  const dict = langMode === 'hi' ? UI_TEXT.hi : UI_TEXT.en;
  const store = getHistoryStore();
  const selectedExam = document.getElementById('examFilterSelect').value;
  const searchQuery = document.getElementById('searchQuizInput').value.trim().toLowerCase();

  const filtered = quizPacks
    .map((pack, idx) => ({ pack, idx }))
    .filter(({ pack }) => {
      const matchesExam = selectedExam === 'ALL' || pack.exam === selectedExam;
      const matchesSearch = !searchQuery ||
        pack.title.toLowerCase().includes(searchQuery) ||
        pack.exam.toLowerCase().includes(searchQuery) ||
        pack.subjects.some((s) => s.toLowerCase().includes(searchQuery));
      return matchesExam && matchesSearch;
    });

  if (filtered.length === 0) {
    catalogEl.innerHTML = `
      <div class="quiz-card">
        <div>
          <h3>No matching mock tests found</h3>
          <p class="quiz-meta-text">Try clearing your search filter or selecting All Exams & Subjects.</p>
        </div>
      </div>
    `;
    return;
  }

  catalogEl.innerHTML = filtered.map(({ pack, idx }) => {
    const past = store[pack.key] || [];
    const attemptNum = past.length;
    const best = attemptNum > 0 ? Math.max(...past.map((a) => a.score)) : null;
    const maxMarks = pack.questions.length * pack.positiveMarks;
    const bestLabel = best !== null ? `${dict.bestPrefix}${best} / ${maxMarks}` : dict.noBest;
    const subjectPreview = pack.subjects.slice(0, 4).join(' • ') + (pack.subjects.length > 4 ? ` +${pack.subjects.length - 4}` : '');

    return `
      <div class="quiz-card">
        <div>
          <div class="quiz-card-top">
            <span class="quiz-exam-badge">${escapeHtml(pack.exam)}</span>
            <span class="attempt-badge">${attemptNum} ${langMode === 'hi' ? 'प्रयास' : 'Attempts'}</span>
          </div>
          <h3>${escapeHtml(pack.title)}</h3>
          <p class="quiz-meta-text">${pack.questions.length} ${langMode === 'hi' ? 'प्रश्न' : 'Questions'} • ${pack.durationMinutes} ${langMode === 'hi' ? 'मिनट' : 'Mins'} • +${pack.positiveMarks} / -${pack.negativeMarks}</p>
          ${subjectPreview ? `<p class="quiz-subjects-line">${escapeHtml(subjectPreview)}</p>` : ''}
        </div>
        <div class="quiz-card-footer">
          <span class="best-chip">${bestLabel}</span>
          <button class="btn-primary" type="button" onclick="beginQuiz(${idx})">
            ${attemptNum > 0 ? dict.retakeBtn : dict.startBtn} →
          </button>
        </div>
      </div>
    `;
  }).join('');
}

document.getElementById('examFilterSelect').addEventListener('change', renderCatalog);
document.getElementById('searchQuizInput').addEventListener('input', renderCatalog);

function showView(viewId) {
  ['homeView', 'examView', 'resultView'].forEach((id) => {
    document.getElementById(id).classList.toggle('hidden', id !== viewId);
  });
  navbarEl.classList.remove('nav-hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function beginQuiz(packIdx) {
  activeQuizIndex = packIdx;
  const pack = quizPacks[packIdx];
  activeQuestions = pack.questions;
  activeConfig = {
    positiveMarks: pack.positiveMarks,
    negativeMarks: pack.negativeMarks,
    durationMinutes: pack.durationMinutes
  };
  qIndex = 0;
  selectedMap = {};
  isReviewMode = false;

  const pastCount = (getHistoryStore()[pack.key] || []).length;
  remainingSec = Math.max(1, activeConfig.durationMinutes) * 60;

  document.getElementById('activeQuizBadge').textContent = pack.title;
  document.getElementById('attemptPill').textContent = `${langMode === 'hi' ? 'प्रयास' : 'Attempt'} #${pastCount + 1}`;
  document.getElementById('finishTestBtn').classList.remove('hidden');

  showView('examView');
  startCountdown();
  renderQuestion();
}

function startCountdown() {
  clearInterval(timerId);
  updateTimerLabel();
  timerId = setInterval(() => {
    if (isReviewMode) return;
    remainingSec--;
    updateTimerLabel();
    if (remainingSec <= 0) {
      submitQuiz();
    }
  }, 1000);
}

function updateTimerLabel() {
  const safe = Math.max(0, remainingSec);
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${mins}:${secs}`;
}

function renderQuestion() {
  const q = activeQuestions[qIndex];
  const total = activeQuestions.length;
  const userChoice = selectedMap[qIndex];
  const pos = activeConfig.positiveMarks;
  const neg = activeConfig.negativeMarks;

  document.getElementById('qNumBadge').textContent = `Q ${qIndex + 1} / ${total}`;
  document.getElementById('qCatBadge').textContent = q.category || 'General';
  document.getElementById('qDiffBadge').textContent = q.difficulty || 'medium';

  const statusBadge = document.getElementById('qStatusBadge');
  if (isReviewMode) {
    if (!userChoice) {
      statusBadge.textContent = langMode === 'hi' ? 'छोड़ा गया (0)' : 'Unattempted (0)';
    } else if (userChoice === q.correct_option) {
      statusBadge.textContent = langMode === 'hi' ? `सही (+${pos})` : `Correct (+${pos})`;
    } else {
      statusBadge.textContent = langMode === 'hi' ? `गलत (-${neg})` : `Incorrect (-${neg})`;
    }
  } else {
    statusBadge.textContent = userChoice
      ? (langMode === 'hi' ? 'उत्तर अंकित' : 'Answered')
      : (langMode === 'hi' ? 'अनुत्तरित' : 'Unanswered');
  }

  document.getElementById('progressFill').style.width = `${Math.round(((qIndex + 1) / total) * 100)}%`;
  document.getElementById('questionBody').innerHTML = formatBilingualField(q.question);

  const optionKeys = Object.keys(q.options || { A: '', B: '', C: '', D: '' });
  const optionsContainer = document.getElementById('optionsContainer');
  optionsContainer.innerHTML = optionKeys.map((letter) => {
    const optObj = q.options[letter] || { en: '', hi: '' };
    let extraClass = '';
    if (isReviewMode) {
      if (letter === q.correct_option) extraClass = 'correct';
      else if (letter === userChoice) extraClass = 'wrong';
    } else if (letter === userChoice) {
      extraClass = 'selected';
    }

    return `
      <button type="button" class="option-card ${extraClass}" onclick="pickOption('${letter}')" ${isReviewMode ? 'disabled' : ''}>
        <span class="opt-letter">${escapeHtml(letter)}</span>
        <div>${formatBilingualField(optObj)}</div>
      </button>
    `;
  }).join('');

  const reviewBox = document.getElementById('reviewExplanation');
  if (isReviewMode) {
    reviewBox.classList.remove('hidden');
    const correctLabel = langMode === 'hi' ? 'सही उत्तर' : 'Correct Answer';
    const expLabel = langMode === 'hi' ? 'व्याख्या' : 'Explanation';
    reviewBox.innerHTML = `<strong>${correctLabel}: (${escapeHtml(q.correct_option)})</strong><br><strong>${expLabel}:</strong><br>${formatBilingualField(q.explanation)}`;
  } else {
    reviewBox.classList.add('hidden');
  }
}

function pickOption(letter) {
  if (isReviewMode) return;
  selectedMap[qIndex] = letter;
  renderQuestion();
}

document.getElementById('prevQBtn').addEventListener('click', () => {
  if (qIndex > 0) {
    qIndex--;
    renderQuestion();
  }
});

document.getElementById('nextQBtn').addEventListener('click', () => {
  if (qIndex < activeQuestions.length - 1) {
    qIndex++;
    renderQuestion();
  }
});

document.getElementById('clearAnsBtn').addEventListener('click', () => {
  if (!isReviewMode) {
    delete selectedMap[qIndex];
    renderQuestion();
  }
});

document.getElementById('openGridBtn').addEventListener('click', () => {
  const navGrid = document.getElementById('navigatorGrid');
  navGrid.innerHTML = activeQuestions.map((_, idx) => {
    const cls = [
      'nav-q-btn',
      selectedMap[idx] ? 'answered' : '',
      idx === qIndex ? 'current' : ''
    ].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" onclick="jumpToQuestion(${idx})">${idx + 1}</button>`;
  }).join('');
  document.getElementById('gridModal').classList.remove('hidden');
});

document.getElementById('closeGridBtn').addEventListener('click', () => {
  document.getElementById('gridModal').classList.add('hidden');
});

function jumpToQuestion(idx) {
  qIndex = idx;
  document.getElementById('gridModal').classList.add('hidden');
  renderQuestion();
}

function submitQuiz() {
  clearInterval(timerId);
  const pack = quizPacks[activeQuizIndex];
  const pos = activeConfig.positiveMarks;
  const neg = activeConfig.negativeMarks;

  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  const catStats = {};

  activeQuestions.forEach((q, idx) => {
    const cat = q.category || 'General';
    if (!catStats[cat]) {
      catStats[cat] = { total: 0, correct: 0, wrong: 0, score: 0 };
    }
    catStats[cat].total++;

    const ans = selectedMap[idx];
    if (!ans) {
      skipped++;
    } else if (ans === q.correct_option) {
      correct++;
      catStats[cat].correct++;
      catStats[cat].score += pos;
    } else {
      wrong++;
      catStats[cat].wrong++;
      catStats[cat].score -= neg;
    }
  });

  const attempted = correct + wrong;
  const score = Number(((correct * pos) - (wrong * neg)).toFixed(2));
  const maxMarks = Number((activeQuestions.length * pos).toFixed(2));
  const pct = maxMarks > 0 ? Math.max(0, ((score / maxMarks) * 100)).toFixed(1) : '0.0';
  const acc = attempted > 0 ? ((correct / attempted) * 100).toFixed(1) : '0.0';

  const attemptRecord = {
    timestamp: new Date().toLocaleString(),
    score,
    maxMarks,
    correct,
    wrong,
    skipped,
    accuracy: `${acc}%`
  };

  saveAttemptToStore(pack.key, attemptRecord);
  document.getElementById('totalAttemptsCount').textContent = getTotalAttemptsCount();
  renderCatalog();

  const historyList = getHistoryStore()[pack.key] || [];
  const bestScore = Math.max(...historyList.map((r) => r.score));

  document.getElementById('resultQuizTitle').textContent = pack.title;
  document.getElementById('scoreValue').textContent = score;
  document.getElementById('scoreMaxLabel').textContent = `/ ${maxMarks} ${langMode === 'hi' ? 'अंक' : 'Marks'}`;
  document.getElementById('scorePct').textContent = `${pct}%`;
  document.getElementById('scoreAcc').textContent = `${acc}%`;
  document.getElementById('bestScoreVal').textContent = `${bestScore} / ${maxMarks}`;
  document.getElementById('resCorrect').textContent = correct;
  document.getElementById('resWrong').textContent = wrong;
  document.getElementById('resSkipped').textContent = skipped;
  document.getElementById('resAttempted').textContent = attempted;
  document.getElementById('lblCorrect').textContent = `${langMode === 'hi' ? 'सही' : 'Correct'} (+${pos})`;
  document.getElementById('lblWrong').textContent = `${langMode === 'hi' ? 'गलत' : 'Incorrect'} (-${neg})`;
  document.getElementById('lblSkipped').textContent = `${langMode === 'hi' ? 'छोड़े गए' : 'Unattempted'} (0)`;
  document.getElementById('lblAttempted').textContent = langMode === 'hi' ? 'प्रयास किए गए' : 'Attempted';

  document.getElementById('categoryBreakdown').innerHTML = Object.entries(catStats).map(([catName, st]) => `
    <div class="breakdown-item">
      <strong>${escapeHtml(catName)}</strong>
      <span>${st.correct}/${st.total} ${langMode === 'hi' ? 'सही' : 'Correct'} • ${st.wrong} ${langMode === 'hi' ? 'गलत' : 'Wrong'} • <strong>${Number(st.score.toFixed(2))} ${langMode === 'hi' ? 'अंक' : 'pts'}</strong></span>
    </div>
  `).join('');

  document.getElementById('attemptHistoryList').innerHTML = historyList.map((rec, i) => `
    <div class="history-row">
      <span><strong>#${historyList.length - i}</strong> - ${escapeHtml(rec.timestamp)}</span>
      <span><strong>${rec.score} / ${rec.maxMarks}</strong> (${rec.accuracy} ${langMode === 'hi' ? 'सटीकता' : 'acc'})</span>
    </div>
  `).join('');

  showView('resultView');
}

document.getElementById('finishTestBtn').addEventListener('click', submitQuiz);

document.getElementById('reviewAnswersBtn').addEventListener('click', () => {
  isReviewMode = true;
  qIndex = 0;
  document.getElementById('finishTestBtn').classList.add('hidden');
  showView('examView');
  renderQuestion();
});

document.getElementById('retakeQuizBtn').addEventListener('click', () => {
  beginQuiz(activeQuizIndex);
});

document.getElementById('backHomeBtn').addEventListener('click', () => {
  showView('homeView');
});

document.getElementById('exitExamBtn').addEventListener('click', () => {
  clearInterval(timerId);
  showView('homeView');
});

document.getElementById('brandHomeBtn').addEventListener('click', () => {
  clearInterval(timerId);
  showView('homeView');
});

applyUiLanguage();
loadAllQuizzes();
