let importantTasksData = [];

// Receive the latest tasks from app.js
window.setImportantTasks = function(tasks) {
    importantTasksData = tasks || [];
    displayImportantTasks();
};

// Display important tasks
function displayImportantTasks() {

    const container = document.getElementById("importantTasksList");

    container.innerHTML = "";

    const importantTasks = importantTasksData.filter(task =>
        task.important === true
    );

    if (importantTasks.length === 0) {
        const emptyMessage = document.createElement("h3");
        emptyMessage.textContent = "No important tasks yet.";
        container.appendChild(emptyMessage);
        return;
    }

    importantTasks.forEach(task => {

        const card = document.createElement("div");
        card.className = "calendar-task-card";

        const title = document.createElement("h3");
        title.textContent = "⭐ " + (task.title || "Untitled Task");

        const description = document.createElement("p");
        description.textContent = task.description || "No description";

        const category = document.createElement("p");
        category.textContent = "Category: " + (task.category || "School");

        const priority = document.createElement("p");
        priority.textContent = "Priority: " + (task.priority || "Not set");

        const dueDate = document.createElement("p");
        dueDate.textContent = "Due date: " + (task.date || "Not set");

        card.appendChild(title);
        card.appendChild(description);
        card.appendChild(category);
        card.appendChild(priority);
        card.appendChild(dueDate);

        container.appendChild(card);
    });
}