/* SAMBEL BAWANG V6 — interaksi yang diperkuat */
"use strict";

const $ = (id) => document.getElementById(id);
const menuToggle = $("menuToggle");
const mainNav = $("mainNav");

// Menu navigasi HP
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Tutup menu" : "Buka menu");
    menuToggle.textContent = isOpen ? "✕" : "☰";
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Buka menu");
      menuToggle.textContent = "☰";
    });
  });
}

// Daftar anggota: tombol dapat membuka dan menutup daftar
const openTeamButton = $("openTeam");
const teamGrid = $("teamGrid");
const teamHint = $("teamHint");

if (openTeamButton && teamGrid) {
  const setTeamVisibility = (isOpen) => {
    teamGrid.classList.toggle("is-open", isOpen);
    teamGrid.setAttribute("aria-hidden", String(!isOpen));
    openTeamButton.setAttribute("aria-expanded", String(isOpen));
    openTeamButton.innerHTML = isOpen
      ? 'Tutup Daftar Anggota <span>−</span>'
      : 'Lihat 7 Anggota <span>＋</span>';
    if (teamHint) {
      teamHint.textContent = isOpen
        ? "Inilah tujuh anggota kelompok Sambel Bawang."
        : 'Tekan tombol “Lihat 7 Anggota” untuk membuka daftar anggota.';
    }
  };

  setTeamVisibility(false);
  openTeamButton.addEventListener("click", () => {
    const isOpen = !teamGrid.classList.contains("is-open");
    setTeamVisibility(isOpen);
    if (isOpen) teamGrid.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}

// Animasi saat bagian halaman terlihat
const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// Tombol kembali ke atas
const backToTop = $("backToTop");
if (backToTop) {
  const updateBackToTop = () => {
    backToTop.classList.toggle("visible", window.scrollY > 500);
  };
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  updateBackToTop();
  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Notifikasi
let toastTimer;
function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

// Jurnal pengamatan — penyimpanan lokal browser
const STORAGE_KEY = "sambelBawangV6Observations";

function getObservations() {
  try {
    let saved = localStorage.getItem(STORAGE_KEY);
    // Migrasikan catatan dari V5 agar tidak hilang setelah pembaruan.
    if (!saved) {
      const oldSaved = localStorage.getItem("sambelBawangV5Observations");
      if (oldSaved) {
        localStorage.setItem(STORAGE_KEY, oldSaved);
        saved = oldSaved;
      }
    }
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Data jurnal tidak dapat dibaca:", error);
    return [];
  }
}

function saveObservations(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn("Data jurnal tidak dapat disimpan:", error);
    return false;
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[char]);
}

function renderObservations() {
  const container = $("observationResults");
  if (!container) return;

  const observations = getObservations();
  if (observations.length === 0) {
    container.innerHTML = '<div class="empty-state">Belum ada catatan pengamatan. Setelah kelompok melakukan pengamatan, tambahkan catatan pertama di formulir ini.</div>';
    return;
  }

  container.innerHTML = observations.map((item) => `
    <article class="observation-entry">
      <div>
        <b>${escapeHTML(item.date)} · ${escapeHTML(item.condition)}</b>
        <p>Tinggi tanaman: ${escapeHTML(item.height)} cm</p>
        <p>${escapeHTML(item.notes || "Tidak ada catatan tambahan.")}</p>
      </div>
      <button class="delete-entry" type="button" data-delete="${escapeHTML(item.id)}" aria-label="Hapus catatan tanggal ${escapeHTML(item.date)}">Hapus</button>
    </article>
  `).join("");
}

const observationForm = $("observationForm");
if (observationForm) {
  observationForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const date = $("obsDate")?.value;
    const heightRaw = $("obsHeight")?.value;
    const condition = $("obsCondition")?.value || "Belum dipilih";
    const notes = $("obsNotes")?.value.trim() || "";
    const height = Number(heightRaw);

    if (!date || heightRaw === "" || !Number.isFinite(height) || height < 0) {
      showToast("Periksa kembali tanggal dan tinggi tanaman.");
      return;
    }

    const observations = getObservations();
    observations.unshift({
      id: (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      date,
      height: height.toFixed(1).replace(/\.0$/, ""),
      condition,
      notes
    });

    if (!saveObservations(observations)) {
      showToast("Jurnal belum tersimpan. Periksa izin penyimpanan browser.");
      return;
    }

    renderObservations();
    observationForm.reset();
    setTodayIfEmpty();
    showToast("Catatan pengamatan berhasil disimpan.");
  });
}

const observationResults = $("observationResults");
if (observationResults) {
  observationResults.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;
    const id = button.dataset.delete;
    const remaining = getObservations().filter((item) => String(item.id) !== String(id));
    if (saveObservations(remaining)) {
      renderObservations();
      showToast("Catatan pengamatan berhasil dihapus.");
    } else {
      showToast("Catatan gagal dihapus. Coba lagi.");
    }
  });
}

function setTodayIfEmpty() {
  const dateInput = $("obsDate");
  if (!dateInput || dateInput.value) return;
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString().slice(0, 10);
  dateInput.value = localDate;
}
setTodayIfEmpty();
renderObservations();

// Tahun footer otomatis
const footerYear = document.querySelector(".footer-bottom span");
if (footerYear) footerYear.textContent = `© ${new Date().getFullYear()} Sambel Bawang`;

console.log("Sambel Bawang V6 siap digunakan.");
