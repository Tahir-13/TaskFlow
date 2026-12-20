
// =========================
// TASKFLOW CREATE / EDIT
// =========================

import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    doc,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


const taskForm = document.getElementById("taskForm");


// =========================
// CURRENT EDIT TASK
// =========================

const editTask =
    JSON.parse(localStorage.getItem("editTask")) || null;


// Prevent duplicate submit listeners
let formListenerAttached = false;


// =========================
// FILL FORM WHEN EDITING
// =========================

function fillEditForm() {

    if (!editTask) return;

    document.getElementById("title").value =
        editTask.title || "";

    document.getElementById("description").value =
        editTask.description || "";

    document.getElementById("goal").value =
        editTask.goal || "";

    document.getElementById("category").value =
        editTask.category || "School";

    document.getElementById("date").value =
        editTask.date || "";

    document.getElementById("time").value =
        editTask.time || "";

    document.getElementById("priority").value =
        editTask.priority || "";

    document.getElementById("important").checked =
        editTask.important || false;

}


// =========================
// APPLY DEFAULT TASK PRIORITY
// =========================

function applyDefaultPriority(user) {

    // Don't override an existing task's priority
    if (editTask) return;

    const savedSettings = JSON.parse(
        localStorage.getItem(`taskflowSettings_${user.uid}`)
    ) || {};

    const priorityInput =
        document.getElementById("priority");

    if (savedSettings.defaultPriority) {
        priorityInput.value =
            savedSettings.defaultPriority;
    }

}


// =========================
// LOCAL STORAGE
// =========================

function saveLocalTask(task, user) {

    if (!user) return;

    const storageKey =
        `tasks_${user.uid}`;

    let tasks = [];

    try {

        tasks = JSON.parse(
            localStorage.getItem(storageKey)
        ) || [];

        if (!Array.isArray(tasks)) {
            tasks = [];
        }

    } catch (error) {

        console.error(
            "Could not read local tasks:",
            error
        );

        tasks = [];

    }


    if (editTask) {

        const taskExists = tasks.some(
            oldTask => oldTask.id === task.id
        );

        if (taskExists) {

            tasks = tasks.map(oldTask => {

                return oldTask.id === task.id
                    ? task
                    : oldTask;

            });

        } else {

            // Add it if it is missing from local storage
            tasks.push(task);

        }

    } else {

        tasks.push(task);

    }


    localStorage.setItem(
        storageKey,
        JSON.stringify(tasks)
    );

}


// =========================
// SAVE TASK
// =========================

async function saveTask(user) {

    const task = {

        // Preserve the original ID when editing
        id: editTask
            ? editTask.id
            : String(Date.now()),

        title:
            document.getElementById("title").value.trim(),

        description:
            document.getElementById("description").value.trim(),

        goal:
            document.getElementById("goal").value.trim(),

        date:
            document.getElementById("date").value,

        time:
            document.getElementById("time").value,

        priority:
            document.getElementById("priority").value,

        category:
            document.getElementById("category").value,

        important:
            document.getElementById("important").checked,

        completed:
            editTask
                ? editTask.completed || false
                : false

    };


    try {

        // Save to this user's Firestore tasks

        await setDoc(
            doc(
                db,
                "users",
                user.uid,
                "tasks",
                String(task.id)
            ),
            task
        );


        // Also save a local copy

        saveLocalTask(task, user);


        // Save success message

        localStorage.setItem(
            "taskToast",
            editTask
                ? "✅ Task updated successfully"
                : "✅ Task created successfully"
        );


        // Remove edit mode

        localStorage.removeItem("editTask");


        // Return home

        window.location.href = "index.html";


    } catch (error) {

        console.error(
            "Firestore save failed:",
            error
        );


        // Save locally if Firestore is unavailable

        saveLocalTask(task, user);


        localStorage.removeItem("editTask");


        localStorage.setItem(
            "taskToast",
            editTask
                ? "✅ Task updated locally"
                : "✅ Task created locally"
        );


        alert(
            "Your task was saved on this device. It will need to sync with Firebase when your connection is available."
        );


        window.location.href = "index.html";

    }

}


// =========================
// WAIT FOR FIREBASE LOGIN
// =========================

onAuthStateChanged(
    auth,
    function(user) {

        if (!user) {

            window.location.href = "login.html";

            return;

        }


        // Make sure the user is verified

        if (!user.emailVerified) {

            window.location.href = "login.html";

            return;

        }


        fillEditForm();

        applyDefaultPriority(user);


        // =========================
        // FORM SUBMIT
        // =========================

        if (!formListenerAttached) {

            formListenerAttached = true;

            taskForm.addEventListener(
                "submit",
                async function(event) {

                    event.preventDefault();

                    const titleInput =
                        document.getElementById("title");

                    if (!titleInput.value.trim()) {

                        titleInput.setCustomValidity(
                            "Please enter a task title."
                        );

                        titleInput.reportValidity();

                        return;

                    }

                    titleInput.setCustomValidity("");

                    await saveTask(user);

                }
            );

        }

    }
);
