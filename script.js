// =============================================
//  script.js — QuizGen Full Stack
//  يربط الواجهة الأمامية بـ PHP
// =============================================

// ---- حالة التطبيق ----
let currentUser = null;        // المستخدم المسجَّل حالياً
let currentQuiz = [];          // الأسئلة المولَّدة
let userAnswers = {};          // إجابات المستخدم
let quizSubmitted = false;     // هل تم تصحيح الاختبار؟
let savedQuizId = null;        // معرّف الاختبار بعد الحفظ في DB

// ---- عند تحميل الصفحة: تحقق من وجود مستخدم محفوظ ----
window.addEventListener('DOMContentLoaded', () => {
  const saved = localStorage.getItem('quizgen_user');
  if (saved) {
    currentUser = JSON.parse(saved);
    showMainApp();
  }

  // عدّاد الأحرف
  document.getElementById('lessonText').addEventListener('input', function() {
    document.getElementById('charCount').textContent = this.value.length;
  });

  // الضغط على Enter في حقول Auth
  document.getElementById('loginPass').addEventListener('keydown', e => { if(e.key==='Enter') doLogin(); });
  document.getElementById('regPass').addEventListener('keydown', e => { if(e.key==='Enter') doRegister(); });
});

// =============================================
//  ⬛ إدارة التبويبات (Login / Register)
// =============================================
function switchTab(tab) {
  document.getElementById('loginForm').style.display    = tab==='login'    ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab==='register' ? 'block' : 'none';
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    btn.classList.toggle('active', (i===0 && tab==='login') || (i===1 && tab==='register'));
  });
  clearAuthErrors();
}

function clearAuthErrors() {
  ['loginError','registerError'].forEach(id => {
    const el = document.getElementById(id);
    el.classList.remove('show');
    el.textContent = '';
  });
}

function showAuthError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.classList.add('show');
}

// =============================================
//  🔑 تسجيل الدخول (Login)
// =============================================
async function doLogin() {
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPass').value;

  if (!email || !password) { showAuthError('loginError', 'Enter your email and password ⚠️'); return; }

  setAuthLoading('login', true);

  try {
    // إرسال البيانات إلى auth.php
    const res = await fetch('auth.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'login', email, password })
    });

    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      // حفظ المستخدم في localStorage (لا يحتاج تسجيل دخول في كل مرة)
      localStorage.setItem('quizgen_user', JSON.stringify(currentUser));
      showMainApp();
      showToast('Hello ' + currentUser.username + '! 👋', 'success');
    } else {
      showAuthError('loginError', '❌ ' + data.message);
    }
  } catch (err) {
    showAuthError('loginError', 'Server connection error ❌');
  }

  setAuthLoading('login', false);
}

// =============================================
//  📝 التسجيل (Register)
// =============================================
async function doRegister() {
  const username = document.getElementById('regUsername').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPass').value;

  if (!username || !email || !password) { showAuthError('registerError', 'All fields are required ⚠️'); return; }

  setAuthLoading('register', true);

  try {
    const res = await fetch('auth.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'register', username, email, password })
    });

    const data = await res.json();

    if (data.success) {
      currentUser = data.user;
      localStorage.setItem('quizgen_user', JSON.stringify(currentUser));
      showMainApp();
      showToast('Your account has been successfully created! 🎉', 'success');
    } else {
      showAuthError('registerError', '❌ ' + data.message);
    }
  } catch (err) {
    showAuthError('registerError', 'Server connection error ❌');
  }

  setAuthLoading('register', false);
}

// =============================================
//  🚪 تسجيل الخروج
// =============================================
function doLogout() {
  currentUser = null;
  localStorage.removeItem('quizgen_user');
  document.getElementById('mainApp').style.display    = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('loginEmail').value = '';
  document.getElementById('loginPass').value  = '';
  showToast('Logged out', 'info');
}

// =============================================
//  🏠 عرض التطبيق الرئيسي
// =============================================
function showMainApp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('mainApp').style.display    = 'block';
  document.getElementById('welcomeUser').textContent  = '👤 ' + currentUser.username;
}

function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + name).style.display = 'block';
  event.target.classList.add('active');

  if (name === 'history') loadHistory();
}

// =============================================
//  ⚡ توليد الاختبار (JavaScript محلي)
// =============================================
function generateQuiz() {
  const text  = document.getElementById('lessonText').value.trim();
  const title = document.getElementById('lessonTitle').value.trim() || 'New test';
  const num   = parseInt(document.getElementById('numQuestions').value);
  const diff  = document.getElementById('difficulty').value;
  const types = [...document.querySelectorAll('input[name="qtype"]:checked')].map(c => c.value);

  if (!text)           { showToast('Enter the lesson text ⚠️', 'error'); return; }
  if (text.length < 50){ showToast('The text is very short ⚠️', 'error'); return; }
  if (!types.length)   { showToast('Choose at least one type ⚠️', 'error'); return; }

  setGenLoading(true);
  savedQuizId = null;
  document.getElementById('saveStatus').style.display = 'none';

  setTimeout(() => {
    currentQuiz  = buildQuestions(text, num, types, diff);
    userAnswers  = {};
    quizSubmitted = false;
    renderQuiz(title, currentQuiz, diff);
    setGenLoading(false);
    document.getElementById('outputPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 800);
}

// =============================================
//  💾 حفظ الاختبار في قاعدة البيانات
// =============================================
async function saveQuizToDB() {
  if (!currentQuiz.length) { showToast('There in no test to memorize it⚠️', 'error'); return; }
  if (savedQuizId)         { showToast('The test is pre-saved ✅', 'info'); return; }

  const title   = document.getElementById('lessonTitle').value.trim() || 'New test';
  const content = document.getElementById('lessonText').value.trim();
  const diff    = document.getElementById('difficulty').value;

  document.getElementById('saveBtn').textContent = '⏳';

  try {
    // إرسال البيانات إلى Quizapi.php
    const res = await fetch('Quizapi.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action:     'save_quiz',
        user_id:    currentUser.id,
        title,
        content,
        difficulty: diff,
        questions:  currentQuiz   // مصفوفة الأسئلة الكاملة
      })
    });

    const data = await res.json();

    if (data.success) {
      savedQuizId = data.quiz_id;
      document.getElementById('saveStatus').style.display = 'inline';
      document.getElementById('saveBtn').textContent = '💾';
      showToast('The test was seved in the database ✅', 'success');
    } else {
      document.getElementById('saveBtn').textContent = '💾';
      showToast('❌ ' + data.message, 'error');
    }
  } catch (err) {
    document.getElementById('saveBtn').textContent = '💾';
    showToast('Server connection error ❌', 'error');
  }
}

// =============================================
//  📚 تحميل الاختبارات المحفوظة
// =============================================
async function loadHistory() {
  const list = document.getElementById('historyList');
  list.innerHTML = '<div class="empty-state"><p>Loading ...</p></div>';

  try {
    const res  = await fetch(`Quizapi.php?action=get_my_quizzes&user_id=${currentUser.id}`);
    const data = await res.json();

    if (!data.success || !data.quizzes.length) {
      list.innerHTML = '<div class="empty-state"><div style="font-size:3rem;opacity:.3">📭</div><p>لا توجد اختبارات محفوظة بعد</p></div>';
      return;
    }

    const diffMap = { easy: 'Easy🟢', medium: 'Medium🟡', hard: 'Hard🔴' };

    list.innerHTML = data.quizzes.map(q => `
      <div class="history-card">
        <div class="hc-icon">📝</div>
        <div class="hc-info">
          <div class="hc-title">${escHtml(q.title)}</div>
          <div class="hc-meta">
            <span>${q.question_count} Question</span>
            <span class="hc-badge">${diffMap[q.difficulty] || q.difficulty}</span>
            <span>${formatDate(q.created_at)}</span>
          </div>
        </div>
        <button class="btn-load-quiz" onclick="loadQuizFromDB(${q.id})">Run</button>
      </div>
    `).join('');

  } catch (err) {
    list.innerHTML = '<div class="empty-state"><p>Server connection error ❌</p></div>';
  }
}

// =============================================
//  ▶ تحميل اختبار من DB وعرضه
// =============================================
async function loadQuizFromDB(quizId) {
  try {
    const res  = await fetch(`Quizapi.php?action=get_quiz&quiz_id=${quizId}`);
    const data = await res.json();

    if (!data.success) { showToast('❌ ' + data.message, 'error'); return; }

    // تحويل بيانات DB إلى صيغة الاختبار
    currentQuiz = data.questions.map((q, i) => ({
      id:       i,
      type:     q.type,
      question: q.question_text,
      options:  q.options || [],
      correct:  q.correct
    }));

    savedQuizId  = quizId;
    userAnswers  = {};
    quizSubmitted = false;

    showPage('generator');
    document.querySelectorAll('.nav-btn')[0].classList.add('active');
    document.querySelectorAll('.nav-btn')[1].classList.remove('active');

    renderQuiz(data.quiz.title, currentQuiz, data.quiz.difficulty);
    document.getElementById('saveStatus').style.display = 'inline';
    showToast('The test was loaded✅', 'success');

  } catch(err) {
    showToast('Test loading error ❌', 'error');
  }
}

// =============================================
//  📊 حفظ نتيجة الاختبار
// =============================================
async function saveResult(correct, total) {
  if (!savedQuizId || !currentUser) return;

  try {
    await fetch('Quizapi.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action:  'save_result',
        user_id: currentUser.id,
        quiz_id: savedQuizId,
        score:   correct,
        total
      })
    });
  } catch(e) { /* صامت */ }
}

// =============================================
//  🔨 بناء الأسئلة (منطق محلي)
// =============================================
function buildQuestions(text, num, types, difficulty) {
  const sentences = extractSentences(text);
  const keywords  = extractKeywords(text, difficulty);
  const questions = [];
  const cycle     = (i) => types[i % types.length];

  for (let i = 0; i < num; i++) {
    const type = cycle(i);
    let q = null;
    switch(type) {
      case 'qcm':       q = makeQCM(sentences, keywords, i);       break;
      case 'truefalse': q = makeTrueFalse(sentences, i);           break;
      case 'fill':      q = makeFill(sentences, keywords, i);      break;
      case 'short':     q = makeShort(sentences, i);               break;
      default:          q = makeQCM(sentences, keywords, i);
    }
    if (q) questions.push({ ...q, id: i });
  }
  return questions;
}

function extractSentences(text) {
  return text.split(/[.!?؟،\n]+/).map(s => s.trim()).filter(s => s.length > 20 && s.split(' ').length > 4);
}

function extractKeywords(text, difficulty) {
  const stop = new Set(['في','من','إلى','على','عن','مع','هذا','هذه','ذلك','تلك','التي','الذي','كما','ما','هي','هو','أن','إن','كان','قد','لا','لم','لن','و','ف','ب','ل','ك','ثم','بعد','قبل','كل','حتى','لكن','أيضا','حيث','عند']);
  const words = text.match(/[\u0600-\u06FFa-zA-Z]{4,}/g) || [];
  const freq = {};
  words.forEach(w => { const l=w.toLowerCase(); if(!stop.has(l)) freq[l]=(freq[l]||0)+1; });
  let sorted = Object.entries(freq).sort((a,b)=>b[1]-a[1]).map(e=>e[0]);
  if (difficulty==='easy') return sorted.slice(0,30);
  if (difficulty==='medium') return sorted.slice(0,60);
  return sorted.slice(5);
}

function makeQCM(sentences, keywords, idx) {
  if (!sentences.length || !keywords.length) return fallbackQCM(idx);
  const sent  = sentences[idx % sentences.length];
  const words = sent.split(' ').filter(w=>w.length>3);
  if (!words.length) return fallbackQCM(idx);
  const correct    = words[Math.floor(words.length/2)].replace(/[،.!؟:]/g,'');
  const question   = sent.replace(correct, '___');
  const distractors = keywords.filter(k=>k!==correct.toLowerCase()&&k.length>2).slice(0,3);
  while(distractors.length<3) distractors.push(['مفهوم','نظام','أساس','مركز'][distractors.length]);
  return { type:'qcm', question:`أكمل: "${question}"`, options:shuffle([correct,...distractors.slice(0,3)]), correct };
}

function makeTrueFalse(sentences, idx) {
  if (!sentences.length) return { type:'truefalse', question:'الدراسة المنتظمة تحسّن الأداء.', correct:'true' };
  const sent   = sentences[idx % sentences.length];
  const isTrue = Math.random() > 0.45;
  if (isTrue) return { type:'truefalse', question:sent, correct:'true' };
  return { type:'truefalse', question:falsify(sent), correct:'false' };
}

function falsify(s) {
  const pairs = [['دائماً','أبداً'],['كل','لا شيء من'],['أكبر','أصغر'],['قبل','بعد'],['يزيد','ينقص'],['كان','لم يكن']];
  for (const [a,b] of pairs) if (s.includes(a)) return s.replace(a,b);
  return  s;
}

function makeFill(sentences, keywords, idx) {
  if (!sentences.length) return { type:'fill', question:'الطالب المجتهد يحقق _____ أفضل.', correct:'نتائج' };
  const sent = sentences[idx % sentences.length];
  const kws  = keywords.filter(k=>sent.toLowerCase().includes(k));
  if (!kws.length) return makeShort(sentences, idx);
  const regex   = new RegExp(`[\\u0600-\\u06FF]*${kws[0]}[\\u0600-\\u06FF]*`,'i');
  const match   = sent.match(regex);
  const correct = match ? match[0].replace(/[،.!؟:]/g,'') : kws[0];
  return { type:'fill', question:`أكمل الفراغ: "${sent.replace(regex,'_____')}"`, correct };
}

function makeShort(sentences, idx) {
  if (!sentences.length) return { type:'short', question:'ما الكلمة التي تعني اكتساب المعرفة؟', correct:'الدراسة' };
  const sent    = sentences[idx % sentences.length];
  const words   = sent.split(' ');
  const correct = words[words.length-1].replace(/[،.!؟:]/g,'');
  return { type:'short', question:`ما الكلمة التي تكمل: "${words.slice(0,-1).join(' ')}"`, correct };
}

function fallbackQCM(idx) {
  const d = [
    {q:'ما هدف الدراسة؟', a:'اكتساب المعرفة'},
    {q:'ما أهمية المراجعة؟', a:'تثبيت المعلومات'},
    {q:'ما دور التمارين؟', a:'تعزيز الفهم'},
  ][idx%3];
  return { type:'qcm', question:d.q, options:shuffle([d.a,'لا شيء','خيار آخر','جميع ما سبق']).slice(0,4), correct:d.a };
}

// =============================================
//  🖼️ عرض الاختبار
// =============================================
function renderQuiz(title, questions, diff) {
  document.getElementById('emptyState').style.display   = 'none';
  document.getElementById('quizOutput').style.display   = 'block';
  document.getElementById('resultsPanel').style.display = 'none';
  document.getElementById('submitZone').style.display   = 'block';
  document.getElementById('quizTitle').textContent      = title;

  const diffMap = {easy:'سهل 🟢', medium:'متوسط 🟡', hard:'صعب 🔴'};
  document.getElementById('metaCount').textContent = `${questions.length} سؤال`;
  document.getElementById('metaDiff').textContent  = diffMap[diff] || '';

  const container = document.getElementById('questionsContainer');
  container.innerHTML = '';

  questions.forEach((q, i) => {
    const card = document.createElement('div');
    card.className = 'question-card';
    card.style.animationDelay = `${i*0.06}s`;

    const badges = { qcm:'<span class="q-type-badge badge-qcm">QCM</span>', truefalse:'<span class="q-type-badge badge-tf">صح/خطأ</span>', fill:'<span class="q-type-badge badge-fill">ملء الفراغ</span>', short:'<span class="q-type-badge badge-short">قصيرة</span>' };

    let body = '';
    if (q.type === 'qcm') {
      body = `<div class="options-list">` + (q.options||[]).map((opt,oi) =>
        `<button class="option-btn" data-q="${i}" data-val="${escHtml(opt)}" onclick="selectOption(this,${i},'${escHtml(opt)}')">
          <span class="option-letter">${['أ','ب','ج','د'][oi]}</span>${escHtml(opt)}</button>`
      ).join('') + `</div>`;
    } else if (q.type === 'truefalse') {
      body = `<div class="tf-btns">
        <button class="tf-btn" data-q="${i}" data-val="true" onclick="selectTF(this,${i},'true')">✅ صحيح</button>
        <button class="tf-btn" data-q="${i}" data-val="false" onclick="selectTF(this,${i},'false')">❌ خطأ</button>
      </div>`;
    } else if (q.type === 'fill') {
      body = `<input type="text" class="fill-input" id="fill-${i}" placeholder="اكتب إجابتك..." oninput="saveAnswer(${i},this.value)"/>`;
    } else {
      body = `<textarea class="short-input" id="short-${i}" rows="2" placeholder="إجابتك..." oninput="saveAnswer(${i},this.value)"></textarea>`;
    }

    card.innerHTML = `
      <div class="q-header">
        <div class="q-num">${i+1}</div>
        <div class="q-text">${escHtml(q.question)}</div>
        ${badges[q.type]||''}
      </div>
      ${body}
      <div class="feedback" id="feedback-${i}" style="display:none"></div>`;
    container.appendChild(card);
  });
}

// ---- التفاعل ----
function selectOption(btn, qIdx, val) {
  if (quizSubmitted) return;
  document.querySelectorAll(`.option-btn[data-q="${qIdx}"]`).forEach(b=>b.classList.remove('selected'));
  btn.classList.add('selected');
  userAnswers[qIdx] = val;
}
function selectTF(btn, qIdx, val) {
  if (quizSubmitted) return;
  document.querySelectorAll(`.tf-btn[data-q="${qIdx}"]`).forEach(b=>b.classList.remove('selected'));
  btn.classList.add('selected');
  userAnswers[qIdx] = val;
}
function saveAnswer(qIdx, val) { userAnswers[qIdx] = val.trim(); }

// =============================================
//  ✅ تصحيح الاختبار
// =============================================
function submitQuiz() {
  if (quizSubmitted) return;
  quizSubmitted = true;

  let correct = 0;
  currentQuiz.forEach((q, i) => {
    const ua = (userAnswers[i]||'').toString().trim().toLowerCase();
    const ca = q.correct.toString().trim().toLowerCase();
    const ok = checkAnswer(ua, ca, q.type);
    if (ok) correct++;

    const fb = document.getElementById(`feedback-${i}`);
    fb.style.display = 'block';
    fb.className = `feedback ${ok?'correct':'wrong'}`;
    fb.textContent = ok ? '✅ إجابة صحيحة!' : `❌ الإجابة: ${q.correct}`;

    if (q.type==='qcm') {
      document.querySelectorAll(`.option-btn[data-q="${i}"]`).forEach(b => {
        b.disabled = true;
        const v = b.getAttribute('data-val').toLowerCase();
        if (v===ca) b.classList.add('correct-answer');
        else if (b.classList.contains('selected')) b.classList.add('wrong-answer');
      });
    } else if (q.type==='truefalse') {
      document.querySelectorAll(`.tf-btn[data-q="${i}"]`).forEach(b => {
        b.disabled = true;
        if (b.getAttribute('data-val')===ca) b.classList.add('correct-answer');
        else if (b.classList.contains('selected')) b.classList.add('wrong-answer');
      });
    } else {
      const inp = document.getElementById(`fill-${i}`) || document.getElementById(`short-${i}`);
      if (inp) { inp.disabled=true; inp.classList.add(ok?'correct-answer':'wrong-answer'); }
    }
  });

  document.getElementById('submitZone').style.display = 'none';
  showResults(correct, currentQuiz.length);
  saveResult(correct, currentQuiz.length); // حفظ النتيجة في DB
}

function checkAnswer(u, c, type) {
  if (!u) return false;
  if (type==='truefalse') return u===c;
  return u===c || c.includes(u) || u.includes(c) || levenshtein(u,c)<=2;
}

function showResults(correct, total) {
  const panel = document.getElementById('resultsPanel');
  panel.style.display = 'flex';
  const pct = Math.round((correct/total)*100);
  document.getElementById('scorePercent').textContent  = pct+'%';
  document.getElementById('correctCount').textContent  = correct;
  document.getElementById('wrongCount').textContent    = total-correct;
  setTimeout(()=>{
    const offset = 264 - (pct/100)*264;
    const circle = document.getElementById('scoreCircle');
    circle.style.strokeDashoffset = offset;
    circle.style.stroke = pct>=80 ? '#43e97b' : pct>=50 ? '#ffc400' : '#ff6584';
  }, 100);
  panel.scrollIntoView({ behavior:'smooth', block:'nearest' });
}

function retryQuiz() {
  quizSubmitted = false;
  userAnswers   = {};
  const title = document.getElementById('quizTitle').textContent;
  const diff  = document.getElementById('difficulty').value;
  renderQuiz(title, currentQuiz, diff);
}

// =============================================
//  🛠️ أدوات مساعدة
// =============================================
function shuffle(arr) {
  const a=[...arr];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');
}

function levenshtein(a,b) {
  const m=a.length,n=b.length;
  const dp=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i===0?j:j===0?i:0));
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++) dp[i][j]=a[i-1]===b[j-1]?dp[i-1][j-1]:1+Math.min(dp[i-1][j],dp[i][j-1],dp[i-1][j-1]);
  return dp[m][n];
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('ar-DZ', { year:'numeric', month:'short', day:'numeric' });
}

function setAuthLoading(form, state) {
  const btnText = document.getElementById(form+'BtnText');
  const loader  = document.getElementById(form+'Loader');
  btnText.style.display = state ? 'none'  : 'inline';
  loader.style.display  = state ? 'block' : 'none';
}

function setGenLoading(state) {
  const btn    = document.getElementById('generateBtn');
  const text   = document.getElementById('btnText');
  const loader = document.getElementById('btnLoader');
  if (btn)    btn.disabled          = state;
  if (text)   text.style.display    = state ? 'none'  : 'inline';
  if (loader) loader.style.display  = state ? 'block' : 'none';
}

// ---- Toast نظام الإشعارات ----
let toastTimer = null;
function showToast(msg, type='info') {
  let t = document.getElementById('globalToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'globalToast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  clearTimeout(toastTimer);
  t.textContent = msg;
  t.className   = `toast ${type}`;
  requestAnimationFrame(()=>{ t.classList.add('show'); });
  toastTimer = setTimeout(()=>{ t.classList.remove('show'); }, 3000);
}

