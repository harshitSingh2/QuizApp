let quizzes = [];
let currentQuiz = [];
let currentIndex = 0;
let userAnswers = {};
let reviewMode = false;
let langMode = 'both'; // 'both' | 'en' | 'hi'
let timerInterval = null;
let secondsLeft = 120 * 60;
let deferredPrompt = null;

// Register Service Worker for Mobile App Install
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// Handle "Install App" button prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('installBtn').classList.remove('hidden');
});

document.getElementById('installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  document.getElementById('installBtn').classList.add('hidden');
});

// Auto-discover quiz1.json, quiz2.json, quiz3.json ... sequentially
async function discoverQuizzes() {
  const grid = document.getElementById('quizGrid');
  let i = 1;
  while (true) {
    const path = `quizzes/quiz${i}.json`;
    try {
      const res = await fetch(path);
      if (!res.ok) break;
      const data = await res.json();
      quizzes.push({
        id: i,
        title: `UP TET 2026 — Mock Test #${i}`,
        file: path,
        questions: data
      });
      i++;
    } catch {
      break;
    }
  }

  if (quizzes.length === 0) {
    grid.innerHTML = `<p>No quizzes found. Upload <code>quizzes/quiz1.json</code> to start.</p>`;
    return;
  }

  grid.innerHTML = quizzes.map((q, idx) => `
    <div class="quiz-item">
      <div>
        <h3>${q.title}</h3>
        <p>${q.questions.length} Questions • ${q.questions.length * 3} Marks • Bilingual</p>
      </div>
      <button class="btn-primary" onclick="startQuiz(${idx})">Start Test →</button>
    </div>
  `).join('');
}

function formatText(obj) {
  if (!obj) return '';
  const en = (obj.en || '').trim();
  const hi = (obj.hi || '').trim();
  if (en && !hi) return en; // Pure English section (Q51-Q60)
  if (hi && !en) return hi; // Pure Hindi/Sanskrit section (Q31-Q50)
  if (langMode === 'en') return en;
  if (langMode === 'hi') return hi;
  return `${en}<span class="q-hi">${hi}</span>`;
}

function startQuiz(idx) {
  currentQuiz = quizzes[idx].questions;
  currentIndex = 0;
  userAnswers = {};
  reviewMode = false;
  secondsLeft = currentQuiz.length * 60;

  document.getElementById('homeScreen').classList.add('hidden');
  document.getElementById('resultScreen').classList.add('hidden');
  document.getElementById('examScreen').classList.remove('hidden');

  startTimer();
  renderQuestion();
}

function startTimer() {
  clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (reviewMode) return;
    secondsLeft--;
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    document.getElementById('timer').textContent = `${mins}:${secs}`;
    if (secondsLeft <= 0) submitQuiz();
  }, 1000);
}

function renderQuestion() {
  const q = currentQuiz[currentIndex];
  document.getElementById('qCounter').textContent = `Q ${currentIndex + 1} / ${currentQuiz.length}`;
  document.getElementById('qCategory').textContent = q.category;
  document.getElementById('qDifficulty').textContent = q.difficulty;
  document.getElementById('questionText').innerHTML = formatText(q.question);

  const selected = userAnswers[currentIndex];
  const optionsList = document.getElementById('optionsList');
  optionsList.innerHTML = ['A', 'B', 'C', 'D'].map((key) => {
    let cls = 'option-btn';
    if (reviewMode) {
      if (key === q.correct_option) cls += ' correct';
      else if (key === selected) cls += ' wrong';
    } else if (key === selected) {
      cls += ' selected';
    }
    return `
      <button class="${cls}" onclick="selectOption('${key}')" ${reviewMode ? 'disabled' : ''}>
        <span class="opt-key">(${key})</span>
        <div>${formatText(q.options[key])}</div>
      </button>
    `;
  }).join('');

  const expBox = document.getElementById('explanationBox');
  if (reviewMode) {
    expBox.classList.remove('hidden');
    expBox.innerHTML = `<strong>Solution:</strong><br>${formatText(q.explanation)}`;
  } else {
    expBox.classList.add('hidden');
  }
}

function selectOption(key) {
  if (reviewMode) return;
  userAnswers[currentIndex] = key;
  renderQuestion();
}

document.getElementById('prevBtn').onclick = () => {
  if (currentIndex > 0) { currentIndex--; renderQuestion(); }
};
document.getElementById('nextBtn').onclick = () => {
  if (currentIndex < currentQuiz.length - 1) { currentIndex++; renderQuestion(); }
};
document.getElementById('clearBtn').onclick = () => {
  if (!reviewMode) { delete userAnswers[currentIndex]; renderQuestion(); }
};

document.getElementById('langToggle').onclick = () => {
  langMode = langMode === 'both' ? 'en' : langMode === 'en' ? 'hi' : 'both';
  document.getElementById('langToggle').textContent =
    langMode === 'both' ? 'EN / हिंदी' : langMode === 'en' ? 'English' : 'हिंदी';
  if (!document.getElementById('examScreen').classList.contains('hidden')) renderQuestion();
};

document.getElementById('paletteBtn').onclick = () => {
  const grid = document.getElementById('paletteGrid');
  grid.innerHTML = currentQuiz.map((_, i) => {
    const cls = `pal-btn ${userAnswers[i] ? 'answered' : ''} ${i === currentIndex ? 'current' : ''}`;
    return `<button class="${cls}" onclick="jumpTo(${i})">${i + 1}</button>`;
  }).join('');
  document.getElementById('paletteModal').classList.remove('hidden');
};
document.getElementById('closePalette').onclick = () => document.getElementById('paletteModal').classList.add('hidden');

function jumpTo(i) {
  currentIndex = i;
  document.getElementById('paletteModal').classList.add('hidden');
  renderQuestion();
}

function submitQuiz() {
  clearInterval(timerInterval);
  let correct = 0, wrong = 0, skipped = 0;

  currentQuiz.forEach((q, i) => {
    const ans = userAnswers[i];
    if (!ans) skipped++;
    else if (ans === q.correct_option) correct++;
    else wrong++;
  });

  const score = (correct * 3) - (wrong * 1);
  const attempted = correct + wrong;
  const accuracy = attempted ? Math.round((correct / attempted) * 100) : 0;

  document.getElementById('finalScore').textContent = score;
  document.getElementById('statCorrect').textContent = correct;
  document.getElementById('statWrong').textContent = wrong;
  document.getElementById('statSkipped').textContent = skipped;
  document.getElementById('statAccuracy').textContent = `${accuracy}%`;

  document.getElementById('examScreen').classList.add('hidden');
  document.getElementById('resultScreen').classList.remove('hidden');
}

document.getElementById('submitQuizBtn').onclick = submitQuiz;
document.getElementById('reviewBtn').onclick = () => {
  reviewMode = true;
  currentIndex = 0;
  document.getElementById('resultScreen').classList.add('hidden');
  document.getElementById('examScreen').classList.remove('hidden');
  renderQuestion();
};
document.getElementById('homeBtn').onclick = () => {
  document.getElementById('resultScreen').classList.add('hidden');
  document.getElementById('homeScreen').classList.remove('hidden');
};

discoverQuizzes();