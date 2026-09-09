// =========================
// TASKFLOW ARCHIVE
// FIRESTORE VERSION
// =========================

import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    collection,
    getDocs,
    setDoc,
    deleteDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


// =========================
// ELEMENTS
// =========================

const archiveList =
    document.getElementById("archive-list");

const deleteOverlay =
    document.getElementById("delete-overlay");

const cancelDelete =
    document.getElementById("cancel-delete");

const confirmDelete =
    document.getElementById("confirm-delete");

const filterButtons =
    document.querySelectorAll(".filter-btn");

const archiveSort =
    document.getElementById("archive-sort");


let archiveTasks = [];

let currentFilter = "all";

let currentSort = "newest";

let taskToDelete = null;


// =========================
// LOAD ARCHIVE
// =========================

async function loadArchive(user) {

    try {

        const archiveSnapshot =
            await getDocs(
                collection(
                    db,
                    "users",
                    user.uid,
                    "archive"
                )
            );


        archiveTasks =
            archiveSnapshot.docs.map(
                document => ({
                    id: document.id,
                    ...document.data()
                })
            );


        // Save a user-specific local backup

        localStorage.setItem(
            `archive_${user.uid}`,
            JSON.stringify(archiveTasks)
        );


        displayArchive();


    } catch (error) {

        console.error(
            "Could not load archive from Firestore:",
            error
        );


        // Offline fallback

        archiveTasks =
            JSON.parse(
                localStorage.getItem(
                    `archive_${user.uid}`
                )
            ) || [];


        displayArchive();

    }

}


// =========================
// DISPLAY ARCHIVE
// =========================

function displayArchive() {

    let archive =
        [...archiveTasks];


    // =========================
    // FILTER
    // =========================

    if (currentFilter !== "all") {

        archive =
            archive.filter(
                task =>
                    (task.priority || "Medium") ===
                    currentFilter
            );

    }


    // =========================
    // SORT
    // =========================

    archive.sort((a, b) => {

        const dateA =
            new Date(
                a.completedDate || 0
            );

        const dateB =
            new Date(
                b.completedDate || 0
            );


        if (currentSort === "newest") {

            return dateB - dateA;

        }


        return dateA - dateB;

    });


    archiveList.innerHTML = "";


    // =========================
    // EMPTY
    // =========================

    if (archive.length === 0) {

        archiveList.innerHTML = `

            <div class="empty">

                <h3>No completed tasks</h3>

                <p>
                    Complete a task and it will appear here.
                </p>

            </div>

        `;

        return;

    }


    // =========================
    // CREATE CARDS
    // =========================

    archive.forEach(task => {

        const card =
            document.createElement("div");


        card.className =
            "archive-card";


        card.innerHTML = `

            <h2>
                ✅ ${task.title}
            </h2>


            <div class="completed-badge">

                <i class="fa-solid fa-circle-check"></i>

                Completed

            </div>


            <p>

                <strong>Description:</strong>

                ${task.description || "No description"}

            </p>


            <p>

                <strong>Goal:</strong>

                ${task.goal || "No goal"}

            </p>


            <p>

                <strong>Due:</strong>

                ${task.date || "No date"}

                ${task.time || ""}

            </p>


            <p>

                <strong>Priority:</strong>

                ${task.priority || "Medium"}

            </p>


            <p>

                <strong>Completed:</strong>

                ${
                    task.completedDate
                        ? new Date(
                            task.completedDate
                        ).toLocaleString()
                        : "Unknown"
                }

            </p>


            <div class="archive-buttons">


                <button class="restore-btn">

                    🔄 Restore

                </button>


                <button class="permanent-delete-btn">

                    🗑 Delete Forever

                </button>


            </div>

        `;


        // =========================
        // RESTORE
        // =========================

        card
            .querySelector(".restore-btn")
            .addEventListener(
                "click",
                async function () {

                    const user =
                        auth.currentUser;


                    if (!user) return;


                    try {

                        // Remove completed status

                        const restoredTask = {
                            ...task,
                            completed: false
                        };


                        delete restoredTask.completedDate;


                        // Put task back into tasks

                        await setDoc(

                            doc(
                                db,
                                "users",
                                user.uid,
                                "tasks",
                                String(task.id)
                            ),

                            restoredTask

                        );


                        // Remove from archive

                        await deleteDoc(

                            doc(
                                db,
                                "users",
                                user.uid,
                                "archive",
                                String(task.id)
                            )

                        );


                        // Update screen

                        archiveTasks =
                            archiveTasks.filter(
                                item =>
                                    item.id !== task.id
                            );


                        localStorage.setItem(

                            `archive_${user.uid}`,

                            JSON.stringify(
                                archiveTasks
                            )

                        );


                        displayArchive();


                    } catch (error) {

                        console.error(
                            "Could not restore task:",
                            error
                        );


                        alert(
                            "Could not restore the task. Please try again."
                        );

                    }

                }
            );


        // =========================
        // DELETE FOREVER
        // =========================

        card
            .querySelector(
                ".permanent-delete-btn"
            )
            .addEventListener(
                "click",
                function () {

                    taskToDelete =
                        task;


                    deleteOverlay.classList.add(
                        "active"
                    );

                }
            );


        archiveList.appendChild(card);

    });

}


// =========================
// FILTER BUTTONS
// =========================

filterButtons.forEach(button => {

    button.addEventListener(
        "click",
        function () {

            filterButtons.forEach(
                btn =>
                    btn.classList.remove(
                        "active"
                    )
            );


            this.classList.add(
                "active"
            );


            currentFilter =
                this.dataset.filter;


            displayArchive();

        }
    );

});


// =========================
// SORT
// =========================

if (archiveSort) {

    archiveSort.addEventListener(
        "change",
        function () {

            currentSort =
                this.value;


            displayArchive();

        }
    );

}


// =========================
// CONFIRM DELETE
// =========================

if (confirmDelete) {

    confirmDelete.addEventListener(
        "click",
        async function () {

            if (!taskToDelete) return;


            const user =
                auth.currentUser;


            if (!user) return;


            try {

                await deleteDoc(

                    doc(
                        db,
                        "users",
                        user.uid,
                        "archive",
                        String(
                            taskToDelete.id
                        )
                    )

                );


                archiveTasks =
                    archiveTasks.filter(
                        item =>
                            item.id !==
                            taskToDelete.id
                    );


                localStorage.setItem(

                    `archive_${user.uid}`,

                    JSON.stringify(
                        archiveTasks
                    )

                );


                deleteOverlay.classList.remove(
                    "active"
                );


                taskToDelete =
                    null;


                displayArchive();


            } catch (error) {

                console.error(
                    "Could not delete task:",
                    error
                );


                alert(
                    "Could not delete the task. Please try again."
                );

            }

        }
    );

}


// =========================
// CANCEL DELETE
// =========================

if (cancelDelete) {

    cancelDelete.addEventListener(
        "click",
        function () {

            taskToDelete =
                null;


            deleteOverlay.classList.remove(
                "active"
            );

        }
    );

}


// =========================
// CLICK OUTSIDE POPUP
// =========================

if (deleteOverlay) {

    deleteOverlay.addEventListener(
        "click",
        function (event) {

            if (
                event.target ===
                deleteOverlay
            ) {

                taskToDelete =
                    null;


                deleteOverlay.classList.remove(
                    "active"
                );

            }

        }
    );

}


// =========================
// ESC KEY
// =========================

document.addEventListener(
    "keydown",
    function (event) {

        if (
            event.key === "Escape"
        ) {

            taskToDelete =
                null;


            if (deleteOverlay) {

                deleteOverlay.classList.remove(
                    "active"
                );

            }

        }

    }
);


// =========================
// FIREBASE AUTH
// =========================

onAuthStateChanged(
    auth,
    async function (user) {

        if (!user) {

            window.location.href =
                "login.html";

            return;

        }


        if (!user.emailVerified) {

            window.location.href =
                "login.html";

            return;

        }


        await loadArchive(user);

    }
);