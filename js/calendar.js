
// =========================
// TASKFLOW CALENDAR
// =========================

const calendarMonth = document.getElementById("calendarMonth");
const calendarDays = document.getElementById("calendarDays");
const prevMonth = document.getElementById("prevMonth");
const nextMonth = document.getElementById("nextMonth");

let displayedDate = new Date();

let calendarTasks = [];

let calendarWeekStart =
    window.taskflowWeekStart || "Monday";

const selectedDateTasks = document.getElementById("selectedDateTasks");
const closeSelectedTasks = document.getElementById("closeSelectedTasks");

closeSelectedTasks.addEventListener("click", function() {
    selectedDateTasks.style.display = "none";
});


// =========================
// WEEK START PREFERENCE
// =========================

window.setCalendarWeekStart = function(value) {

    calendarWeekStart =
        value === "Sunday" ? "Sunday" : "Monday";

    renderCalendar();

};


// =========================
// UPDATE WEEKDAY HEADINGS
// =========================

function updateWeekdayHeadings() {

    const weekdayContainer =
        document.querySelector(".calendar-weekdays");

    if (!weekdayContainer) return;

    const weekdays = calendarWeekStart === "Monday"
        ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    weekdayContainer.innerHTML = "";

    weekdays.forEach(day => {

        const heading = document.createElement("span");
        heading.textContent = day;

        weekdayContainer.appendChild(heading);

    });

}


// =========================
// RECEIVE TASKS
// =========================

window.setCalendarTasks = function(tasks) {

    calendarTasks = Array.isArray(tasks) ? tasks : [];

    renderCalendar();

};


// =========================
// RENDER CALENDAR
// =========================

function renderCalendar() {

    const year = displayedDate.getFullYear();
    const month = displayedDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();

    // Adjust the first date position
    const startingPosition = calendarWeekStart === "Monday"
        ? (firstDay + 6) % 7
        : firstDay;

    const monthName = displayedDate.toLocaleString("default", {
        month: "long"
    });

    calendarMonth.textContent = `${monthName} ${year}`;

    calendarDays.innerHTML = "";

    updateWeekdayHeadings();

    // Empty spaces before the first day
    for (let i = 0; i < startingPosition; i++) {

        const emptyCell = document.createElement("div");

        calendarDays.appendChild(emptyCell);

    }

    const today = new Date();

    // Generate calendar dates
    for (let day = 1; day <= lastDate; day++) {

        const dateCell = document.createElement("div");

        dateCell.classList.add("calendar-day");

        dateCell.style.cursor = "pointer";

        dateCell.addEventListener("click", function() {

            document.querySelectorAll(".calendar-day.selected")
                .forEach(cell => cell.classList.remove("selected"));

            dateCell.classList.add("selected");

            showTasksForDate(year, month, day);

        });

        const dateNumber = document.createElement("span");

        dateNumber.textContent = day;

        dateCell.appendChild(dateNumber);

        // Find tasks due on this date
        const dateKey =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const tasksForDay = calendarTasks.filter(task => {
            return task.date === dateKey;
        });

        // Display task titles
        tasksForDay.forEach(task => {

            const taskLabel = document.createElement("div");

            taskLabel.classList.add("calendar-task");

            taskLabel.textContent =
                task.title || "Untitled Task";

            dateCell.appendChild(taskLabel);

        });

        // Highlight today's date
        if (
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear()
        ) {

            dateCell.classList.add("today");

        }

        calendarDays.appendChild(dateCell);

    }

}


// =========================
// SHOW TASKS FOR SELECTED DATE
// =========================

function showTasksForDate(year, month, day) {

    const dateKey =
        `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

    const selectedDateHeading =
        document.getElementById("selectedDateHeading");

    const selectedDateTaskCards =
        document.getElementById("selectedDateTaskCards");

    const tasksForDay = calendarTasks.filter(task => {
        return task.date === dateKey;
    });

    selectedDateTasks.style.display = "block";

    selectedDateHeading.textContent =
        `Tasks for ${dateKey}`;

    selectedDateTaskCards.innerHTML = "";

    if (tasksForDay.length === 0) {

        selectedDateTaskCards.innerHTML = `
            <p>No tasks scheduled for this date.</p>
        `;

        return;

    }

    tasksForDay.forEach(task => {

        const card = document.createElement("div");

        card.classList.add("calendar-task-card");

        card.innerHTML = `
            <h3>${task.title || "Untitled Task"}</h3>
            <p><strong>Description:</strong> ${task.description || "No description"}</p>
            <p><strong>Goal:</strong> ${task.goal || "No goal"}</p>
            <p><strong>Priority:</strong> ${task.priority || "Medium"}</p>
            <p><strong>Due:</strong> ${task.time || "No time set"}</p>
        `;

        selectedDateTaskCards.appendChild(card);

    });

}


// =========================
// MONTH NAVIGATION
// =========================

prevMonth.addEventListener("click", function() {

    displayedDate.setMonth(displayedDate.getMonth() - 1);

    renderCalendar();

});

nextMonth.addEventListener("click", function() {

    displayedDate.setMonth(displayedDate.getMonth() + 1);

    renderCalendar();

});


// =========================
// INITIAL DISPLAY
// =========================

renderCalendar();
