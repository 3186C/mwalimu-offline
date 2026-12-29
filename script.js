
// =====================================
// MWALIMU OFFLINE - MAIN APPLICATION
// =====================================

document.addEventListener("DOMContentLoaded", function () {

  // Display today's date
  const todayDate = document.getElementById("todayDate");

  if (todayDate) {
    todayDate.textContent = new Date().toLocaleDateString(
      "en-KE",
      {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      }
    );
  }

  // Update internet connection status
  function updateConnectionStatus() {
    const status = document.getElementById("connectionStatus");

    if (!status) return;

    status.textContent = navigator.onLine
      ? "Online"
      : "Offline mode";

    status.style.color = navigator.onLine
      ? "#15966b"
      : "#d97706";
  }

  updateConnectionStatus();

  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);

  // Main navigation
  function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
      page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
      selectedPage.classList.add("active");
    }

    document.querySelectorAll(".nav-link").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.page === pageId
      );
    });
  }

  // Sidebar buttons
  document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", function () {
      showPage(this.dataset.page);
    });
  });

  // Dashboard quick actions
  document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", function () {
      showPage(this.dataset.go);
    });
  });

  // Prepare dashboard totals
  function updateDashboard() {
    const totals = {
      studentCount: 0,
      lessonCount: 0,
      schemeCount: 0,
      examCount: 0
    };

    Object.entries(totals).forEach(([id, value]) => {
      const element = document.getElementById(id);

      if (element) {
        element.textContent = value;
      }
    });
  }

  updateDashboard();

  // Register offline service worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js")
      .then(() => {
        console.log("MWALIMU OFFLINE service worker registered.");
      })
      .catch(error => {
        console.error("Service worker registration failed:", error);
      });
  }

  console.log("MWALIMU OFFLINE started successfully.");

});
