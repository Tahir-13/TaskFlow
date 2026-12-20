
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    collection,
    getDocs,
    getDoc,
    deleteDoc,
    doc,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


const todoList = document.getElementById("todo-list");
const searchInput = document.getElementById("search-input");


// =========================
// LOADING MESSAGE
// =========================

function showLoading() {
    if (todoList) {
        todoList.innerHTML = `
            <div class="empty">
                <h3>Loading your tasks...</h3>
                <p>Please wait while TaskFlow fetches your tasks.</p>
            </div>
        `;
    }
}


let currentSearch = "";
let currentTasks = [];
let currentArchive = [];
let currentFilter = "total";


// =========================
// FOCUS NOTES - FIREBASE
// =========================

window.loadFocusNotesFromFirebase = async function(uid) {
    const notesRef = doc(
        db,
        "users",
        uid,
        "focus",
        "settings"
    );

    const notesSnapshot = await getDoc(notesRef);

    if (notesSnapshot.exists()) {
        const data = notesSnapshot.data();

        if (typeof data.quickNotes === "string") {
            return data.quickNotes;
        }
    }

    return null;
};


window.saveFocusNotesToFirebase = async function(uid, notes) {
    const notesRef = doc(
        db,
        "users",
        uid,
        "focus",
        "settings"
    );

    await setDoc(
        notesRef,
        { quickNotes: notes },
        { merge: true }
    );
};


// =========================
// FOCUS TIMER - FIREBASE
// =========================

window.loadFocusTimerFromFirebase = async function(uid) {
    const timerRef = doc(
        db,
        "users",
        uid,
        "focus",
        "settings"
    );

    const timerSnapshot = await getDoc(timerRef);

    if (timerSnapshot.exists()) {
        const data = timerSnapshot.data();
        return data.timerSettings || null;
    }

    return null;
};


window.saveFocusTimerToFirebase = async function(uid, settings) {
    const timerRef = doc(
        db,
        "users",
        uid,
        "focus",
        "settings"
    );

    await setDoc(
        timerRef,
        { timerSettings: settings },
        { merge: true }
    );
};


// =========================
// TOAST NOTIFICATION
// =========================

function showToast(message) {
    const toast = document.createElement("div");

    toast.className = "toast";
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(function() {
        toast.classList.add("show");
    }, 10);

    setTimeout(function() {
        toast.classList.remove("show");

        setTimeout(function() {
            toast.remove();
        }, 300);

    }, 2500);
}


// =========================
// SHOW TASK SAVE TOAST
// =========================

const taskToast = localStorage.getItem("taskToast");

if (taskToast) {
    showToast(taskToast);
    localStorage.removeItem("taskToast");
}


// =========================
// LOCAL STORAGE
// =========================

function getLocalTasks(user) {
    try {
        return JSON.parse(
            localStorage.getItem(`tasks_${user.uid}`)
        ) || [];
    } catch (error) {
        console.warn("Could not read local tasks.", error);
        return [];
    }
}


function getLocalArchive(user) {
    try {
        return JSON.parse(
            localStorage.getItem(`archive_${user.uid}`)
        ) || [];
    } catch (error) {
        console.warn("Could not read local archive.", error);
        return [];
    }
}


function saveLocalTasks(user, tasks) {
    localStorage.setItem(
        `tasks_${user.uid}`,
        JSON.stringify(tasks)
    );
}


function saveLocalArchive(user, archive) {
    localStorage.setItem(
        `archive_${user.uid}`,
        JSON.stringify(archive)
    );
}


// =========================
// LOAD TASKS
// =========================

async function loadTasks(user) {
    showLoading();

    try {
        const tasksSnapshot = await getDocs(
            collection(
                db,
                "users",
                user.uid,
                "tasks"
            )
        );

        const archiveSnapshot = await getDocs(
            collection(
                db,
                "users",
                user.uid,
                "archive"
            )
        );

        currentTasks = tasksSnapshot.docs.map(
            document => ({
                id: document.id,
                ...document.data()
            })
        );

        currentArchive = archiveSnapshot.docs.map(
            document => ({
                id: document.id,
                ...document.data()
            })
        );

        saveLocalTasks(user, currentTasks);
        saveLocalArchive(user, currentArchive);

        displayTasks();

    } catch (error) {
        console.error(
            "Could not load tasks:",
            error
        );

        currentTasks = getLocalTasks(user);
        currentArchive = getLocalArchive(user);

        displayTasks();
    }
}


// =========================
// TASK STATUS
// =========================

function getTaskStatus(task) {
    if (!task.date) {
        return "no-date";
    }

    const today = new Date();

    today.setHours(0, 0, 0, 0);

    const dateParts = task.date.split("-");

    const taskDate = new Date(
        Number(dateParts[0]),
        Number(dateParts[1]) - 1,
        Number(dateParts[2])
    );

    taskDate.setHours(0, 0, 0, 0);

    if (taskDate < today) {
        return "overdue";
    }

    if (taskDate.getTime() === today.getTime()) {
        return "today";
    }

    return "upcoming";
}


// =========================
// DASHBOARD
// =========================

function updateDashboard() {
    const total = currentTasks.length + currentArchive.length;
    const pending = currentTasks.length;
    const completed = currentArchive.length;

    let overdue = 0;
    let today = 0;
    let upcoming = 0;

    currentTasks.forEach(task => {
        const status = getTaskStatus(task);

        if (status === "overdue") overdue++;
        if (status === "today") today++;
        if (status === "upcoming") upcoming++;
    });

    const totalCount = document.getElementById("total-count");
    const pendingCount = document.getElementById("pending-count");
    const completedCount = document.getElementById("completed-count");
    const overdueCount = document.getElementById("overdue-count");
    const todayCount = document.getElementById("today-count");
    const upcomingCount = document.getElementById("upcoming-count");

    if (totalCount) totalCount.textContent = total;
    if (pendingCount) pendingCount.textContent = pending;
    if (completedCount) completedCount.textContent = completed;
    if (overdueCount) overdueCount.textContent = overdue;
    if (todayCount) todayCount.textContent = today;
    if (upcomingCount) upcomingCount.textContent = upcoming;
}


// =========================
// SEND TASKS TO OTHER PANELS
// =========================

function sendTasksToPanels() {
    if (typeof window.setCalendarTasks === "function") {
        window.setCalendarTasks(currentTasks);
    }

    if (typeof window.setCategoryTasks === "function") {
        window.setCategoryTasks(currentTasks);
    }

    if (typeof window.setImportantTasks === "function") {
        window.setImportantTasks(currentTasks);
    }

    if (typeof window.setFocusTasks === "function") {
        window.setFocusTasks(currentTasks);
    }

    if (typeof window.setStatisticsTasks === "function") {
        window.setStatisticsTasks(currentTasks, currentArchive);
    }

    if (typeof window.setNotificationTasks === "function") {
        window.setNotificationTasks(currentTasks);
    }
}


// =========================
// DISPLAY TASKS
// =========================

function displayTasks() {
    sendTasksToPanels();

    if (!todoList) {
        return;
    }

    let tasks = [...currentTasks];

    if (currentFilter === "pending") {
        tasks = tasks.filter(() => true);
    }

    if (currentFilter === "overdue") {
        tasks = tasks.filter(task => {
            return getTaskStatus(task) === "overdue";
        });
    }

    if (currentFilter === "today") {
        tasks = tasks.filter(task => {
            return getTaskStatus(task) === "today";
        });
    }

    if (currentFilter === "upcoming") {
        tasks = tasks.filter(task => {
            return getTaskStatus(task) === "upcoming";
        });
    }

    if (currentSearch !== "") {
        tasks = tasks.filter(task => {
            return (
                (task.title || "").toLowerCase().includes(currentSearch) ||
                (task.description || "").toLowerCase().includes(currentSearch) ||
                (task.goal || "").toLowerCase().includes(currentSearch) ||
                (task.priority || "").toLowerCase().includes(currentSearch)
            );
        });
    }

    todoList.innerHTML = "";

    if (tasks.length === 0) {
        if (currentSearch !== "") {
            todoList.innerHTML = `
                <div class="empty">
                    <h3>No matching tasks found</h3>
                    <p>
                        We couldn't find any tasks matching
                        "${currentSearch}".
                        Try a different search term.
                    </p>
                </div>
            `;
        } else {
            todoList.innerHTML = `
                <div class="empty">
                    <h3>No tasks found</h3>
                    <p>
                        Create a new task or try another search.
                    </p>
                </div>
            `;
        }

        updateDashboard();
        return;
    }

    tasks.forEach(task => {
        const taskCard = document.createElement("div");

        const status = getTaskStatus(task);

        const categoryIcons = {
            "School": "📚",
            "Coding": "💻",
            "Personal": "🏠",
            "Projects": "🎯",
            "Exercise": "🏃",
            "Meditation": "🧘",
            "Study / Research": "🔬",
            "General": "📌"
        };

        const taskIcon = categoryIcons[task.category] || "📌";

        taskCard.className = `task-card task-${status}`;

        taskCard.innerHTML = `
            <h2>
                ${taskIcon} ${task.title || "Untitled Task"}
            </h2>

            <p>
                <span class="task-status ${status}">
                    ${
                        status === "overdue" ? "Overdue" :
                        status === "today" ? "Due Today" :
                        status === "upcoming" ? "Upcoming" :
                        "No Due Date"
                    }
                </span>
            </p>

            <p>
                <strong>Description:</strong>
                ${task.description || "No description"}
            </p>

            <p>
                <strong>Goal:</strong>
                ${task.goal || "No goal"}
            </p>

            <p>
                <strong>Category:</strong>
                ${task.category || "School"}
            </p>

            <p>
                <strong>Due:</strong>
                ${task.date || "No date"}
                ${task.time || ""}
            </p>

            <p>
                <strong>Priority:</strong>
                <span class="priority-badge priority-${(task.priority || "medium").toLowerCase()}">
                    ${task.priority || "Medium"}
                </span>
            </p>

            <div class="task-buttons">
                <button class="edit-btn">
                    ✏️ Edit
                </button>

                <button class="complete-btn">
                    ✅ Complete
                </button>

                <button class="delete-btn">
                    🗑️ Delete
                </button>
            </div>
        `;


        // =========================
        // COMPLETE TASK
        // =========================

        taskCard
            .querySelector(".complete-btn")
            .addEventListener("click", async function() {
                const user = auth.currentUser;

                if (!user) return;

                try {
                    const completedTask = {
                        ...task,
                        completedAt: new Date().toISOString()
                    };

                    await setDoc(
                        doc(
                            db,
                            "users",
                            user.uid,
                            "archive",
                            String(task.id)
                        ),
                        completedTask
                    );

                    await deleteDoc(
                        doc(
                            db,
                            "users",
                            user.uid,
                            "tasks",
                            String(task.id)
                        )
                    );

                    currentTasks = currentTasks.filter(
                        item => item.id !== task.id
                    );

                    currentArchive = currentArchive.filter(
                        item => item.id !== task.id
                    );

                    currentArchive.push(completedTask);

                    saveLocalTasks(user, currentTasks);
                    saveLocalArchive(user, currentArchive);

                    showToast("✅ Task completed successfully");

                    displayTasks();

                } catch (error) {
                    console.error(
                        "Could not complete task:",
                        error
                    );

                    alert(
                        "Could not complete the task. Please try again."
                    );
                }
            });


        // =========================
        // EDIT TASK
        // =========================

        taskCard
            .querySelector(".edit-btn")
            .addEventListener("click", function() {
                localStorage.setItem(
                    "editTask",
                    JSON.stringify(task)
                );

                window.location.href = "create.html";
            });


        // =========================
        // DELETE TASK
        // =========================

        taskCard
            .querySelector(".delete-btn")
            .addEventListener("click", async function() {
                const user = auth.currentUser;

                if (!user) return;

                const confirmed = confirm(
                    "Are you sure you want to delete this task?"
                );

                if (!confirmed) return;

                try {
                    await deleteDoc(
                        doc(
                            db,
                            "users",
                            user.uid,
                            "tasks",
                            String(task.id)
                        )
                    );

                    currentTasks = currentTasks.filter(
                        item => item.id !== task.id
                    );

                    saveLocalTasks(user, currentTasks);

                    displayTasks();

                } catch (error) {
                    console.error(
                        "Could not delete task:",
                        error
                    );

                    alert(
                        "Could not delete the task. Please try again."
                    );
                }
            });


        todoList.appendChild(taskCard);
    });

    updateDashboard();
}


// =========================
// SEARCH
// =========================

if (searchInput) {
    searchInput.addEventListener("input", function() {
        currentSearch = this.value.toLowerCase().trim();
        displayTasks();
    });
}


// =========================
// DASHBOARD FILTERS
// =========================

function setSelectedCard(card) {
    document
        .querySelectorAll(".stat-card")
        .forEach(function(item) {
            item.classList.remove("selected-card");
        });

    if (card) {
        card.classList.add("selected-card");
    }
}


const totalCard = document.getElementById("total-card");
const pendingCard = document.getElementById("pending-card");
const completedCard = document.getElementById("completed-card");
const overdueCard = document.getElementById("overdue-card");
const todayCard = document.getElementById("today-card");
const upcomingCard = document.getElementById("upcoming-card");


// TOTAL

if (totalCard) {
    totalCard.addEventListener("click", function() {
        currentFilter = "total";
        setSelectedCard(totalCard);
        displayTasks();
    });
}


// PENDING

if (pendingCard) {
    pendingCard.addEventListener("click", function() {
        currentFilter = "pending";
        setSelectedCard(pendingCard);
        displayTasks();
    });
}


// COMPLETED

if (completedCard) {
    completedCard.addEventListener("click", function() {
        setSelectedCard(completedCard);
        window.location.href = "archive.html";
    });
}


// OVERDUE

if (overdueCard) {
    overdueCard.addEventListener("click", function() {
        currentFilter = "overdue";
        setSelectedCard(overdueCard);
        displayTasks();
    });
}


// DUE TODAY

if (todayCard) {
    todayCard.addEventListener("click", function() {
        currentFilter = "today";
        setSelectedCard(todayCard);
        displayTasks();
    });
}


// UPCOMING

if (upcomingCard) {
    upcomingCard.addEventListener("click", function() {
        currentFilter = "upcoming";
        setSelectedCard(upcomingCard);
        displayTasks();
    });
}


// =========================
// FIREBASE AUTH
// =========================

onAuthStateChanged(
    auth,
    async function(user) {
        if (!user) {
            window.location.href = "login.html";
            return;
        }

        if (!user.emailVerified) {
            window.location.href = "login.html";
            return;
        }

        await loadTasks(user);

        if (typeof window.initializeFocusNotes === "function") {
            window.initializeFocusNotes(user.uid);
        }

        if (typeof window.initializeFocusTimer === "function") {
            window.initializeFocusTimer(user.uid);
        }
    }
);
