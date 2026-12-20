
// =========================
// TASKFLOW SIDEBAR
// =========================

const sidebar = document.getElementById("taskflowSidebar");
const sidebarToggle = document.getElementById("sidebarToggle");
const sidebarClose = document.getElementById("sidebarClose");

// Open sidebar
sidebarToggle.addEventListener("click", function () {
    sidebar.classList.add("open");
    sidebarToggle.setAttribute("aria-expanded", "true");
    sidebarToggle.setAttribute("aria-label", "Close sidebar");
});

// Close sidebar
sidebarClose.addEventListener("click", function () {
    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

// Close sidebar when clicking outside it
document.addEventListener("click", function (event) {
    const clickedInsideSidebar = sidebar.contains(event.target);
    const clickedToggle = sidebarToggle.contains(event.target);

    if (
        sidebar.classList.contains("open") &&
        !clickedInsideSidebar &&
        !clickedToggle
    ) {
        sidebar.classList.remove("open");
        sidebarToggle.setAttribute("aria-expanded", "false");
        sidebarToggle.setAttribute("aria-label", "Open sidebar");
    }
});

// Close sidebar with Escape key
document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        sidebar.classList.remove("open");
        sidebarToggle.setAttribute("aria-expanded", "false");
        sidebarToggle.setAttribute("aria-label", "Open sidebar");
    }
});

// Highlight the current sidebar page
const sidebarLinks = document.querySelectorAll(".sidebar-link");
const currentPage = window.location.pathname.split("/").pop();

sidebarLinks.forEach(function(link) {
    link.classList.remove("active");

    if (link.getAttribute("href") === currentPage) {
        link.classList.add("active");
    }
});


// =========================
// CALENDAR OPEN AND CLOSE
// =========================

const calendarLink = document.querySelector(
    '[data-sidebar-page="calendar"]'
);

const calendarOverlay = document.getElementById("calendarOverlay");
const calendarClose = document.getElementById("calendarClose");

// Open Calendar
calendarLink.addEventListener("click", function(event) {
    event.preventDefault();

    calendarOverlay.classList.add("open");

    // Close the sidebar
    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

// Close Calendar
calendarClose.addEventListener("click", function() {
    calendarOverlay.classList.remove("open");
});

// Close Calendar when clicking outside the panel
calendarOverlay.addEventListener("click", function(event) {
    if (event.target === calendarOverlay) {
        calendarOverlay.classList.remove("open");
    }
});

// Close Calendar with Escape
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        calendarOverlay.classList.remove("open");
    }
});

// =========================
// CATEGORIES OPEN AND CLOSE
// =========================

const categoriesLink = document.querySelector('[data-sidebar-page="categories"]');
const categoriesOverlay = document.getElementById("categoriesOverlay");
const categoriesClose = document.getElementById("categoriesClose");

categoriesLink.addEventListener("click", function(event) {
    event.preventDefault();

    categoriesOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

categoriesClose.addEventListener("click", function() {
    categoriesOverlay.classList.remove("open");
});

categoriesOverlay.addEventListener("click", function(event) {
    if (event.target === categoriesOverlay) {
        categoriesOverlay.classList.remove("open");
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        categoriesOverlay.classList.remove("open");
    }
});

// =========================
// IMPORTANT TASKS OPEN/CLOSE
// =========================

const importantLink = document.querySelector(
    '[data-sidebar-page="important"]'
);

const importantOverlay = document.getElementById("importantOverlay");
const importantClose = document.getElementById("importantClose");

importantLink.addEventListener("click", function(event) {
    event.preventDefault();

    importantOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

importantClose.addEventListener("click", function() {
    importantOverlay.classList.remove("open");
});

importantOverlay.addEventListener("click", function(event) {
    if (event.target === importantOverlay) {
        importantOverlay.classList.remove("open");
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        importantOverlay.classList.remove("open");
    }
});

// =========================
// GOALS OPEN AND CLOSE
// =========================

const goalsLink = document.querySelector(
    '[data-sidebar-page="goals"]'
);

const goalsOverlay = document.getElementById("goalsOverlay");
const goalsClose = document.getElementById("goalsClose");

goalsLink.addEventListener("click", function(event) {
    event.preventDefault();

    goalsOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

goalsClose.addEventListener("click", function() {
    goalsOverlay.classList.remove("open");
});

goalsOverlay.addEventListener("click", function(event) {
    if (event.target === goalsOverlay) {
        goalsOverlay.classList.remove("open");
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        goalsOverlay.classList.remove("open");
    }
});


// =========================
// FOCUS TIMER OPEN AND CLOSE
// =========================

const focusLink = document.querySelector(
    '[data-sidebar-page="focus"]'
);

const focusOverlay = document.getElementById("focusOverlay");
const focusClose = document.getElementById("focusClose");

// Open Focus Timer
focusLink.addEventListener("click", function(event) {
    event.preventDefault();

    focusOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

// Close Focus Timer
focusClose.addEventListener("click", function() {
    focusOverlay.classList.remove("open");
});

// Close when clicking outside the panel
focusOverlay.addEventListener("click", function(event) {
    if (event.target === focusOverlay) {
        focusOverlay.classList.remove("open");
    }
});

// Close with Escape
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        focusOverlay.classList.remove("open");
    }
});

// =========================
// STATISTICS OPEN AND CLOSE
// =========================

const statisticsLink = document.querySelector(
    '[data-sidebar-page="statistics"]'
);

const statisticsOverlay = document.getElementById("statisticsOverlay");
const statisticsClose = document.getElementById("statisticsClose");

// Open Statistics
statisticsLink.addEventListener("click", function(event) {
    event.preventDefault();

    statisticsOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");
});

// Close Statistics
statisticsClose.addEventListener("click", function() {
    statisticsOverlay.classList.remove("open");
});

// Close when clicking outside the panel
statisticsOverlay.addEventListener("click", function(event) {
    if (event.target === statisticsOverlay) {
        statisticsOverlay.classList.remove("open");
    }
});

// Close with Escape
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        statisticsOverlay.classList.remove("open");
    }
});


// =========================
// PROFILE OPEN AND CLOSE
// =========================

const profileLink = document.querySelector(
    '[data-sidebar-page="profile"]'
);

const profileOverlay = document.getElementById("profileOverlay");
const profileClose = document.getElementById("profileClose");

// Open Profile
profileLink.addEventListener("click", function(event) {

    event.preventDefault();

    profileOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");

});

// Close Profile
profileClose.addEventListener("click", function() {
    profileOverlay.classList.remove("open");
});

// Close outside the panel
profileOverlay.addEventListener("click", function(event) {

    if (event.target === profileOverlay) {
        profileOverlay.classList.remove("open");
    }

});

// Close with Escape
document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        profileOverlay.classList.remove("open");
    }

});


// =========================
// SETTINGS OPEN AND CLOSE
// =========================

const settingsLink = document.querySelector(
    '[data-sidebar-page="settings"]'
);

const settingsOverlay = document.getElementById("settingsOverlay");
const settingsClose = document.getElementById("settingsClose");

// Open Settings
settingsLink.addEventListener("click", function(event) {

    event.preventDefault();

    settingsOverlay.classList.add("open");

    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");

});

// Close Settings
settingsClose.addEventListener("click", function() {
    settingsOverlay.classList.remove("open");
});

// Close outside the panel
settingsOverlay.addEventListener("click", function(event) {

    if (event.target === settingsOverlay) {
        settingsOverlay.classList.remove("open");
    }

});

// Close with Escape
document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        settingsOverlay.classList.remove("open");
    }

});


// =========================
// NOTIFICATIONS OPEN AND CLOSE
// =========================

const notificationsLink = document.querySelector(
    '[data-sidebar-page="notifications"]'
);

const notificationsOverlay = document.getElementById("notificationsOverlay");
const notificationsClose = document.getElementById("notificationsClose");

// Open Notifications
notificationsLink.addEventListener("click", function(event) {

    event.preventDefault();

    notificationsOverlay.classList.add("open");

    // Close the sidebar
    sidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.setAttribute("aria-label", "Open sidebar");

});

// Close Notifications
notificationsClose.addEventListener("click", function() {
    notificationsOverlay.classList.remove("open");
});

// Close outside the panel
notificationsOverlay.addEventListener("click", function(event) {

    if (event.target === notificationsOverlay) {
        notificationsOverlay.classList.remove("open");
    }

});

// Close with Escape
document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {
        notificationsOverlay.classList.remove("open");
    }

});
