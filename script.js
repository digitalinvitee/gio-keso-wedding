"use strict";

const CONFIG = Object.freeze({
  weddingDate: "2026-09-06T17:00:00+04:00",
  sheetWebAppUrl: "", // ჩასვი Google Apps Script Web App URL
  musicVolume: 0.4,
});

const weddingDate = new Date(CONFIG.weddingDate);
const music = document.getElementById("backgroundMusic");
const musicToggle = document.getElementById("musicToggle");
const rsvpForm = document.getElementById("rsvpForm");
const formStatus = document.getElementById("formStatus");
const countdownStatus = document.getElementById("countdownStatus");
const countdownElements = {
  days: document.getElementById("days"),
  hours: document.getElementById("hours"),
  minutes: document.getElementById("minutes"),
  seconds: document.getElementById("seconds"),
};

function formatNumber(value) {
  return String(value).padStart(2, "0");
}

function renderCountdown(distance) {
  const safeDistance = Math.max(distance, 0);
  countdownElements.days.textContent = formatNumber(Math.floor(safeDistance / 86400000));
  countdownElements.hours.textContent = formatNumber(Math.floor((safeDistance % 86400000) / 3600000));
  countdownElements.minutes.textContent = formatNumber(Math.floor((safeDistance % 3600000) / 60000));
  countdownElements.seconds.textContent = formatNumber(Math.floor((safeDistance % 60000) / 1000));
}

function startCountdown() {
  if (Object.values(countdownElements).some((element) => !element)) return;

  let timerId;
  const update = () => {
    const distance = weddingDate.getTime() - Date.now();
    renderCountdown(distance);

    if (distance <= 0) {
      if (countdownStatus) countdownStatus.textContent = "ჩვენი დღე დადგა";
      if (timerId) window.clearInterval(timerId);
    }
  };

  update();
  timerId = window.setInterval(update, 1000);
}

function initRevealAnimations() {
  const revealElements = document.querySelectorAll(".reveal");

  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver((entries, currentObserver) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      currentObserver.unobserve(entry.target);
    });
  }, { threshold: 0.16, rootMargin: "0px 0px -7% 0px" });

  revealElements.forEach((element) => observer.observe(element));
}

function updateMusicButton() {
  if (!music || !musicToggle) return;
  const isPlaying = !music.paused;
  musicToggle.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", isPlaying ? "მუსიკის გამორთვა" : "მუსიკის ჩართვა");
}

function initMusic() {
  if (!music || !musicToggle) return;
  music.volume = CONFIG.musicVolume;

  musicToggle.addEventListener("click", async () => {
    try {
      if (music.paused) await music.play();
      else music.pause();
    } catch (error) {
      console.error("Music playback failed:", error);
    }
  });

  music.addEventListener("play", updateMusicButton);
  music.addEventListener("pause", updateMusicButton);
  music.addEventListener("error", () => {
    musicToggle.hidden = true;
  });
  updateMusicButton();
}

function setFormStatus(message, type = "") {
  if (!formStatus) return;
  formStatus.textContent = message;
  formStatus.className = "form-status";
  if (type) formStatus.classList.add(`is-${type}`);
}

function validateForm(formData) {
  const fullName = String(formData.get("fullName") || "").trim();
  const attendance = String(formData.get("attendance") || "").trim();
  const nameInput = document.getElementById("fullName");

  const validName = fullName.length >= 2;
  nameInput?.setAttribute("aria-invalid", String(!validName));

  if (!validName || !attendance) {
    setFormStatus("გთხოვთ, შეავსოთ ყველა აუცილებელი ველი.", "error");
    if (!validName) nameInput?.focus();
    return null;
  }

  return { fullName, attendance, submittedAt: new Date().toISOString() };
}

async function submitRsvp(payload) {
  if (!CONFIG.sheetWebAppUrl) {
    throw new Error("RSVP endpoint is not configured.");
  }

  const response = await fetch(CONFIG.sheetWebAppUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`RSVP request failed with status ${response.status}.`);
  }
}

function initRsvpForm() {
  if (!rsvpForm) return;

  rsvpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    setFormStatus("");

    const payload = validateForm(new FormData(rsvpForm));
    if (!payload) return;

    const submitButton = rsvpForm.querySelector(".submit-button");
    const buttonLabel = submitButton?.querySelector(".button-label");

    if (submitButton) submitButton.disabled = true;
    if (buttonLabel) buttonLabel.textContent = "იგზავნება...";

    try {
      await submitRsvp(payload);
      rsvpForm.reset();
      document.getElementById("fullName")?.removeAttribute("aria-invalid");
      setFormStatus("მადლობა, თქვენი პასუხი მიღებულია.", "success");
    } catch (error) {
      console.error(error);
      const message = CONFIG.sheetWebAppUrl
        ? "პასუხის გაგზავნა ვერ მოხერხდა. გთხოვთ, სცადოთ ხელახლა."
        : "RSVP ჯერ არ არის დაკავშირებული Google Sheets-თან.";
      setFormStatus(message, "error");
    } finally {
      if (submitButton) submitButton.disabled = false;
      if (buttonLabel) buttonLabel.textContent = "პასუხის გაგზავნა";
    }
  });
}

startCountdown();
initRevealAnimations();
initMusic();
initRsvpForm();
