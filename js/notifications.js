
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    collection,
    doc,
    getDocs,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


// =========================
// NOTIFICATION ELEMENTS
// =========================

const notificationsList =
    document.getElementById("notificationsList");

const notificationsEmpty =
    document.getElementById("notificationsEmpty");

const unreadCount =
    document.getElementById("unreadCount");

const markAllRead =
    document.getElementById("markAllRead");

const notificationsLink = document.querySelector(
    '[data-sidebar-page="notifications"]'
);

const sidebarToggle =
    document.getElementById("sidebarToggle");


// =========================
// NOTIFICATION STATE
// =========================

let currentUser = null;
let currentTasks = [];
let notifications = [];

let reminderInterval = null;
let checkingReminders = false;
let hasReceivedTasks = false;


// =========================
// UNREAD BADGES
// =========================

function createBadge(parent, id, extraClass = "") {

    if (!parent) return null;

    let badge = document.getElementById(id);

    if (!badge) {

        badge = document.createElement("span");

        badge.id = id;

        badge.className =
            `notification-badge ${extraClass}`.trim();

        badge.setAttribute("aria-live", "polite");
        badge.setAttribute("aria-atomic", "true");

        parent.appendChild(badge);
    }

    return badge;
}


const sidebarNotificationBadge = createBadge(
    notificationsLink,
    "sidebarNotificationBadge"
);

const toggleNotificationBadge = createBadge(
    sidebarToggle,
    "sidebarToggleNotificationBadge",
    "sidebar-toggle-notification-badge"
);


function updateNotificationBadges(unread) {

    const displayCount =
        unread > 99 ? "99+" : String(unread);

    const shouldShow = unread > 0;

    if (sidebarNotificationBadge) {

        sidebarNotificationBadge.textContent =
            displayCount;

        sidebarNotificationBadge.hidden =
            !shouldShow;

        sidebarNotificationBadge.setAttribute(
            "aria-label",
            `${unread} unread notifications`
        );
    }

    if (toggleNotificationBadge) {

        toggleNotificationBadge.textContent =
            displayCount;

        toggleNotificationBadge.hidden =
            !shouldShow;

        toggleNotificationBadge.setAttribute(
            "aria-label",
            `${unread} unread notifications`
        );
    }
}


// =========================
// LOCAL STORAGE
// =========================

function getLocalNotifications(uid) {

    try {

        const saved = localStorage.getItem(
            `taskflowNotifications_${uid}`
        );

        return saved ? JSON.parse(saved) : [];

    } catch (error) {

        console.warn(
            "Could not load local notifications.",
            error
        );

        return [];
    }
}


function saveLocalNotifications() {

    if (!currentUser) return;

    try {

        localStorage.setItem(
            `taskflowNotifications_${currentUser.uid}`,
            JSON.stringify(notifications)
        );

    } catch (error) {

        console.warn(
            "Could not save local notifications.",
            error
        );
    }
}


// =========================
// LOAD NOTIFICATIONS
// =========================

async function loadNotifications(user) {

    currentUser = user;

    notifications =
        getLocalNotifications(user.uid);

    renderNotifications();

    try {

        const notificationsRef = collection(
            db,
            "users",
            user.uid,
            "notifications"
        );

        const snapshot =
            await getDocs(notificationsRef);


        // Ignore results from an old account.

        if (
            !currentUser ||
            currentUser.uid !== user.uid
        ) {
            return;
        }


        notifications = snapshot.docs.map(document => ({
            id: document.id,
            ...document.data()
        }));

        saveLocalNotifications();

        renderNotifications();

    } catch (error) {

        console.warn(
            "Could not load notifications from Firebase. Using local history.",
            error
        );
    }
}


// =========================
// SAVE NOTIFICATION
// =========================

async function saveNotification(notification) {

    if (!currentUser) return;

    const user = currentUser;

    const existing = notifications.some(item => {
        return item.id === notification.id;
    });

    if (existing) return;


    notifications.unshift(notification);

    saveLocalNotifications();

    renderNotifications();


    try {

        const notificationRef = doc(
            db,
            "users",
            user.uid,
            "notifications",
            notification.id
        );

        await setDoc(
            notificationRef,
            notification
        );

    } catch (error) {

        console.warn(
            "Could not save notification to Firebase. Local copy saved.",
            error
        );
    }
}


// =========================
// SAVE UPDATED NOTIFICATION
// =========================

async function updateNotificationInFirebase(
    notification,
    user
) {

    if (!user) return;

    try {

        const notificationRef = doc(
            db,
            "users",
            user.uid,
            "notifications",
            notification.id
        );

        await setDoc(
            notificationRef,
            notification,
            { merge: true }
        );

    } catch (error) {

        console.warn(
            "Could not update notification in Firebase.",
            error
        );
    }
}


// =========================
// GET REMINDER PREFERENCES
// =========================

function getReminderPreferences() {

    const defaults = {
        taskReminders: false,
        reminderTiming: "15"
    };

    if (!currentUser) return defaults;

    try {

        const saved = localStorage.getItem(
            `taskflowSettings_${currentUser.uid}`
        );

        if (!saved) return defaults;

        const preferences = JSON.parse(saved);

        return {

            taskReminders:
                preferences.taskReminders === true,

            reminderTiming:
                String(preferences.reminderTiming || "15")

        };

    } catch (error) {

        console.warn(
            "Could not read reminder preferences.",
            error
        );

        return defaults;
    }
}


// =========================
// GET TASK DEADLINE
// =========================

function getTaskDueTime(task) {

    if (!task || !task.date || !task.time) {
        return null;
    }

    const dueDate = new Date(
        `${task.date}T${task.time}:00`
    );

    const dueTime = dueDate.getTime();

    return Number.isNaN(dueTime)
        ? null
        : dueTime;
}


// =========================
// DEACTIVATE OUTDATED REMINDERS
// =========================

async function reconcileTaskNotifications() {

    if (!currentUser || !hasReceivedTasks) return;

    const user = currentUser;

    let changed = false;

    const activeTasks = new Map();

    currentTasks.forEach(task => {

        if (task.id) {

            activeTasks.set(
                String(task.id),
                task
            );

        }

    });


    for (const notification of notifications) {

        // Only process task reminders.

        if (!notification.taskId) continue;

        // Don't process an already inactive reminder.

        if (notification.status === "inactive") {
            continue;
        }


        const task = activeTasks.get(
            String(notification.taskId)
        );


        let reason = null;


        // Task was deleted or is no longer in active tasks.

        if (!task) {

            reason = "Task is no longer active.";

        }

        // Task has been completed.

        else if (task.completed === true) {

            reason = "Task has been completed.";

        }

        // Task deadline has changed.

        else {

            const currentDueTime =
                getTaskDueTime(task);

            if (
                currentDueTime === null ||
                Number(notification.dueAt) !== currentDueTime
            ) {

                reason = "Task deadline has changed.";

            }
        }


        if (!reason) continue;


        // Keep the notification in history,
        // but make it inactive and read.

        notification.status = "inactive";

        notification.inactiveReason = reason;

        notification.inactiveAt = Date.now();

        notification.read = true;

        changed = true;

    }


    if (!changed) return;


    saveLocalNotifications();

    renderNotifications();


    // Save changes to the correct user's Firebase account.

    for (const notification of notifications) {

        if (
            notification.status === "inactive" &&
            notification.inactiveAt
        ) {

            if (
                !currentUser ||
                currentUser.uid !== user.uid
            ) {
                return;
            }

            await updateNotificationInFirebase(
                notification,
                user
            );
        }
    }
}


// =========================
// CHECK TASK DEADLINES
// =========================

async function checkTaskReminders() {

    if (
        !currentUser ||
        checkingReminders
    ) {
        return;
    }

    checkingReminders = true;

    const user = currentUser;

    try {

        const preferences =
            getReminderPreferences();


        if (!preferences.taskReminders) {
            return;
        }


        const reminderMinutes =
            Number(preferences.reminderTiming);


        if (![5, 15, 30, 60].includes(reminderMinutes)) {
            return;
        }


        const now = Date.now();


        for (const task of currentTasks) {

            // Stop if the account changes.

            if (
                !currentUser ||
                currentUser.uid !== user.uid
            ) {
                break;
            }


            // Ignore completed or incomplete tasks.

            if (
                task.completed === true ||
                !task.id ||
                !task.date ||
                !task.time
            ) {
                continue;
            }


            const dueTime =
                getTaskDueTime(task);

            if (dueTime === null) continue;


            const reminderTime =
                dueTime - reminderMinutes * 60 * 1000;


            // Only remind during the selected window.

            if (
                now >= reminderTime &&
                now < dueTime
            ) {

                const notificationId =
                    `task-${encodeURIComponent(task.id)}-${dueTime}-${reminderMinutes}`;


                const minutesRemaining = Math.max(
                    1,
                    Math.ceil((dueTime - now) / 60000)
                );


                const notification = {

                    id: notificationId,

                    taskId: task.id,

                    title: "Upcoming Task Deadline",

                    message:
                        `"${task.title || "Untitled Task"}" is due in about ${minutesRemaining} minute${minutesRemaining === 1 ? "" : "s"}.`,

                    createdAt: Date.now(),

                    dueAt: dueTime,

                    read: false,

                    status: "active"

                };


                await saveNotification(notification);

            }

        }

    } catch (error) {

        console.error(
            "Reminder check failed:",
            error
        );

    } finally {

        checkingReminders = false;

    }
}


// =========================
// RECEIVE TASKS FROM APP
// =========================

window.setNotificationTasks = function(tasks) {

    currentTasks = Array.isArray(tasks)
        ? tasks
        : [];

    hasReceivedTasks = true;


    // First update old reminders.
    // Then check for new reminders.

    reconcileTaskNotifications().then(() => {

        checkTaskReminders();

    });

};


// =========================
// RENDER NOTIFICATIONS
// =========================

function renderNotifications() {

    if (!notificationsList) return;


    notificationsList
        .querySelectorAll(".notification-item")
        .forEach(item => item.remove());


    const unread = notifications.filter(
        notification =>
            notification.read !== true &&
            notification.status !== "inactive"
    ).length;


    if (unreadCount) {

        unreadCount.textContent =
            `${unread} unread`;

    }


    updateNotificationBadges(unread);


    if (notificationsEmpty) {

        notificationsEmpty.style.display =
            notifications.length === 0
                ? "block"
                : "none";

    }


    if (notifications.length === 0) return;


    notifications.forEach(notification => {

        const item = document.createElement("div");


        const isInactive =
            notification.status === "inactive";


        item.className =
            isInactive
                ? "notification-item inactive"
                : notification.read === true
                    ? "notification-item"
                    : "notification-item unread";


        const content = document.createElement("div");

        content.className = "notification-content";


        const heading = document.createElement("h4");

        heading.textContent =
            notification.title || "Task Reminder";


        const message = document.createElement("p");

        message.textContent =
            notification.message || "";


        const date = document.createElement("small");

        date.textContent = new Date(
            notification.createdAt
        ).toLocaleString();


        content.appendChild(heading);

        content.appendChild(message);

        content.appendChild(date);


        // Show the inactive status in history.

        if (isInactive) {

            const status = document.createElement("small");

            status.className = "notification-status";

            status.textContent = "No longer active";

            content.appendChild(status);

        }


        item.appendChild(content);


        // Only active unread notifications
        // can display the mark-as-read button.

        if (
            notification.read !== true &&
            !isInactive
        ) {

            const button =
                document.createElement("button");


            button.type = "button";

            button.title = "Mark as read";

            button.setAttribute(
                "aria-label",
                "Mark notification as read"
            );


            button.innerHTML =
                '<i class="fa-solid fa-check"></i>';


            button.addEventListener("click", function() {

                markNotificationRead(notification.id);

            });


            item.appendChild(button);

        }


        notificationsList.appendChild(item);

    });

}


// =========================
// MARK NOTIFICATION AS READ
// =========================

async function markNotificationRead(notificationId) {

    if (!currentUser) return;


    const user = currentUser;


    const notification = notifications.find(
        item => item.id === notificationId
    );


    if (
        !notification ||
        notification.read === true ||
        notification.status === "inactive"
    ) {
        return;
    }


    notification.read = true;


    saveLocalNotifications();

    renderNotifications();


    try {

        const notificationRef = doc(
            db,
            "users",
            user.uid,
            "notifications",
            notificationId
        );


        await setDoc(
            notificationRef,
            { read: true },
            { merge: true }
        );


    } catch (error) {

        console.warn(
            "Could not update notification in Firebase.",
            error
        );

    }

}


// =========================
// MARK ALL AS READ
// =========================

if (markAllRead) {

    markAllRead.addEventListener(
        "click",
        async function() {

            if (!currentUser) return;


            const unreadNotifications =
                notifications.filter(item => {

                    return (
                        item.read !== true &&
                        item.status !== "inactive"
                    );

                });


            for (const notification of unreadNotifications) {

                await markNotificationRead(
                    notification.id
                );

            }

        }
    );

}


// =========================
// START REMINDER CHECKING
// =========================

function startReminderChecking() {

    if (reminderInterval) {

        clearInterval(reminderInterval);

    }


    // Check immediately.

    checkTaskReminders();


    // Continue checking every 30 seconds.

    reminderInterval = setInterval(
        checkTaskReminders,
        30000
    );

}


// =========================
// CHECK WHEN RETURNING TO TASKFLOW
// =========================

function checkRemindersOnReturn() {

    if (document.visibilityState !== "visible") {
        return;
    }

    checkTaskReminders();

}


document.addEventListener(
    "visibilitychange",
    checkRemindersOnReturn
);


window.addEventListener(
    "focus",
    checkRemindersOnReturn
);


window.addEventListener(
    "pageshow",
    checkRemindersOnReturn
);


// =========================
// AUTHENTICATION
// =========================

onAuthStateChanged(auth, async function(user) {

    if (reminderInterval) {

        clearInterval(reminderInterval);

        reminderInterval = null;

    }


    currentUser = user;

    currentTasks = [];

    notifications = [];

    checkingReminders = false;

    hasReceivedTasks = false;


    if (!user) {

        if (notificationsList) {

            notificationsList
                .querySelectorAll(".notification-item")
                .forEach(item => item.remove());

        }


        if (notificationsEmpty) {

            notificationsEmpty.style.display = "block";

        }


        if (unreadCount) {

            unreadCount.textContent = "0 unread";

        }


        updateNotificationBadges(0);

        return;

    }


    await loadNotifications(user);


    // Make sure this account is still active.

    if (
        !currentUser ||
        currentUser.uid !== user.uid
    ) {
        return;
    }


    // If the app has already supplied its tasks,
    // reconcile the loaded notification history.

    if (hasReceivedTasks) {

        await reconcileTaskNotifications();

    }


    startReminderChecking();

});
