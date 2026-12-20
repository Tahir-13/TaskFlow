
// =========================
// TASKFLOW DARK MODE
// =========================

const darkBtn = document.getElementById("darkBtn");

const settingsThemeValue =
    document.getElementById("settingsThemeValue");


// =========================
// UPDATE THEME DISPLAY
// =========================

function updateThemeDisplay() {

    const isDark =
        document.body.classList.contains("dark");

    // Update sidebar button
    if (darkBtn) {
        darkBtn.textContent = isDark ? "☀️" : "🌙";
    }

    // Update Settings label
    if (settingsThemeValue) {
        settingsThemeValue.textContent =
            isDark ? "Dark" : "Light";
    }

}


// =========================
// LOAD SAVED MODE
// =========================

const savedMode = localStorage.getItem("darkMode");

if (savedMode === "enabled") {

    document.body.classList.add("dark");

} else {

    document.body.classList.remove("dark");

}


// Update displays when page loads
updateThemeDisplay();


// =========================
// TOGGLE DARK MODE
// =========================

if (darkBtn) {

    darkBtn.addEventListener("click", function() {

        document.body.classList.toggle("dark");

        // Save user's preference
        const isDark =
            document.body.classList.contains("dark");

        localStorage.setItem(
            "darkMode",
            isDark ? "enabled" : "disabled"
        );

        // Update both displays
        updateThemeDisplay();

    });

}
