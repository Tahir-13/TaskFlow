
// =========================
// TASKFLOW STATISTICS
// =========================

let statisticsTasks = [];
let statisticsArchive = [];
let selectedPeriod = "week";

// =========================
// RECEIVE TASK DATA
// =========================

window.setStatisticsTasks = function(tasks, archive) {

    statisticsTasks = Array.isArray(tasks) ? tasks : [];
    statisticsArchive = Array.isArray(archive) ? archive : [];

    renderStatistics();

};

// =========================
// GET TASK STATUS
// =========================

function getStatisticsStatus(task) {

    if (!task.date) {
        return "no-date";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const parts = task.date.split("-");

    const taskDate = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    taskDate.setHours(0, 0, 0, 0);

    if (taskDate < today) return "overdue";
    if (taskDate.getTime() === today.getTime()) return "today";

    return "upcoming";
}

// =========================
// RENDER STATISTICS
// =========================

function renderStatistics() {

    const allTasks = [
        ...statisticsTasks,
        ...statisticsArchive
    ];

    const total = allTasks.length;
    const completed = statisticsArchive.length;
    const pending = statisticsTasks.length;

    const overdue = statisticsTasks.filter(
        task => getStatisticsStatus(task) === "overdue"
    ).length;

    const completionRate = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("statsTotal").textContent = total;
    document.getElementById("statsCompleted").textContent = completed;
    document.getElementById("statsPending").textContent = pending;
    document.getElementById("statsOverdue").textContent = overdue;

    document.getElementById("statsCompletionRate").textContent =
        `${completionRate}%`;

    document.getElementById("statsCompletionText").textContent =
        total === 0
            ? "Create tasks to start tracking your productivity."
            : `${completed} out of ${total} tasks completed.`;

    renderProductivityChart();
    renderCategoryBreakdown(allTasks);

}

// =========================
// PRODUCTIVITY CHART
// =========================

function renderProductivityChart() {

    const chart = document.getElementById("statisticsChart");

    if (!chart) return;

    const now = new Date();
    const completedTasks = statisticsArchive.filter(
        task => task.completedAt
    );

    let labels = [];
    let counts = [];

    if (selectedPeriod === "week") {

        for (let i = 6; i >= 0; i--) {

            const date = new Date(now);
            date.setDate(now.getDate() - i);

            const key = date.toDateString();

            labels.push(
                date.toLocaleDateString("en", { weekday: "short" })
            );

            counts.push(
                completedTasks.filter(task =>
                    new Date(task.completedAt).toDateString() === key
                ).length
            );

        }

    } else if (selectedPeriod === "month") {

        for (let i = 4; i >= 0; i--) {

            const date = new Date(now);
            date.setDate(date.getDate() - i * 7);

            const start = new Date(date);
            start.setDate(date.getDate() - 6);
            start.setHours(0, 0, 0, 0);

            const end = new Date(date);
            end.setHours(23, 59, 59, 999);

            labels.push(`Week ${5 - i}`);

            counts.push(
                completedTasks.filter(task => {
                    const completedDate = new Date(task.completedAt);
                    return completedDate >= start && completedDate <= end;
                }).length
            );

        }

    } else {

        for (let i = 0; i < 12; i++) {

            const date = new Date(now.getFullYear(), i, 1);

            labels.push(
                date.toLocaleDateString("en", { month: "short" })
            );

            counts.push(
                completedTasks.filter(task => {
                    const completedDate = new Date(task.completedAt);

                    return (
                        completedDate.getFullYear() === now.getFullYear() &&
                        completedDate.getMonth() === i
                    );
                }).length
            );

        }

    }

    const maxCount = Math.max(...counts, 1);

    chart.innerHTML = "";

    counts.forEach((count, index) => {

        const column = document.createElement("div");
        column.className = "statistics-chart-column";

        const bar = document.createElement("div");
        bar.className = "statistics-bar";

        bar.style.height = `${(count / maxCount) * 150}px`;

        const number = document.createElement("span");
        number.className = "statistics-chart-count";
        number.textContent = count;

        const label = document.createElement("span");
        label.className = "statistics-chart-label";
        label.textContent = labels[index];

        column.appendChild(number);
        column.appendChild(bar);
        column.appendChild(label);

        chart.appendChild(column);

    });

}

// =========================
// CATEGORY BREAKDOWN
// =========================

function renderCategoryBreakdown(tasks) {

    const container = document.getElementById("statisticsCategories");

    if (!container) return;

    container.innerHTML = "";

    const categories = {};

    tasks.forEach(task => {

        const category = task.category || "General";

        categories[category] = (categories[category] || 0) + 1;

    });

    const total = tasks.length;

    if (total === 0) {
        container.textContent = "No tasks available yet.";
        return;
    }

    Object.entries(categories).forEach(([category, count]) => {

        const percentage = Math.round((count / total) * 100);

        const item = document.createElement("div");
        item.className = "statistics-category";

        const header = document.createElement("div");
        header.className = "statistics-category-header";

        const name = document.createElement("span");
        name.textContent = category;

        const amount = document.createElement("span");
        amount.textContent = `${count} (${percentage}%)`;

        const track = document.createElement("div");
        track.className = "statistics-category-track";

        const fill = document.createElement("div");
        fill.className = "statistics-category-fill";
        fill.style.width = `${percentage}%`;

        header.appendChild(name);
        header.appendChild(amount);

        track.appendChild(fill);

        item.appendChild(header);
        item.appendChild(track);

        container.appendChild(item);

    });

}

// =========================
// PERIOD BUTTONS
// =========================

document.querySelectorAll(".statistics-period").forEach(button => {

    button.addEventListener("click", function() {

        document.querySelectorAll(".statistics-period").forEach(item => {
            item.classList.remove("active");
        });

        this.classList.add("active");

        selectedPeriod = this.dataset.period;

        renderProductivityChart();

    });

});
