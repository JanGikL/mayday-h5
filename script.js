const pages = Array.from(document.querySelectorAll(".page"));
const dots = document.querySelector("#dots");
const stage = document.querySelector("#stage");
const planCards = Array.from(document.querySelectorAll(".plan-card"));
const planProgress = document.querySelector("#planProgress");
const planTip = document.querySelector("#planTip");
const suitcase = document.querySelector("#suitcase");
const packLabel = document.querySelector("#packLabel");
const routeNote = document.querySelector("#routeNote");
const routePaths = {
  city: document.querySelector("#pathCity"),
  park: document.querySelector("#pathPark"),
  lake: document.querySelector("#pathLake")
};
const routeTexts = {
  city: "展览路线已点亮：上午出发，给灵感留一整个下午。",
  park: "野餐路线已点亮：带上草莓、相机和一点空闲时间。",
  lake: "湖边路线已点亮：慢慢走，给自己放一个真正的假。"
};
const musicToggle = document.querySelector("#musicToggle");
const memoryCard = document.querySelector("#memoryCard");
const scorePlan = document.querySelector("#scorePlan");
const scorePack = document.querySelector("#scorePack");
const scoreAlbum = document.querySelector("#scoreAlbum");

let currentPage = 0;
let touchStartY = 0;
let swipeEnabled = true;
let audioContext;
let musicTimer;
const state = {
  plans: new Set(),
  packed: new Set(),
  memories: new Set()
};

function setPage(index) {
  currentPage = Math.max(0, Math.min(index, pages.length - 1));
  pages.forEach((page, pageIndex) => {
    page.classList.toggle("active", pageIndex === currentPage);
  });
  Array.from(dots.children).forEach((dot, dotIndex) => {
    dot.classList.toggle("active", dotIndex === currentPage);
  });
  updateScores();
}

function nextPage() {
  setPage(currentPage + 1);
}

function updateScores() {
  scorePlan.textContent = state.plans.size;
  scorePack.textContent = state.packed.size;
  scoreAlbum.textContent = state.memories.size;
}

function initDots() {
  pages.forEach((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.setAttribute("aria-label", `第 ${index + 1} 页`);
    dot.addEventListener("click", () => setPage(index));
    dots.appendChild(dot);
  });
}

function initPlans() {
  planCards.forEach((card) => {
    card.addEventListener("click", () => {
      const id = card.dataset.plan;
      card.classList.toggle("done");
      if (card.classList.contains("done")) {
        state.plans.add(id);
      } else {
        state.plans.delete(id);
      }
      const percent = Math.round((state.plans.size / planCards.length) * 100);
      planProgress.style.width = `${percent}%`;
      planTip.textContent = state.plans.size === planCards.length
        ? "今日行程已全部点亮，可以继续出发。"
        : `已盖章 ${state.plans.size} / ${planCards.length} 个行程。`;
      updateScores();
    });
  });
}

function initPackDrag() {
  const items = Array.from(document.querySelectorAll(".drag-item"));

  items.forEach((item) => {
    let offsetX = 0;
    let offsetY = 0;

    item.addEventListener("pointerdown", (event) => {
      if (item.classList.contains("packed")) return;
      const rect = item.getBoundingClientRect();
      offsetX = event.clientX - rect.left;
      offsetY = event.clientY - rect.top;
      swipeEnabled = false;
      item.classList.add("dragging");
      item.setPointerCapture(event.pointerId);
    });

    item.addEventListener("pointermove", (event) => {
      if (!item.classList.contains("dragging")) return;
      const phoneRect = stage.getBoundingClientRect();
      item.style.left = `${event.clientX - phoneRect.left - offsetX}px`;
      item.style.top = `${event.clientY - phoneRect.top - offsetY}px`;
    });

    item.addEventListener("pointerup", (event) => {
      if (!item.classList.contains("dragging")) return;
      item.classList.remove("dragging");
      window.setTimeout(() => {
        swipeEnabled = true;
      }, 80);
      item.releasePointerCapture(event.pointerId);

      const itemRect = item.getBoundingClientRect();
      const caseRect = suitcase.getBoundingClientRect();
      const itemCenterX = itemRect.left + itemRect.width / 2;
      const itemCenterY = itemRect.top + itemRect.height / 2;
      const inCase = itemCenterX > caseRect.left
        && itemCenterX < caseRect.right
        && itemCenterY > caseRect.top
        && itemCenterY < caseRect.bottom;

      if (inCase) {
        packItem(item);
      }
    });
  });
}

function packItem(item) {
  state.packed.add(item.dataset.item);
  item.classList.add("packed");
  suitcase.classList.remove("ready");
  void suitcase.offsetWidth;
  suitcase.classList.add("ready");

  const total = document.querySelectorAll(".drag-item").length;
  packLabel.textContent = state.packed.size === total
    ? "行李打包完成"
    : `已收纳 ${state.packed.size} / ${total} 件`;
  updateScores();
}

function initRoutes() {
  const routeButtons = Array.from(document.querySelectorAll("[data-route-button]"));
  const pins = Array.from(document.querySelectorAll(".pin[data-route]"));

  function chooseRoute(route) {
    if (!routePaths[route]) return;
    Object.entries(routePaths).forEach(([key, path]) => {
      path.classList.toggle("active", key === route);
    });
    routeButtons.forEach((button) => {
      button.classList.toggle("active", button.dataset.routeButton === route);
    });
    pins.forEach((pin) => {
      pin.classList.toggle("active", pin.dataset.route === route || pin.dataset.route === "home");
    });
    routeNote.textContent = routeTexts[route];
  }

  routeButtons.forEach((button) => {
    button.addEventListener("click", () => chooseRoute(button.dataset.routeButton));
  });
  pins.forEach((pin) => {
    pin.addEventListener("click", () => chooseRoute(pin.dataset.route));
  });
}

function initAlbum() {
  const photoCards = Array.from(document.querySelectorAll(".photo-card"));
  photoCards.forEach((card, index) => {
    card.addEventListener("click", () => {
      photoCards.forEach((photo) => photo.classList.remove("open"));
      card.classList.add("open");
      state.memories.add(String(index));
      memoryCard.textContent = card.dataset.memory;
      updateScores();
    });
  });
}

function initNavigation() {
  document.querySelectorAll("[data-next]").forEach((button) => {
    button.addEventListener("click", nextPage);
  });

  stage.addEventListener("pointerdown", (event) => {
    touchStartY = event.clientY;
  });

  stage.addEventListener("pointerup", (event) => {
    if (!swipeEnabled) return;
    const deltaY = touchStartY - event.clientY;
    if (Math.abs(deltaY) > 68) {
      setPage(currentPage + (deltaY > 0 ? 1 : -1));
    }
  });
}

function initMusic() {
  musicToggle.addEventListener("click", () => {
    const playing = musicToggle.classList.toggle("playing");
    musicToggle.setAttribute("aria-pressed", String(playing));
    if (playing) {
      startMusic();
    } else {
      stopMusic();
    }
  });
  musicToggle.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      musicToggle.click();
    }
  });
}

function playTone(frequency, startTime, duration) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.045, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function startMusic() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880, 698.46];
  let index = 0;

  function schedule() {
    const now = audioContext.currentTime;
    for (let step = 0; step < 4; step += 1) {
      playTone(notes[(index + step) % notes.length], now + step * 0.32, 0.24);
    }
    index = (index + 4) % notes.length;
  }

  audioContext.resume();
  schedule();
  musicTimer = window.setInterval(schedule, 1280);
}

function stopMusic() {
  window.clearInterval(musicTimer);
  musicTimer = undefined;
}

function initReplay() {
  document.querySelector("#replayBtn").addEventListener("click", () => {
    setPage(0);
  });
}

initDots();
initPlans();
initPackDrag();
initRoutes();
initAlbum();
initNavigation();
initMusic();
initReplay();
setPage(0);
