// ===== ทักคำ ดาร์บี้! — Game Logic =====

(() => {
  // ---- DOM refs ----
  const homeScreen = document.getElementById("home-screen");
  const gameScreen = document.getElementById("game-screen");
  const resultScreen = document.getElementById("result-screen");

  const categoryGrid = document.getElementById("category-grid");
  const timerGrid = document.getElementById("timer-grid");
  const startBtn = document.getElementById("start-btn");
  const errorMsg = document.getElementById("error-msg");

  const scoreDisplay = document.getElementById("score-display");
  const timeDisplay = document.getElementById("time-display");
  const timerItem = document.getElementById("timer-item");
  const timeBarFill = document.getElementById("time-bar-fill");

  const bibCard = document.getElementById("bib-card");
  const categoryLabel = document.getElementById("category-label");
  const wordDisplay = document.getElementById("word-display");

  const skipBtn = document.getElementById("skip-btn");
  const correctBtn = document.getElementById("correct-btn");

  const resultEyebrow = document.getElementById("result-eyebrow");
  const resultScore = document.getElementById("result-score");
  const resultList = document.getElementById("result-list");
  const replayBtn = document.getElementById("replay-btn");
  const homeBtn = document.getElementById("home-btn");

  const ribbonLayer = document.getElementById("ribbon-layer");

  // ---- State ----
  const selectedCategories = new Set();
  let selectedTime = 60;
  let totalTime = 60;
  let timeLeft = 60;
  let score = 0;
  let deck = [];
  let deckIndex = 0;
  let timerInterval = null;
  let history = [];

  // ---- Build category chips ----
  CATEGORIES.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "category-chip is-active";
    btn.dataset.id = cat.id;
    btn.innerHTML = `<span class="chip-icon">${cat.icon}</span><span>${cat.label}</span>`;
    btn.addEventListener("click", () => {
      if (selectedCategories.has(cat.id)) {
        selectedCategories.delete(cat.id);
        btn.classList.remove("is-active");
      } else {
        selectedCategories.add(cat.id);
        btn.classList.add("is-active");
      }
    });
    categoryGrid.appendChild(btn);
    selectedCategories.add(cat.id); // select all by default
  });

  // ---- Timer chip selection ----
  [...timerGrid.children].forEach((chip) => {
    chip.addEventListener("click", () => {
      [...timerGrid.children].forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      selectedTime = parseInt(chip.dataset.time, 10);
    });
  });

  // ---- Helpers ----
  function showScreen(screen) {
    [homeScreen, gameScreen, resultScreen].forEach((s) => s.classList.remove("active"));
    screen.classList.add("active");
  }

  function getCategory(catId) {
    return CATEGORIES.find((c) => c.id === catId);
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function buildDeck() {
    const pool = [];
    selectedCategories.forEach((catId) => {
      WORD_BANK[catId].forEach((word) => pool.push({ word, catId }));
    });
    return shuffle(pool);
  }

  // ---- Start button ----
  startBtn.addEventListener("click", () => {
    if (selectedCategories.size === 0) {
      errorMsg.classList.add("show");
      return;
    }
    errorMsg.classList.remove("show");
    startGame();
  });

  // ---- Game flow ----
  function startGame() {
    score = 0;
    history = [];
    deck = buildDeck();
    deckIndex = 0;
    totalTime = selectedTime;
    timeLeft = totalTime;

    scoreDisplay.textContent = "0";
    timeDisplay.textContent = String(totalTime);
    timerItem.classList.remove("low-time");
    timeBarFill.style.width = "100%";
    timeBarFill.classList.remove("low-time");

    showScreen(gameScreen);
    renderWord(true);

    clearInterval(timerInterval);
    timerInterval = setInterval(tick, 1000);
  }

  function renderWord(isFirst) {
    if (deckIndex >= deck.length) {
      const last = deck[deck.length - 1];
      deck = buildDeck();
      if (deck.length > 1 && last && deck[0].word === last.word) {
        [deck[0], deck[1]] = [deck[1], deck[0]];
      }
      deckIndex = 0;
    }

    const item = deck[deckIndex];
    const cat = getCategory(item.catId);
    categoryLabel.textContent = `${cat.icon} ${cat.label}`;
    wordDisplay.textContent = item.word;

    bibCard.classList.remove("bib-exit-correct", "bib-exit-skip");
    if (!isFirst) {
      bibCard.classList.remove("bib-anim-in");
      void bibCard.offsetWidth; // force reflow to restart animation
    }
    bibCard.classList.add("bib-anim-in");
  }

  function tick() {
    timeLeft--;
    timeDisplay.textContent = String(Math.max(timeLeft, 0));

    const pct = Math.max((timeLeft / totalTime) * 100, 0);
    timeBarFill.style.width = pct + "%";

    if (timeLeft <= 10) {
      timerItem.classList.add("low-time");
      timeBarFill.classList.add("low-time");
    }

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      endGame();
    }
  }

  function handleAnswer(status) {
    if (!deck.length || timeLeft <= 0) return;

    const item = deck[deckIndex];
    history.push({ word: item.word, catId: item.catId, status });

    if (status === "correct") {
      score++;
      scoreDisplay.textContent = String(score);
      bibCard.classList.add("bib-exit-correct");
    } else {
      bibCard.classList.add("bib-exit-skip");
    }

    deckIndex++;
    setTimeout(() => {
      if (timeLeft > 0) renderWord(false);
    }, 280);
  }

  skipBtn.addEventListener("click", () => handleAnswer("skip"));
  correctBtn.addEventListener("click", () => handleAnswer("correct"));

  // ---- Result screen ----
  function endGame() {
    resultScore.textContent = String(score);

    let eyebrowText;
    if (score === 0) eyebrowText = "ตกรอบคัดเลือก 😅 ลองอีกครั้งนะ!";
    else if (score < 5) eyebrowText = "เข้าเส้นชัยแบบเฉียดฉิว!";
    else if (score < 10) eyebrowText = "ผ่านเข้ารอบสบายๆ!";
    else eyebrowText = "แชมป์สนามตัวจริง! 🏆";
    resultEyebrow.textContent = eyebrowText;

    resultList.innerHTML = "";
    if (history.length === 0) {
      const li = document.createElement("li");
      li.className = "skipped";
      li.innerHTML = `<span class="res-icon">😶</span><span class="res-word">ยังไม่มีคำที่ตอบเลย</span>`;
      resultList.appendChild(li);
    } else {
      history.forEach((h) => {
        const li = document.createElement("li");
        li.className = h.status === "correct" ? "correct" : "skipped";
        const icon = h.status === "correct" ? "✅" : "➖";
        li.innerHTML = `<span class="res-icon">${icon}</span><span class="res-word">${h.word}</span>`;
        resultList.appendChild(li);
      });
    }

    showScreen(resultScreen);
    if (score > 0) spawnRibbons();
  }

  replayBtn.addEventListener("click", () => {
    clearRibbons();
    startGame();
  });

  homeBtn.addEventListener("click", () => {
    clearInterval(timerInterval);
    clearRibbons();
    showScreen(homeScreen);
  });

  // ---- Ribbon celebration ----
  function spawnRibbons() {
    clearRibbons();
    const colors = ["var(--pink)", "var(--sky)", "var(--gold)", "var(--green)", "var(--navy)"];
    const count = 36;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("div");
      piece.className = "ribbon-piece";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.animationDuration = 2 + Math.random() * 1.5 + "s";
      piece.style.animationDelay = Math.random() * 0.6 + "s";
      piece.style.transform = `rotate(${Math.random() * 360}deg)`;
      ribbonLayer.appendChild(piece);
    }
    setTimeout(clearRibbons, 4200);
  }

  function clearRibbons() {
    ribbonLayer.innerHTML = "";
  }
})();
