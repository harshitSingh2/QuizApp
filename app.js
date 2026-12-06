const STORAGE_KEY = 'all_in_one_quiz_hub_history_v2';

let quizPacks = [];
let activeQuizIndex = 0;
let activeQuestions = [];
let qIndex = 0;
let selectedMap = {};
let isReviewMode = false;
let langMode = 'both'; // 'both' | 'en' | 'hi'
let timerId = null;
let remainingSec = 120 * 60;
let deferredInstallPrompt = null;

const UI_TEXT = {
  en: {
    portalTitle: 'All in One Quiz Hub',
    portalSubtitle: 'All in One Mock Portal',
    installBtnLabel: 'Install App',
    heroTag: 'UNLIMITED ATTEMPTS',
    heroHeading: 'Practice Every Quiz Pack at Your Own Pace',
    heroDesc: 'Upload quiz1.json, quiz2.json, and more into the quizzes folder. Attempt any quiz unlimited times with detailed scorecards.',
    packsLabel: 'Quiz Packs',
    attemptsLabel: 'Total Attempts',
    availableTitle: 'Available Quizzes',
    refreshBtn: 'Reload JSONs',
    startBtn: 'Start Quiz',
    retakeBtn: 'Attempt Again',
    bestPrefix: 'Best Score: ',
    noBest: 'Not attempted yet',
    scoreMaxLabel: 'Score (+3 / -1)',
    pctLabel: 'Percentage',
    accLabel: 'Accuracy',
    bestLabel: 'Best Attempt',
    lblCorrect: 'Correct (+3)',
    lblWrong: 'Incorrect (-1)',
    lblSkipped: 'Unattempted (0)',
    lblAttempted: 'Attempted',
    reviewAnswersBtn: 'Review Explanations',
    retakeQuizBtn: 'Attempt Again (Unlimited)',
    backHomeBtn: 'All Quizzes',
    breakdownHeading: 'Subject & Topic Breakdown',
    historyHeading: 'Attempt History for This Quiz'
  },
  hi: {
    portalTitle: 'ऑल इन वन क्विज़ हब',
    portalSubtitle: 'ऑल इन वन मॉक पोर्टल',
    installBtnLabel: 'ऐप इंस्टॉल करें',
    heroTag: 'असीमित प्रयास',
    heroHeading: 'अपनी गति से हर क्विज़ पैक का अभ्यास करें',
    heroDesc: 'quizzes फ़ोल्डर में quiz1.json, quiz2.json आदि फ़ाइलें रखें। किसी भी क्विज़ को असीमित बार हल करें और विस्तृत स्कोरकार्ड देखें।',
    packsLabel: 'क्विज़ पैक',
    attemptsLabel: 'कुल प्रयास',
    availableTitle: 'उपलब्ध क्विज़',
    refreshBtn: 'JSON रीलोड करें',
    startBtn: 'क्विज़ शुरू करें',
    retakeBtn: 'पुनः प्रयास करें',
    bestPrefix: 'सर्वश्रेष्ठ स्कोर: ',
    noBest: 'अभी प्रयास नहीं किया गया',
    scoreMaxLabel: 'प्राप्तांक (+3 / -1)',
    pctLabel: 'प्रतिशत',
    accLabel: 'सटीकता',
    bestLabel: 'सर्वश्रेष्ठ प्रयास',
    lblCorrect: 'सही (+3)',
    lblWrong: 'गलत (-1)',
    lblSkipped: 'छोड़े गए (0)',
    lblAttempted: 'प्रयास किए गए',
    reviewAnswersBtn: 'व्याख्या देखें',
    retakeQuizBtn: 'पुनः प्रयास करें (असीमित)',
    backHomeBtn: 'सभी क्विज़',
    breakdownHeading: 'विषय एवं टॉपिक विवरण',
    historyHeading: 'इस क्विज़ का प्रयास इतिहास'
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

// Service Worker registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// PWA Install Button logic (always visible in navbar; triggers native prompt if available, else opens mobile guide)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

document.getElementById('navbarInstallBtn').addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  } else {
    document.getElementById('installModal').classList.remove('hidden');
  }
});

document.getElementById('closeInstallModalBtn').addEventListener('click', () => {
  document.getElementById('installModal').classList.add('hidden');
});

function applyUiLanguage() {
  const dict = langMode === 'hi' ? UI_TEXT.hi : UI_TEXT.en;
  document.getElementById('portalTitle').textContent = dict.portalTitle;
  document.getElementById('portalSubtitle').textContent = dict.portalSubtitle;
  document.getElementById('installBtnLabel').textContent = dict.installBtnLabel;
  document.getElementById('heroTag').textContent = dict.heroTag;
  document.getElementById('heroHeading').textContent = dict.heroHeading;
  document.getElementById('heroDesc').textContent = dict.heroDesc;
  document.getElementById('packsLabel').textContent = dict.packsLabel;
  document.getElementById('attemptsLabel').textContent = dict.attemptsLabel;
  document.getElementById('availableTitle').textContent = dict.availableTitle;
  document.getElementById('refreshQuizzesBtn').textContent = dict.refreshBtn;
  document.getElementById('scoreMaxLabel').textContent = dict.scoreMaxLabel;
  document.getElementById('pctLabel').textContent = dict.pctLabel;
  document.getElementById('accLabel').textContent = dict.accLabel;
  document.getElementById('bestLabel').textContent = dict.bestLabel;
  document.getElementById('lblCorrect').textContent = dict.lblCorrect;
  document.getElementById('lblWrong').textContent = dict.lblWrong;
  document.getElementById('lblSkipped').textContent = dict.lblSkipped;
  document.getElementById('lblAttempted').textContent = dict.lblAttempted;
  document.getElementById('reviewAnswersBtn').textContent = dict.reviewAnswersBtn;
  document.getElementById('retakeQuizBtn').textContent = dict.retakeQuizBtn;
  document.getElementById('backHomeBtn').textContent = dict.backHomeBtn;
  document.getElementById('breakdownHeading').textContent = dict.breakdownHeading;
  document.getElementById('historyHeading').textContent = dict.historyHeading;
}

document.querySelectorAll('.lang-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.lang-pill').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    langMode = btn.dataset.lang;
    applyUiLanguage();
    renderCatalog();
    if (!document.getElementById('examView').classList.contains('hidden')) {
      renderQuestion();
    }
  });
});

function formatBilingualField(obj) {
  if (!obj) return '';
  const en = (obj.en || '').trim();
  const hi = (obj.hi || '').trim();
  if (en && !hi) return escapeHtml(en);
  if (hi && !en) return escapeHtml(hi);
  if (langMode === 'en') return escapeHtml(en);
  if (langMode === 'hi') return escapeHtml(hi);
  return `${escapeHtml(en)}<span class="bilingual-hi">${escapeHtml(hi)}</span>`;
}

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function loadAllQuizzes() {
  const catalogEl = document.getElementById('quizCatalog');
  catalogEl.innerHTML = `<div class="skeleton-card">Loading quizzes...</div>`;
  quizPacks = [];

  let fileNames = [];
  try {
    const listRes = await fetch('quizzes/list.json', { cache: 'no-store' });
    if (listRes.ok) {
      const listData = await listRes.json();
      if (Array.isArray(listData.quizzes)) {
        fileNames = listData.quizzes;
      }
    }
  } catch {
    // Fallback below if list.json is missing
  }

  if (fileNames.length > 0) {
    for (let i = 0; i < fileNames.length; i++) {
      const fname = fileNames[i];
      try {
        const res = await fetch(`quizzes/${fname}`, { cache: 'no-store' });
        if (!res.ok) continue;
        const items = await res.json();
        if (Array.isArray(items) && items.length > 0) {
          const numMatch = fname.match(/(\d+)/);
          const num = numMatch ? Number(numMatch[1]) : i + 1;
          quizPacks.push({
            key: fname.replace('.json', ''),
            number: num,
            fileName: fname,
            title: `Quiz ${num} Pack`,
            questions: items
          });
        }
      } catch {
        // Skip invalid JSON entry
      }
    }
  } else {
    let idx = 1;
    while (idx <= 50) {
      const fname = `quiz${idx}.json`;
      try {
        const response = await fetch(`quizzes/${fname}`, { cache: 'no-store' });
        if (!response.ok) break;
        const items = await response.json();
        if (Array.isArray(items) && items.length > 0) {
          quizPacks.push({
            key: `quiz${idx}`,
            number: idx,
            fileName: fname,
            title: `Quiz ${idx} Pack`,
            questions: items
          });
        }
        idx++;
      } catch {
        break;
      }
    }
  }

  document.getElementById('totalPacksCount').textContent = quizPacks.length;
  document.getElementById('totalAttemptsCount').textContent = getTotalAttemptsCount();
  renderCatalog();
}

function renderCatalog() {
  const catalogEl = document.getElementById('quizCatalog');
  const dict = langMode === 'hi' ? UI_TEXT.hi : UI_TEXT.en;
  const store = getHistoryStore();

  if (quizPacks.length === 0) {
    catalogEl.innerHTML = `
      <div class="quiz-card">
        <div>
          <span class="quiz-file-badge">quizzes/</span>
          <h4>No quiz JSON files found yet</h4>
          <p class="quiz-meta-text">Add quiz1.json, quiz2.json, etc. inside the quizzes folder and click Reload JSONs.</p>
        </div>
      </div>
    `;
    return;
  }

  catalogEl.innerHTML = quizPacks.map((pack, i) => {
    const past = store[pack.key] || [];
    const attemptNum = past.length;
    const best = attemptNum > 0 ? Math.max(...past.map((a) => a.score)) : null;
    const maxMarks = pack.questions.length * 3;
    const bestLabel = best !== null
      ? `${dict.bestPrefix}${best} / ${maxMarks}`
      : dict.noBest;

    return `
      <div class="quiz-card">
        <div>
          <div class="quiz-card-top">
            <span class="quiz-file-badge">${pack.fileName}</span>
            <span class="attempt-badge">${attemptNum} ${langMode === 'hi' ? 'प्रयास' : 'Attempts'}</span>
          </div>
          <h4>${langMode === 'hi' ? `क्विज़ ${pack.number} पैक` : pack.title}</h4>
          <p class="quiz-meta-text">${pack.questions.length} ${langMode === 'hi' ? 'प्रश्न' : 'Questions'} • ${maxMarks} ${langMode === 'hi' ? 'अंक' : 'Marks'} • ${langMode === 'hi' ? 'असीमित प्रयास' : 'Unlimited Attempts'}</p>
        </div>
        <div class="quiz-card-footer">
          <span class="best-chip">${bestLabel}</span>
          <button class="btn-primary" type="button" onclick="beginQuiz(${i})">
            ${attemptNum > 0 ? dict.retakeBtn : dict.startBtn} →
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function showView(viewId) {
  ['homeView', 'examView', 'resultView'].forEach((id) => {
    document.getElementById(id).classList.toggle('hidden', id !== viewId);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function beginQuiz(packIdx) {
  activeQuizIndex = packIdx;
  const pack = quizPacks[packIdx];
  activeQuestions = pack.questions;
  qIndex = 0;
  selectedMap = {};
  isReviewMode = false;

  const pastCount = (getHistoryStore()[pack.key] || []).length;
  remainingSec = Math.max(10, activeQuestions.length) * 60;

  document.getElementById('activeQuizBadge').textContent = `${pack.fileName} - ${pack.title}`;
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

  document.getElementById('qNumBadge').textContent = `Q ${qIndex + 1} / ${total}`;
  document.getElementById('qCatBadge').textContent = q.category || 'General';
  document.getElementById('qDiffBadge').textContent = q.difficulty || 'medium';

  const statusBadge = document.getElementById('qStatusBadge');
  if (isReviewMode) {
    if (!userChoice) {
      statusBadge.textContent = langMode === 'hi' ? 'छोड़ा गया' : 'Unattempted';
    } else if (userChoice === q.correct_option) {
      statusBadge.textContent = langMode === 'hi' ? 'सही (+3)' : 'Correct (+3)';
    } else {
      statusBadge.textContent = langMode === 'hi' ? 'गलत (-1)' : 'Incorrect (-1)';
    }
  } else {
    statusBadge.textContent = userChoice
      ? (langMode === 'hi' ? 'उत्तर अंकित' : 'Answered')
      : (langMode === 'hi' ? 'अनुत्तरित' : 'Unanswered');
  }

  document.getElementById('progressFill').style.width = `${Math.round(((qIndex + 1) / total) * 100)}%`;
  document.getElementById('questionBody').innerHTML = formatBilingualField(q.question);

  const optionsContainer = document.getElementById('optionsContainer');
  optionsContainer.innerHTML = ['A', 'B', 'C', 'D'].map((letter) => {
    const optObj = (q.options && q.options[letter]) || { en: '', hi: '' };
    let extraClass = '';
    if (isReviewMode) {
      if (letter === q.correct_option) extraClass = 'correct';
      else if (letter === userChoice) extraClass = 'wrong';
    } else if (letter === userChoice) {
      extraClass = 'selected';
    }

    return `
      <button type="button" class="option-card ${extraClass}" onclick="pickOption('${letter}')" ${isReviewMode ? 'disabled' : ''}>
        <span class="opt-letter">${letter}</span>
        <div>${formatBilingualField(optObj)}</div>
      </button>
    `;
  }).join('');

  const reviewBox = document.getElementById('reviewExplanation');
  if (isReviewMode) {
    reviewBox.classList.remove('hidden');
    const correctLabel = langMode === 'hi' ? 'सही उत्तर' : 'Correct Answer';
    const expLabel = langMode === 'hi' ? 'व्याख्या' : 'Explanation';
    reviewBox.innerHTML = `<strong>${correctLabel}: (${q.correct_option})</strong><br><strong>${expLabel}:</strong><br>${formatBilingualField(q.explanation)}`;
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
      catStats[cat].score += 3;
    } else {
      wrong++;
      catStats[cat].wrong++;
      catStats[cat].score -= 1;
    }
  });

  const attempted = correct + wrong;
  const score = (correct * 3) - (wrong * 1);
  const maxMarks = activeQuestions.length * 3;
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

  document.getElementById('resultQuizTitle').textContent = `${pack.fileName} - ${pack.title}`;
  document.getElementById('scoreValue').textContent = score;
  document.getElementById('scoreMaxLabel').textContent = `/ ${maxMarks} ${langMode === 'hi' ? 'अंक' : 'Marks'}`;
  document.getElementById('scorePct').textContent = `${pct}%`;
  document.getElementById('scoreAcc').textContent = `${acc}%`;
  document.getElementById('bestScoreVal').textContent = `${bestScore} / ${maxMarks}`;
  document.getElementById('resCorrect').textContent = correct;
  document.getElementById('resWrong').textContent = wrong;
  document.getElementById('resSkipped').textContent = skipped;
  document.getElementById('resAttempted').textContent = attempted;

  document.getElementById('categoryBreakdown').innerHTML = Object.entries(catStats).map(([catName, st]) => `
    <div class="breakdown-item">
      <strong>${escapeHtml(catName)}</strong>
      <span>${st.correct}/${st.total} ${langMode === 'hi' ? 'सही' : 'Correct'} • ${st.wrong} ${langMode === 'hi' ? 'गलत' : 'Wrong'} • <strong>${st.score} ${langMode === 'hi' ? 'अंक' : 'pts'}</strong></span>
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

document.getElementById('refreshQuizzesBtn').addEventListener('click', loadAllQuizzes);

applyUiLanguage();
loadAllQuizzes();
