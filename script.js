"use strict";

/* =========================================================
   KESO & GIO — WEDDING INVITATION
   Countdown + Music + Reveal + Google Sheets RSVP
========================================================= */

const CONFIG = Object.freeze({
  weddingDate: "2026-09-06T17:00:00+04:00",

  sheetWebAppUrl:
    "https://script.google.com/macros/s/AKfycbzevo4WCwtYcas0IeJNZYlz46EhvKQtH_NmqYEwZNbXKgbsOYzwpeNvsAec4KUBadkpfA/exec",

  musicVolume: 0.4,
});

/* =========================================================
   DOM ELEMENTS
========================================================= */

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

/* =========================================================
   COUNTDOWN
========================================================= */

function formatNumber(value) {
  return String(value).padStart(2, "0");
}

function renderCountdown(distance) {
  const safeDistance = Math.max(distance, 0);

  const days = Math.floor(safeDistance / 86400000);
  const hours = Math.floor(
    (safeDistance % 86400000) / 3600000
  );
  const minutes = Math.floor(
    (safeDistance % 3600000) / 60000
  );
  const seconds = Math.floor(
    (safeDistance % 60000) / 1000
  );

  countdownElements.days.textContent = formatNumber(days);
  countdownElements.hours.textContent = formatNumber(hours);
  countdownElements.minutes.textContent = formatNumber(minutes);
  countdownElements.seconds.textContent = formatNumber(seconds);
}

function startCountdown() {
  const missingElement = Object
    .values(countdownElements)
    .some((element) => !element);

  if (missingElement) return;

  let timerId = null;

  const updateCountdown = () => {
    const distance = weddingDate.getTime() - Date.now();

    renderCountdown(distance);

    if (distance <= 0) {
      if (countdownStatus) {
        countdownStatus.textContent = "ჩვენი დღე დადგა";
      }

      if (timerId) {
        window.clearInterval(timerId);
      }
    }
  };

  updateCountdown();

  timerId = window.setInterval(
    updateCountdown,
    1000
  );
}

/* =========================================================
   REVEAL ANIMATIONS
========================================================= */

function initRevealAnimations() {
  const revealElements =
    document.querySelectorAll(".reveal");

  if (!revealElements.length) return;

  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((element) => {
      element.classList.add("is-visible");
    });

    return;
  }

  const observer = new IntersectionObserver(
    (entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      });
    },
    {
      threshold: 0.14,
      rootMargin: "0px 0px -6% 0px",
    }
  );

  revealElements.forEach((element) => {
    observer.observe(element);
  });
}

/* =========================================================
   MUSIC
========================================================= */

function updateMusicButton() {
  if (!music || !musicToggle) return;

  const isPlaying = !music.paused;

  musicToggle.classList.toggle(
    "is-playing",
    isPlaying
  );

  musicToggle.setAttribute(
    "aria-pressed",
    String(isPlaying)
  );

  musicToggle.setAttribute(
    "aria-label",
    isPlaying
      ? "მუსიკის გამორთვა"
      : "მუსიკის ჩართვა"
  );
}

async function tryStartMusic() {
  if (!music) return false;

  try {
    await music.play();
    updateMusicButton();

    return true;
  } catch (error) {
    updateMusicButton();

    return false;
  }
}

function initMusic() {
  if (!music || !musicToggle) return;

  music.volume = CONFIG.musicVolume;
  music.loop = true;

  const unlockMusic = async () => {
    const started = await tryStartMusic();

    if (!started) return;

    window.removeEventListener(
      "pointerdown",
      unlockMusic
    );

    window.removeEventListener(
      "touchstart",
      unlockMusic
    );

    window.removeEventListener(
      "keydown",
      unlockMusic
    );
  };

  /*
    ბრაუზერი ჯერ ცდილობს მუსიკის ავტომატურად ჩართვას.
    თუ Chrome ან Safari ხმიან autoplay-ს დაბლოკავს,
    მუსიკა ჩაირთვება მომხმარებლის პირველივე შეხებაზე.
  */

  window.addEventListener(
    "load",
    tryStartMusic,
    { once: true }
  );

  window.addEventListener(
    "pointerdown",
    unlockMusic,
    { passive: true }
  );

  window.addEventListener(
    "touchstart",
    unlockMusic,
    { passive: true }
  );

  window.addEventListener(
    "keydown",
    unlockMusic
  );

  musicToggle.addEventListener(
    "click",
    async () => {
      try {
        if (music.paused) {
          await tryStartMusic();
        } else {
          music.pause();
          updateMusicButton();
        }
      } catch (error) {
        console.error(
          "Music playback failed:",
          error
        );
      }
    }
  );

  music.addEventListener(
    "play",
    updateMusicButton
  );

  music.addEventListener(
    "pause",
    updateMusicButton
  );

  music.addEventListener(
    "ended",
    updateMusicButton
  );

  music.addEventListener(
    "error",
    () => {
      musicToggle.hidden = true;
    }
  );

  updateMusicButton();
}

/* =========================================================
   FORM STATUS
========================================================= */

function setFormStatus(message, type = "") {
  if (!formStatus) return;

  formStatus.textContent = message;
  formStatus.className = "form-status";

  if (type) {
    formStatus.classList.add(
      `is-${type}`
    );
  }
}

/* =========================================================
   FORM VALIDATION
========================================================= */

function validateForm(formData) {
  const fullName = String(
    formData.get("fullName") || ""
  ).trim();

  const attendance = String(
    formData.get("attendance") || ""
  ).trim();

  const nameInput =
    document.getElementById("fullName");

  const validName = fullName.length >= 2;
  const validAttendance = Boolean(attendance);

  nameInput?.setAttribute(
    "aria-invalid",
    String(!validName)
  );

  if (!validName || !validAttendance) {
    setFormStatus(
      "გთხოვთ, შეავსოთ ყველა აუცილებელი ველი.",
      "error"
    );

    if (!validName) {
      nameInput?.focus();
    }

    return null;
  }

  return {
    fullName,
    attendance,
    submittedAt: new Date().toISOString(),
  };
}

/* =========================================================
   GOOGLE SHEETS SUBMISSION
========================================================= */

async function submitRsvp(payload) {
  if (!CONFIG.sheetWebAppUrl) {
    throw new Error(
      "RSVP endpoint is not configured."
    );
  }

  const response = await fetch(
    CONFIG.sheetWebAppUrl,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "text/plain;charset=utf-8",
      },

      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    throw new Error(
      `RSVP request failed with status ${response.status}.`
    );
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(
      result.message ||
      "RSVP submission failed."
    );
  }

  return result;
}

/* =========================================================
   RSVP FORM
========================================================= */

function initRsvpForm() {
  if (!rsvpForm) return;

  rsvpForm.addEventListener(
    "submit",
    async (event) => {
      event.preventDefault();

      setFormStatus("");

      const formData =
        new FormData(rsvpForm);

      const payload =
        validateForm(formData);

      if (!payload) return;

      const submitButton =
        rsvpForm.querySelector(
          ".submit-button"
        );

      const buttonLabel =
        submitButton?.querySelector(
          ".button-label"
        );

      if (submitButton) {
        submitButton.disabled = true;
      }

      if (buttonLabel) {
        buttonLabel.textContent =
          "იგზავნება...";
      }

      try {
        await submitRsvp(payload);

        rsvpForm.reset();

        document
          .getElementById("fullName")
          ?.removeAttribute(
            "aria-invalid"
          );

        setFormStatus(
          "მადლობა, თქვენი პასუხი მიღებულია.",
          "success"
        );
      } catch (error) {
        console.error(
          "RSVP submission error:",
          error
        );

        setFormStatus(
          "პასუხის გაგზავნა ვერ მოხერხდა. გთხოვთ, სცადოთ ხელახლა.",
          "error"
        );
      } finally {
        if (submitButton) {
          submitButton.disabled = false;
        }

        if (buttonLabel) {
          buttonLabel.textContent =
            "პასუხის გაგზავნა";
        }
      }
    }
  );
}

/* =========================================================
   INITIALIZATION
========================================================= */

function initApp() {
  startCountdown();
  initRevealAnimations();
  initMusic();
  initRsvpForm();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initApp,
    { once: true }
  );
} else {
  initApp();
}