
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


// =========================
// SETTINGS ELEMENTS
// =========================

const defaultPriority =
    document.getElementById("defaultPriority");

const weekStart =
    document.getElementById("weekStart");

const taskReminders =
    document.getElementById("taskReminders");

const reminderTiming =
    document.getElementById("reminderTiming");

const cloudSyncStatus =
    document.getElementById("cloudSyncStatus");

const cloudSyncDetails =
    document.getElementById("cloudSyncDetails");

const storageInfo =
    document.getElementById("storageInfo");

const backupExportButton =
    document.getElementById("backupExportButton");

const backupStatus =
    document.getElementById("backupStatus");


let currentUser = null;


// =========================
// DEFAULT PREFERENCES
// =========================

function getDefaultPreferences() {
    return {
        defaultPriority: "Medium",
        weekStart: "Monday",
        taskReminders: false,
        reminderTiming: "15"
    };
}


// =========================
// LOCAL STORAGE HELPERS
// =========================

function getLocalPreferences(uid) {
    try {
        const saved = localStorage.getItem(
            `taskflowSettings_${uid}`
        );

        const defaults = getDefaultPreferences();

        return saved
            ? { ...defaults, ...JSON.parse(saved) }
            : defaults;

    } catch (error) {
        console.warn(
            "Could not read local settings.",
            error
        );

        return getDefaultPreferences();
    }
}


function saveLocalPreferences(uid, preferences) {
    try {
        localStorage.setItem(
            `taskflowSettings_${uid}`,
            JSON.stringify(preferences)
        );
    } catch (error) {
        console.warn(
            "Could not save local settings.",
            error
        );
    }
}


function getLocalArray(key) {
    try {
        const saved = localStorage.getItem(key);
        const parsed = saved ? JSON.parse(saved) : [];

        return Array.isArray(parsed) ? parsed : [];

    } catch (error) {
        console.warn(`Could not read ${key}.`, error);
        return [];
    }
}


function getLocalValue(key, fallback = null) {
    try {
        const saved = localStorage.getItem(key);

        return saved === null
            ? fallback
            : JSON.parse(saved);

    } catch (error) {
        return fallback;
    }
}


// =========================
// UPDATE CALENDAR WEEK START
// =========================

function updateCalendarWeekStart(value) {
    window.taskflowWeekStart = value;

    if (typeof window.setCalendarWeekStart === "function") {
        window.setCalendarWeekStart(value);
    }
}


// =========================
// DISPLAY PREFERENCES
// =========================

function displayPreferences(preferences) {
    if (defaultPriority) {
        defaultPriority.value =
            preferences.defaultPriority || "Medium";
    }

    if (weekStart) {
        weekStart.value =
            preferences.weekStart || "Monday";
    }

    if (taskReminders) {
        taskReminders.checked =
            preferences.taskReminders === true;
    }

    if (reminderTiming) {
        reminderTiming.value =
            String(preferences.reminderTiming || "15");
    }

    updateCalendarWeekStart(
        preferences.weekStart || "Monday"
    );
}


// =========================
// LOAD PREFERENCES
// =========================

async function loadPreferences(user) {
    const localPreferences =
        getLocalPreferences(user.uid);

    displayPreferences(localPreferences);

    try {
        const settingsRef = doc(
            db,
            "users",
            user.uid,
            "settings",
            "preferences"
        );

        const settingsSnapshot =
            await getDoc(settingsRef);

        if (
            !currentUser ||
            currentUser.uid !== user.uid
        ) {
            return;
        }

        if (settingsSnapshot.exists()) {
            const cloudPreferences =
                settingsSnapshot.data();

            const preferences = {
                defaultPriority:
                    cloudPreferences.defaultPriority || "Medium",

                weekStart:
                    cloudPreferences.weekStart || "Monday",

                taskReminders:
                    cloudPreferences.taskReminders === true,

                reminderTiming:
                    String(cloudPreferences.reminderTiming || "15")
            };

            displayPreferences(preferences);

            saveLocalPreferences(
                user.uid,
                preferences
            );
        }

    } catch (error) {
        console.warn(
            "Could not load settings from Firebase. Using local settings.",
            error
        );
    }
}


// =========================
// SAVE PREFERENCES
// =========================

async function savePreferences() {
    if (!currentUser) return;

    const user = currentUser;

    const preferences = {
        defaultPriority: defaultPriority
            ? defaultPriority.value
            : "Medium",

        weekStart: weekStart
            ? weekStart.value
            : "Monday",

        taskReminders: taskReminders
            ? taskReminders.checked
            : false,

        reminderTiming: reminderTiming
            ? reminderTiming.value
            : "15"
    };

    updateCalendarWeekStart(preferences.weekStart);

    // Save locally first.
    saveLocalPreferences(
        user.uid,
        preferences
    );

    // Then attempt to save to Firebase.
    try {
        const settingsRef = doc(
            db,
            "users",
            user.uid,
            "settings",
            "preferences"
        );

        await setDoc(
            settingsRef,
            preferences,
            { merge: true }
        );

    } catch (error) {
        console.warn(
            "Could not save settings to Firebase. Local copy saved.",
            error
        );
    }
}


// =========================
// DATA & STORAGE DISPLAY
// =========================

function updateStorageInformation(uid) {
    const tasks = getLocalArray(`tasks_${uid}`);
    const archive = getLocalArray(`archive_${uid}`);
    const savedNotifications = getLocalArray(
        `taskflowNotifications_${uid}`
    );

    if (storageInfo) {
        storageInfo.textContent =
            `${tasks.length} active · ${archive.length} archived · ${savedNotifications.length} notifications`;
    }
}


function setCloudStatus(status, detail, className) {
    if (cloudSyncStatus) {
        cloudSyncStatus.textContent = status;
        cloudSyncStatus.className =
            `settings-status ${className || ""}`.trim();
    }

    if (cloudSyncDetails) {
        cloudSyncDetails.textContent = detail;
    }
}


// =========================
// CHECK FIREBASE CONNECTION
// =========================

async function checkCloudConnection(user) {
    setCloudStatus(
        "Checking...",
        "Checking whether TaskFlow can reach Firebase.",
        ""
    );

    try {
        // A read-only request checks actual Firestore access.
        await getDocs(
            collection(
                db,
                "users",
                user.uid,
                "tasks"
            )
        );

        if (
            !currentUser ||
            currentUser.uid !== user.uid
        ) {
            return;
        }

        setCloudStatus(
            "Available",
            "Firebase is reachable. Your local backup remains available on this device.",
            "status-connected"
        );

    } catch (error) {
        if (
            !currentUser ||
            currentUser.uid !== user.uid
        ) {
            return;
        }

        console.warn(
            "Firebase connection check failed.",
            error
        );

        setCloudStatus(
            "Unavailable",
            "TaskFlow cannot currently reach Firebase. Your saved local data is still available on this device.",
            "status-offline"
        );
    }
}


// =========================
// BACKUP DATA HELPERS
// =========================

function documentsToArray(snapshot) {
    return snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
    }));
}


async function getCloudBackupData(user) {
    const [
        tasksSnapshot,
        archiveSnapshot,
        notificationsSnapshot,
        preferencesSnapshot,
        focusSnapshot,
        profileSnapshot
    ] = await Promise.all([
        getDocs(collection(db, "users", user.uid, "tasks")),
        getDocs(collection(db, "users", user.uid, "archive")),
        getDocs(collection(db, "users", user.uid, "notifications")),
        getDoc(doc(db, "users", user.uid, "settings", "preferences")),
        getDoc(doc(db, "users", user.uid, "focus", "settings")),
        getDoc(doc(db, "users", user.uid))
    ]);

    return {
        tasks: documentsToArray(tasksSnapshot),
        archive: documentsToArray(archiveSnapshot),
        notifications: documentsToArray(notificationsSnapshot),
        preferences: preferencesSnapshot.exists()
            ? preferencesSnapshot.data()
            : null,
        focusSettings: focusSnapshot.exists()
            ? focusSnapshot.data()
            : null,
        profile: profileSnapshot.exists()
            ? profileSnapshot.data()
            : null
    };
}


// =========================
// EXPORT BACKUP
// =========================

async function exportBackup() {
    if (!currentUser || !backupExportButton) return;

    const user = currentUser;

    backupExportButton.disabled = true;
    backupExportButton.textContent = "Preparing backup...";

    if (backupStatus) {
        backupStatus.textContent = "Preparing your TaskFlow backup.";
    }

    const localBackup = {
        tasks: getLocalArray(`tasks_${user.uid}`),
        archive: getLocalArray(`archive_${user.uid}`),
        notifications: getLocalArray(
            `taskflowNotifications_${user.uid}`
        ),
        preferences: getLocalPreferences(user.uid),
        focusTimer: getLocalValue(
            `taskflowFocusTimer_${user.uid}`
        ),
        focusNotes: localStorage.getItem(
            `taskflowFocusNotes_${user.uid}`
        ) || "",
        theme: localStorage.getItem("darkMode") || "disabled"
    };

    let cloudBackup = null;
    let cloudBackupStatus = "unavailable";

    try {
        cloudBackup = await getCloudBackupData(user);
        cloudBackupStatus = "retrieved";

    } catch (error) {
        console.warn(
            "Cloud backup data could not be retrieved. Exporting local data as well.",
            error
        );
    }

    // Do not finish an export for an account that has changed.
    if (
        !currentUser ||
        currentUser.uid !== user.uid
    ) {
        backupExportButton.disabled = false;
        backupExportButton.textContent = "Download Backup";
        return;
    }

    const backup = {
        application: "TaskFlow",
        backupVersion: 1,
        exportedAt: new Date().toISOString(),

        account: {
            email: user.email || null,
            uid: user.uid
        },

        cloudBackupStatus,

        // Cloud and local copies are kept separately.
        // This avoids silently overwriting offline changes.
        cloud: cloudBackup,
        local: localBackup
    };

    try {
        const file = new Blob(
            [JSON.stringify(backup, null, 2)],
            { type: "application/json" }
        );

        const downloadUrl =
            URL.createObjectURL(file);

        const downloadLink =
            document.createElement("a");

        const dateStamp =
            new Date().toISOString().slice(0, 10);

        downloadLink.href = downloadUrl;
        downloadLink.download =
            `TaskFlow-Backup-${dateStamp}.json`;

        document.body.appendChild(downloadLink);
        downloadLink.click();
        downloadLink.remove();

        // Give the browser time to begin the download before releasing the URL.
        setTimeout(function() {
            URL.revokeObjectURL(downloadUrl);
        }, 1000);

        if (backupStatus) {
            backupStatus.textContent =
                cloudBackup
                    ? "Backup downloaded with cloud and local data."
                    : "Backup downloaded with local data. Cloud data could not be reached.";
        }

    } catch (error) {
        console.error(
            "Could not create TaskFlow backup.",
            error
        );

        if (backupStatus) {
            backupStatus.textContent =
                "Could not create the backup. Please try again.";
        }

    } finally {
        backupExportButton.disabled = false;
        backupExportButton.textContent = "Download Backup";
    }
}


// =========================
// LOAD DATA & STORAGE
// =========================

async function loadDataStorage(user) {
    updateStorageInformation(user.uid);

    await checkCloudConnection(user);

    if (
        !currentUser ||
        currentUser.uid !== user.uid
    ) {
        return;
    }

    // Refresh local counts after the connection check.
    updateStorageInformation(user.uid);
}


// =========================
// CHANGE LISTENERS
// =========================

if (defaultPriority) {
    defaultPriority.addEventListener(
        "change",
        savePreferences
    );
}

if (weekStart) {
    weekStart.addEventListener(
        "change",
        savePreferences
    );
}

if (taskReminders) {
    taskReminders.addEventListener(
        "change",
        savePreferences
    );
}

if (reminderTiming) {
    reminderTiming.addEventListener(
        "change",
        savePreferences
    );
}

if (backupExportButton) {
    backupExportButton.addEventListener(
        "click",
        exportBackup
    );
}


// Refresh the storage figures whenever Settings is opened.

const settingsLink = document.querySelector(
    '[data-sidebar-page="settings"]'
);

if (settingsLink) {
    settingsLink.addEventListener("click", function() {
        if (!currentUser) return;

        updateStorageInformation(currentUser.uid);
        checkCloudConnection(currentUser);
    });
}


// =========================
// AUTHENTICATION
// =========================

onAuthStateChanged(auth, async function(user) {
    currentUser = user;

    if (user) {
        await Promise.all([
            loadPreferences(user),
            loadDataStorage(user)
        ]);

    } else {
        setCloudStatus(
            "Not signed in",
            "Sign in to view your account's cloud information.",
            ""
        );

        if (storageInfo) {
            storageInfo.textContent = "Unavailable";
        }
    }
});
