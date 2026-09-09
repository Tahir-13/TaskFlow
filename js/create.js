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

    document.getElementById("date").value =
        editTask.date || "";

    document.getElementById("time").value =
        editTask.time || "";

    document.getElementById("priority").value =
        editTask.priority || "";

}


// =========================
// LOCAL STORAGE
// =========================

function saveLocalTask(task) {

    const user = auth.currentUser;

    if (!user) return;


    const storageKey =
        `tasks_${user.uid}`;


    let tasks =
        JSON.parse(
            localStorage.getItem(storageKey)
        ) || [];


    if (editTask) {

        tasks = tasks.map(oldTask => {

            if (oldTask.id === task.id) {

                return task;

            }

            return oldTask;

        });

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

        saveLocalTask(task);


        // Remove edit mode

        localStorage.removeItem("editTask");


        // Return home

        window.location.href =
            "index.html";


    } catch (error) {

        console.error(
            "Firestore save failed:",
            error
        );


        // If there is no internet,
        // save locally instead

        saveLocalTask(task);


        localStorage.removeItem(
            "editTask"
        );


        alert(
            "No internet connection. Your task was saved on this device and will be synced later."
        );


        window.location.href =
            "index.html";

    }

}


// =========================
// WAIT FOR FIREBASE LOGIN
// =========================

onAuthStateChanged(
    auth,
    function(user) {

        if (!user) {

            window.location.href =
                "login.html";

            return;

        }


        // Make sure the user is verified

        if (!user.emailVerified) {

            window.location.href =
                "login.html";

            return;

        }


        fillEditForm();


        // =========================
        // FORM SUBMIT
        // =========================

        taskForm.addEventListener(
            "submit",
            async function(event) {

                event.preventDefault();


                await saveTask(user);

            }
        );

    }
);