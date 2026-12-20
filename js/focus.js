// =========================
// TASKFLOW FOCUS TIMER
// =========================

const focusDisplay = document.getElementById("focusTimerDisplay");
const focusLabel = document.getElementById("focusTimerLabel");

const focusStart = document.getElementById("focusStart");
const focusPause = document.getElementById("focusPause");
const focusReset = document.getElementById("focusReset");

const focusDurationInput = document.getElementById("focusDuration");
const breakDurationInput = document.getElementById("breakDuration");

const focusModeButtons = document.querySelectorAll(".focus-mode");

const focusAutoBreak = document.getElementById("focusAutoBreak");
const focusSoundToggle = document.getElementById("focusSoundToggle");
const focusDeepMode = document.getElementById("focusDeepMode");
const focusEndSession = document.getElementById("focusEndSession");
const focusTaskSelect = document.getElementById("focusTaskSelect");
const focusSelectedTask = document.getElementById("focusSelectedTask");
const focusQuickNotes = document.getElementById("focusQuickNotes");

let FOCUS_STORAGE_KEY = null;

let focusTimer = {
    mode: "25",
    phase: "focus",
    focusMinutes: 25,
    breakMinutes: 5,
    remainingMs: 25 * 60 * 1000,
    endAt: null,
    isRunning: false,
    autoBreak: true,
    soundEnabled: true,
    deepMode: false,
    selectedTaskId: ""
};

let focusInterval = null;
let audioContext = null;
let focusTimerUserId = null;


// =========================
// AUDIO SYSTEM
// =========================

function prepareAudio() {
    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!audioContext) {
        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playTimerSound(type) {
    if (!focusTimer.soundEnabled || !audioContext) return;

    const focusFrequencies = [880, 1046, 1174, 1046];
    const breakFrequencies = [784, 988, 1174, 988];

    const frequencies = type === "focus"
        ? focusFrequencies
        : breakFrequencies;

    frequencies.forEach(function(frequency, index) {
        const startTime = audioContext.currentTime + index * 0.4;

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "triangle";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.exponentialRampToValueAtTime(0.7, startTime + 0.04);
        gain.gain.setValueAtTime(0.7, startTime + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.35);

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start(startTime);
        oscillator.stop(startTime + 0.36);
    });
}


// =========================
// SAVE TIMER
// =========================

function saveFocusTimer(syncToCloud = false) {
    if (!FOCUS_STORAGE_KEY) return;

    localStorage.setItem(
        FOCUS_STORAGE_KEY,
        JSON.stringify(focusTimer)
    );

    if (syncToCloud && focusTimerUserId) {
        const uid = focusTimerUserId;

        window.saveFocusTimerToFirebase(uid, focusTimer)
            .catch(error => {
                console.error("Could not sync Focus Timer:", error);
            });
    }
}


// =========================
// LOAD TIMER
// =========================

function loadFocusTimer() {
    const savedTimer = localStorage.getItem(FOCUS_STORAGE_KEY);

    if (savedTimer) {
        try {
            const parsedTimer = JSON.parse(savedTimer);

            if (
                typeof parsedTimer.focusMinutes === "number" &&
                typeof parsedTimer.breakMinutes === "number" &&
                typeof parsedTimer.remainingMs === "number"
            ) {
                focusTimer = {
                    ...focusTimer,
                    ...parsedTimer
                };
            }
        } catch (error) {
            console.error("Could not load Focus Timer:", error);
        }
    }

    focusAutoBreak.checked = focusTimer.autoBreak;
    focusDeepMode.checked = focusTimer.deepMode;
    focusDurationInput.value = focusTimer.focusMinutes;
    breakDurationInput.value = focusTimer.breakMinutes;

    focusSoundToggle.textContent = focusTimer.soundEnabled
        ? "🔊 Sound On"
        : "🔇 Sound Off";

    focusModeButtons.forEach(function(button) {
        button.classList.toggle(
            "active",
            button.dataset.mode === focusTimer.mode
        );
    });

    if (focusTimer.isRunning && focusTimer.endAt) {
        updateFocusTimer();

        if (focusTimer.isRunning) {
            startFocusInterval();
        }
    }

    renderFocusTimer();
}


// =========================
// FORMAT TIME
// =========================

function formatFocusTime(milliseconds) {
    const totalSeconds = Math.max(
        0,
        Math.ceil(milliseconds / 1000)
    );

    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0")
    );
}


// =========================
// DISPLAY TIMER
// =========================

function renderFocusTimer() {
    focusDisplay.textContent = formatFocusTime(
        focusTimer.remainingMs
    );

    if (focusTimer.phase === "break") {
        focusLabel.textContent = focusTimer.isRunning
            ? "Break Session"
            : "Break Ready";
    } else {
        focusLabel.textContent = focusTimer.isRunning
            ? "Focus Session"
            : "Focus Session";
    }

    focusStart.textContent = focusTimer.isRunning
        ? "Running"
        : focusTimer.phase === "break"
            ? "Start Break"
            : "Start Focus";

    focusPause.disabled = !focusTimer.isRunning;

    const deepFocusLocked =
        focusTimer.deepMode &&
        focusTimer.isRunning &&
        focusTimer.phase === "focus";

    focusPause.disabled = !focusTimer.isRunning || deepFocusLocked;
    focusReset.disabled = deepFocusLocked;

    focusEndSession.hidden = !deepFocusLocked;
}


// =========================
// START INTERVAL
// =========================

function startFocusInterval() {
    stopFocusInterval();

    focusInterval = setInterval(function() {
        updateFocusTimer();
    }, 250);
}


// =========================
// STOP INTERVAL
// =========================

function stopFocusInterval() {
    if (focusInterval) {
        clearInterval(focusInterval);
        focusInterval = null;
    }
}


// =========================
// COMPLETE FOCUS / BREAK
// =========================

function completeFocusPhase() {
    if (focusTimer.phase === "focus") {

        playTimerSound("focus");

        // Move to break phase
        focusTimer.phase = "break";
        focusTimer.remainingMs =
            focusTimer.breakMinutes * 60 * 1000;

        if (focusTimer.autoBreak) {
            focusTimer.isRunning = true;
            focusTimer.endAt =
                Date.now() + focusTimer.remainingMs;
        } else {
            focusTimer.isRunning = false;
            focusTimer.endAt = null;
            stopFocusInterval();
        }

    } else {

        // Break has finished
        playTimerSound("break");

        focusTimer.phase = "focus";
        focusTimer.remainingMs =
            focusTimer.focusMinutes * 60 * 1000;

        focusTimer.isRunning = false;
        focusTimer.endAt = null;

        stopFocusInterval();
    }

    saveFocusTimer(true);
    renderFocusTimer();
}


// =========================
// UPDATE COUNTDOWN
// =========================

function updateFocusTimer() {
    if (!focusTimer.isRunning || !focusTimer.endAt) {
        return;
    }

    focusTimer.remainingMs = Math.max(
        0,
        focusTimer.endAt - Date.now()
    );

    if (focusTimer.remainingMs <= 0) {
        completeFocusPhase();
    } else {
        renderFocusTimer();

        // Save locally during countdown.
        // Cloud sync happens when the timer state changes.
        saveFocusTimer();
    }
}


// =========================
// START / RESUME
// =========================

focusStart.addEventListener("click", function() {
    prepareAudio();

    if (focusTimer.isRunning) return;

    focusTimer.endAt =
        Date.now() + focusTimer.remainingMs;

    focusTimer.isRunning = true;

    saveFocusTimer(true);
    renderFocusTimer();
    startFocusInterval();
});


// =========================
// PAUSE
// =========================

focusPause.addEventListener("click", function() {
    if (!focusTimer.isRunning) return;

    focusTimer.remainingMs = Math.max(
        0,
        focusTimer.endAt - Date.now()
    );

    focusTimer.isRunning = false;
    focusTimer.endAt = null;

    stopFocusInterval();

    saveFocusTimer(true);
    renderFocusTimer();
});


// =========================
// RESET
// =========================

focusReset.addEventListener("click", function() {
    focusTimer.phase = "focus";
    focusTimer.isRunning = false;
    focusTimer.endAt = null;

    focusTimer.remainingMs =
        focusTimer.focusMinutes * 60 * 1000;

    stopFocusInterval();

    saveFocusTimer(true);
    renderFocusTimer();
});


// =========================
// POMODORO PRESETS
// =========================

focusModeButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        const mode = button.dataset.mode;

        let focusMinutes;
        let breakMinutes;

        if (mode === "custom") {
            focusMinutes = Number(focusDurationInput.value);
            breakMinutes = Number(breakDurationInput.value);

            if (
                !Number.isInteger(focusMinutes) ||
                !Number.isInteger(breakMinutes) ||
                focusMinutes < 1 ||
                focusMinutes > 180 ||
                breakMinutes < 1 ||
                breakMinutes > 60
            ) {
                alert(
                    "Enter a focus duration from 1 to 180 minutes and a break duration from 1 to 60 minutes."
                );
                return;
            }

        } else {
            const presets = {
                "25": { focus: 25, break: 5 },
                "50": { focus: 50, break: 10 },
                "90": { focus: 90, break: 15 }
            };

            focusMinutes = presets[mode].focus;
            breakMinutes = presets[mode].break;

            focusDurationInput.value = focusMinutes;
            breakDurationInput.value = breakMinutes;
        }

        focusTimer.mode = mode;
        focusTimer.phase = "focus";
        focusTimer.focusMinutes = focusMinutes;
        focusTimer.breakMinutes = breakMinutes;
        focusTimer.remainingMs = focusMinutes * 60 * 1000;
        focusTimer.isRunning = false;
        focusTimer.endAt = null;

        stopFocusInterval();

        focusModeButtons.forEach(function(item) {
            item.classList.remove("active");
        });

        button.classList.add("active");

        saveFocusTimer(true);
        renderFocusTimer();
    });
});


// =========================
// CUSTOM DURATION INPUTS
// =========================

function updateCustomDuration() {
    if (focusTimer.isRunning) return;

    const focusMinutes = Number(focusDurationInput.value);
    const breakMinutes = Number(breakDurationInput.value);

    if (
        !Number.isInteger(focusMinutes) ||
        !Number.isInteger(breakMinutes) ||
        focusMinutes < 1 ||
        focusMinutes > 180 ||
        breakMinutes < 1 ||
        breakMinutes > 60
    ) {
        return;
    }

    focusTimer.mode = "custom";
    focusTimer.phase = "focus";
    focusTimer.focusMinutes = focusMinutes;
    focusTimer.breakMinutes = breakMinutes;
    focusTimer.remainingMs = focusMinutes * 60 * 1000;
    focusTimer.completed = false;
    focusTimer.endAt = null;

    focusModeButtons.forEach(function(button) {
        button.classList.toggle(
            "active",
            button.dataset.mode === "custom"
        );
    });

    saveFocusTimer(true);
    renderFocusTimer();
}

focusDurationInput.addEventListener(
    "change",
    updateCustomDuration
);

breakDurationInput.addEventListener(
    "change",
    updateCustomDuration
);


// =========================
// AUTOMATIC BREAK SETTING
// =========================

focusAutoBreak.addEventListener("change", function() {
    focusTimer.autoBreak = focusAutoBreak.checked;

    saveFocusTimer(true);
});


// =========================
// SOUND ON / OFF
// =========================

focusSoundToggle.addEventListener("click", function() {
    prepareAudio();

    focusTimer.soundEnabled = !focusTimer.soundEnabled;

    focusSoundToggle.textContent = focusTimer.soundEnabled
        ? "🔊 Sound On"
        : "🔇 Sound Off";

    saveFocusTimer(true);
});


// =========================
// DEEP FOCUS MODE
// =========================

focusDeepMode.addEventListener("change", function() {
    focusTimer.deepMode = focusDeepMode.checked;

    saveFocusTimer(true);
    renderFocusTimer();
});


// =========================
// DELIBERATELY END SESSION
// =========================

focusEndSession.addEventListener("click", function() {
    if (!focusTimer.deepMode || !focusTimer.isRunning) {
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to end this focus session?"
    );

    if (!confirmed) return;

    focusTimer.isRunning = false;
    focusTimer.phase = "focus";
    focusTimer.endAt = null;

    focusTimer.remainingMs =
        focusTimer.focusMinutes * 60 * 1000;

    stopFocusInterval();

    saveFocusTimer(true);
    renderFocusTimer();
});


// =========================
// FOCUS TASK SELECTION
// =========================

function updateFocusTaskDisplay() {
    const selectedOption =
        focusTaskSelect.options[focusTaskSelect.selectedIndex];

    if (selectedOption && selectedOption.value) {
        focusSelectedTask.textContent =
            "Working on: " + selectedOption.textContent;
    } else {
        focusSelectedTask.textContent =
            "No task linked to this session.";
    }
}

window.setFocusTasks = function(tasks) {
    const previousSelection = focusTimer.selectedTaskId;

    focusTaskSelect.innerHTML =
        '<option value="">No task selected</option>';

    tasks.forEach(function(task) {
        const option = document.createElement("option");

        option.value = String(task.id);
        option.textContent = task.title || "Untitled Task";

        focusTaskSelect.appendChild(option);
    });

    const taskStillExists = tasks.some(function(task) {
        return String(task.id) === previousSelection;
    });

    if (taskStillExists) {
        focusTaskSelect.value = previousSelection;
    } else {
        focusTimer.selectedTaskId = "";
        focusTaskSelect.value = "";
    }

    updateFocusTaskDisplay();
    saveFocusTimer();
};

focusTaskSelect.addEventListener("change", function() {
    focusTimer.selectedTaskId = focusTaskSelect.value;

    updateFocusTaskDisplay();
    saveFocusTimer();
});


// =========================
// QUICK NOTES - AUTO SAVE
// =========================

let focusNotesUserId = null;
let focusNotesSaveTimeout = null;
let focusNotesEditVersion = 0;
let focusNotesReady = false;


// INITIALIZE NOTES FOR THE LOGGED-IN USER

window.initializeFocusNotes = async function(uid) {

    focusNotesUserId = uid;
    focusNotesReady = false;
    focusNotesEditVersion = 0;

    clearTimeout(focusNotesSaveTimeout);

    focusQuickNotes.value = "";

    const storageKey = "taskflowFocusNotes_" + uid;

    // Load local backup first
    const localNotes = localStorage.getItem(storageKey) || "";

    focusQuickNotes.value = localNotes;
    focusNotesReady = true;

    const versionAtLoad = focusNotesEditVersion;

    try {

        const remoteNotes =
            await window.loadFocusNotesFromFirebase(uid);

        // Prevent an old account's response from updating this account
        if (focusNotesUserId !== uid) return;

        // Don't overwrite notes typed while Firebase was loading
        if (focusNotesEditVersion !== versionAtLoad) return;

        if (remoteNotes !== null) {

            focusQuickNotes.value = remoteNotes;

            localStorage.setItem(storageKey, remoteNotes);

        } else if (localNotes !== "") {

            // Upload the offline backup if no cloud document exists
            await window.saveFocusNotesToFirebase(uid, localNotes);

        }

    } catch (error) {

        console.error("Could not load Focus Notes:", error);

        // Local backup remains available

    }
};


// SAVE NOTES AUTOMATICALLY WHEN TYPING

focusQuickNotes.addEventListener("input", function() {

    if (!focusNotesReady || !focusNotesUserId) return;

    const uid = focusNotesUserId;
    const notes = focusQuickNotes.value;
    const storageKey = "taskflowFocusNotes_" + uid;

    focusNotesEditVersion++;

    // Save locally immediately
    localStorage.setItem(storageKey, notes);

    // Wait until typing stops before saving to Firebase
    clearTimeout(focusNotesSaveTimeout);

    focusNotesSaveTimeout = setTimeout(async function() {

        if (focusNotesUserId !== uid) return;

        try {

            await window.saveFocusNotesToFirebase(uid, notes);

        } catch (error) {

            console.error("Could not save Focus Notes:", error);

        }

    }, 700);

});


// =========================
// INITIALIZE
// =========================

window.initializeFocusTimer = async function(uid) {
    if (!uid) return;

    focusTimerUserId = uid;
    FOCUS_STORAGE_KEY = "taskflowFocusTimer_" + uid;

    loadFocusTimer();

    const localTimer = localStorage.getItem(FOCUS_STORAGE_KEY);

    try {
        const remoteTimer =
            await window.loadFocusTimerFromFirebase(uid);

        if (focusTimerUserId !== uid) return;

        if (remoteTimer) {
            const currentLocal = JSON.parse(localTimer || "{}");

            localStorage.setItem(
                FOCUS_STORAGE_KEY,
                JSON.stringify({
                    ...currentLocal,
                    ...remoteTimer
                })
            );

            loadFocusTimer();

        } else if (localTimer) {
            await window.saveFocusTimerToFirebase(
                uid,
                JSON.parse(localTimer)
            );
        }

    } catch (error) {
        console.error("Could not load cloud timer settings:", error);
    }
};