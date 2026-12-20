let categoryTasksData = [];
let selectedCategory = null;

// Receive the latest active tasks from app.js
window.setCategoryTasks = function(tasks) {
    categoryTasksData = tasks || [];

    if (selectedCategory) {
        displayCategoryTasks(selectedCategory);
    }
};

// Display tasks belonging to the selected category
function displayCategoryTasks(category) {
    const container = document.getElementById("categoryTasks");

    container.innerHTML = "";

    const heading = document.createElement("h3");
    heading.textContent = category + " Tasks";
    container.appendChild(heading);

    const matchingTasks = categoryTasksData.filter(task =>
        (task.category || "School") === category
    );

    if (matchingTasks.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "No tasks in this category yet.";
        container.appendChild(emptyMessage);
        return;
    }

    matchingTasks.forEach(task => {
        const card = document.createElement("div");
        card.className = "calendar-task-card";

        const title = document.createElement("h3");
        title.textContent = task.title || "Untitled Task";

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        const priority = document.createElement("p");
        priority.textContent = "Priority: " + (task.priority || "Not set");

        const dueDate = document.createElement("p");
        dueDate.textContent = "Due date: " + (task.dueDate || "Not set");

        card.appendChild(title);
        card.appendChild(description);
        card.appendChild(priority);
        card.appendChild(dueDate);

        container.appendChild(card);
    });
}

// Handle category button clicks
document.querySelectorAll(".category-option").forEach(button => {
    button.addEventListener("click", function() {
        selectedCategory = this.dataset.category;

        document.querySelectorAll(".category-option").forEach(option => {
            option.classList.remove("active");
        });

        this.classList.add("active");

        displayCategoryTasks(selectedCategory);
    });
});