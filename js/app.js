import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";

import {
    collection,
    getDocs,
    deleteDoc,
    doc,
    setDoc
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


const todoList = document.getElementById("todo-list");
const searchInput = document.getElementById("search-input");

let currentSearch = "";
let currentTasks = [];
let currentArchive = [];


// =========================
// LOCAL STORAGE
// =========================

function getLocalTasks(user) {

    return JSON.parse(
        localStorage.getItem(`tasks_${user.uid}`)
    ) || [];

}


function getLocalArchive(user) {

    return JSON.parse(
        localStorage.getItem(`archive_${user.uid}`)
    ) || [];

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


        saveLocalTasks(
            user,
            currentTasks
        );


        saveLocalArchive(
            user,
            currentArchive
        );


        displayTasks();


    } catch (error) {

        console.error(
            "Could not load tasks:",
            error
        );


        currentTasks =
            getLocalTasks(user);


        currentArchive =
            getLocalArchive(user);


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


    today.setHours(
        0,
        0,
        0,
        0
    );


    const dateParts =
        task.date.split("-");


    const taskDate = new Date(
        Number(dateParts[0]),
        Number(dateParts[1]) - 1,
        Number(dateParts[2])
    );


    taskDate.setHours(
        0,
        0,
        0,
        0
    );


    if (taskDate < today) {

        return "overdue";

    }


    if (
        taskDate.getTime() ===
        today.getTime()
    ) {

        return "today";

    }


    return "upcoming";

}


// =========================
// DASHBOARD
// =========================

function updateDashboard() {

    const total =
        currentTasks.length +
        currentArchive.length;


    const pending =
        currentTasks.length;


    const completed =
        currentArchive.length;


    let overdue = 0;
    let today = 0;
    let upcoming = 0;


    currentTasks.forEach(task => {

        const status =
            getTaskStatus(task);


        if (status === "overdue") {
            overdue++;
        }


        if (status === "today") {
            today++;
        }


        if (status === "upcoming") {
            upcoming++;
        }

    });


    const totalCount =
        document.getElementById(
            "total-count"
        );


    const pendingCount =
        document.getElementById(
            "pending-count"
        );


    const completedCount =
        document.getElementById(
            "completed-count"
        );


    const overdueCount =
        document.getElementById(
            "overdue-count"
        );


    const todayCount =
        document.getElementById(
            "today-count"
        );


    const upcomingCount =
        document.getElementById(
            "upcoming-count"
        );


    if (totalCount) {

        totalCount.textContent =
            total;

    }


    if (pendingCount) {

        pendingCount.textContent =
            pending;

    }


    if (completedCount) {

        completedCount.textContent =
            completed;

    }


    if (overdueCount) {

        overdueCount.textContent =
            overdue;

    }


    if (todayCount) {

        todayCount.textContent =
            today;

    }


    if (upcomingCount) {

        upcomingCount.textContent =
            upcoming;

    }

}


// =========================
// DISPLAY TASKS
// =========================

function displayTasks() {

    if (!todoList) {
        return;
    }


    let tasks =
        [...currentTasks];


    if (currentSearch !== "") {

        tasks = tasks.filter(task => {

            return (

                (task.title || "")
                    .toLowerCase()
                    .includes(currentSearch)

                ||

                (task.description || "")
                    .toLowerCase()
                    .includes(currentSearch)

                ||

                (task.goal || "")
                    .toLowerCase()
                    .includes(currentSearch)

                ||

                (task.priority || "")
                    .toLowerCase()
                    .includes(currentSearch)

            );

        });

    }


    todoList.innerHTML = "";


    if (tasks.length === 0) {

        todoList.innerHTML = `
            <div class="empty">
                <h3>No tasks found</h3>

                <p>
                    Create a new task or try another search.
                </p>
            </div>
        `;


        updateDashboard();

        return;

    }


    tasks.forEach(task => {

        const taskCard =
            document.createElement("div");


        const status =
            getTaskStatus(task);


        taskCard.className =
            `task-card task-${status}`;


        taskCard.innerHTML = `

            <h2>
                📌 ${task.title || "Untitled Task"}
            </h2>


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
                ${task.priority || "Normal"}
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
            .addEventListener(
                "click",
                async function() {

                    const user =
                        auth.currentUser;


                    if (!user) {
                        return;
                    }


                    try {

                        await setDoc(
                            doc(
                                db,
                                "users",
                                user.uid,
                                "archive",
                                String(task.id)
                            ),
                            task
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


                        currentTasks =
                            currentTasks.filter(
                                item =>
                                    item.id !== task.id
                            );


                        currentArchive.push(
                            task
                        );


                        saveLocalTasks(
                            user,
                            currentTasks
                        );


                        saveLocalArchive(
                            user,
                            currentArchive
                        );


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

                }
            );


        // =========================
        // EDIT TASK
        // =========================

        taskCard
            .querySelector(".edit-btn")
            .addEventListener(
                "click",
                function() {

                    localStorage.setItem(
                        "editTask",
                        JSON.stringify(task)
                    );


                    window.location.href =
                        "create.html";

                }
            );


        // =========================
        // DELETE TASK
        // =========================

        taskCard
            .querySelector(".delete-btn")
            .addEventListener(
                "click",
                async function() {

                    const user =
                        auth.currentUser;


                    if (!user) {
                        return;
                    }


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


                        currentTasks =
                            currentTasks.filter(
                                item =>
                                    item.id !== task.id
                            );


                        saveLocalTasks(
                            user,
                            currentTasks
                        );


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

                }
            );


        todoList.appendChild(
            taskCard
        );

    });


    updateDashboard();

}


// =========================
// SEARCH
// =========================

if (searchInput) {

    searchInput.addEventListener(
        "input",
        function() {

            currentSearch =
                this.value
                    .toLowerCase()
                    .trim();


            displayTasks();

        }
    );

}


// =========================
// FIREBASE AUTH
// =========================

onAuthStateChanged(
    auth,
    async function(user) {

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


        await loadTasks(user);

    }
);