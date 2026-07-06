/**
 * TaskFlow - Modern To-Do List Application
 * Core Script Logic
 */

// --- 1. DOM Elements & State Setup ---
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const inputWrapper = document.querySelector('.input-wrapper');
const todoList = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const filterTabs = document.querySelectorAll('.filter-tab');

// Stat Elements
const countTotal = document.getElementById('count-total');
const countCompleted = document.getElementById('count-completed');
const countPending = document.getElementById('count-pending');
const progressPercent = document.getElementById('progress-percent');
const progressFill = document.getElementById('progress-fill');

// Theme Elements
const themeToggleBtn = document.getElementById('theme-toggle');

// Modal Elements
const clearAllBtn = document.getElementById('clear-all-btn');
const confirmModal = document.getElementById('confirm-modal');
const cancelClearBtn = document.getElementById('cancel-clear-btn');
const confirmClearBtn = document.getElementById('confirm-clear-btn');

// State Variables
let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [];
let currentFilter = 'all';
let currentSearch = '';

// --- 2. Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
    initClock();
    initTheme();
    renderTasks();
    setupEventListeners();
});

// --- 3. Live Date & Time Clock ---
function initClock() {
    updateClock();
    // Update clock every second
    setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date();
    
    // Localized formatting for time (HH:MM:SS)
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const timeString = `${hours}:${minutes}:${seconds}`;
    
    // Localized formatting for date (e.g., Sunday, July 5, 2026)
    const dateOptions = { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' };
    const dateString = now.toLocaleDateString('en-US', dateOptions);
    
    document.getElementById('live-time').textContent = timeString;
    document.getElementById('live-date').textContent = dateString;
}

// --- 4. Light / Dark Theme Management ---
function initTheme() {
    // Check saved theme, fallback to system preferences, fallback to 'dark'
    const savedTheme = localStorage.getItem('taskflow_theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const defaultTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    
    document.documentElement.setAttribute('data-theme', defaultTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('taskflow_theme', newTheme);
}

// --- 5. Event Listeners ---
function setupEventListeners() {
    // Theme switch click
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Form submit to add task
    todoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        addTask();
    });

    // Remove input error outline when user begins typing
    todoInput.addEventListener('input', () => {
        if (todoInput.value.trim() !== '') {
            inputWrapper.classList.remove('error');
        }
    });

    // Search query keyup
    searchInput.addEventListener('input', (e) => {
        currentSearch = e.target.value.toLowerCase();
        renderTasks();
    });

    // Filter pills navigation
    filterTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            renderTasks();
        });
    });

    // Clear All Confirmation Trigger
    clearAllBtn.addEventListener('click', () => {
        confirmModal.classList.add('active');
    });

    cancelClearBtn.addEventListener('click', () => {
        confirmModal.classList.remove('active');
    });

    confirmClearBtn.addEventListener('click', () => {
        clearAllTasks();
        confirmModal.classList.remove('active');
    });

    // Close Modal on Clicking Overlay Background
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) {
            confirmModal.classList.remove('active');
        }
    });
}

// --- 6. Task Management Logic (CRUD) ---

// Create Task
function addTask() {
    const text = todoInput.value.trim();
    
    // Check validation: input should not be empty
    if (text === '') {
        inputWrapper.classList.add('error');
        todoInput.focus();
        return;
    }
    
    // Create new task object
    const newTask = {
        id: Date.now(),
        text: text,
        completed: false,
        createdAt: formatTaskTime()
    };
    
    tasks.unshift(newTask); // Add to the top of the array
    saveTasks();
    
    todoInput.value = '';
    inputWrapper.classList.remove('error');
    
    renderTasks();
}

// Format short current time stamp for task list card (e.g. "Today, 8:30 AM")
function formatTaskTime() {
    const date = new Date();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // conversion of 0 to 12
    return `Today, ${hours}:${minutes} ${ampm}`;
}

// Toggle Task Completion State
function toggleTask(id) {
    tasks = tasks.map(task => {
        if (task.id === id) {
            return { ...task, completed: !task.completed };
        }
        return task;
    });
    saveTasks();
    renderTasks();
}

// Edit Task
function editTask(id, labelSpan, editButton, detailsContainer) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) return;
    
    const task = tasks[taskIndex];
    
    // If the card is already in edit mode, don't execute duplicate setup
    if (detailsContainer.querySelector('.todo-edit-input')) return;

    // Create inline input element matching text style
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'todo-edit-input';
    input.value = task.text;
    
    // Swap span with input
    detailsContainer.replaceChild(input, labelSpan);
    input.focus();
    input.select();
    
    // Change edit button to save button icon (check symbol)
    const originalBtnHTML = editButton.innerHTML;
    editButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>`;
    editButton.classList.add('save-active');
    
    // Function to commit edits
    const saveChanges = () => {
        const newText = input.value.trim();
        if (newText !== '') {
            tasks[taskIndex].text = newText;
            saveTasks();
        }
        renderTasks(); // Updates whole UI to ensure order and render consistency
    };

    // Event listener triggers for saving
    input.addEventListener('blur', saveChanges);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') saveChanges();
        if (e.key === 'Escape') renderTasks(); // cancel and restore original
    });
}

// Delete Task (with animation)
function deleteTask(id, itemElement) {
    // Add slide-out deleting class
    itemElement.classList.add('deleting');
    
    // Wait for the slideOut scale CSS animation to finish (250ms)
    itemElement.addEventListener('animationend', () => {
        tasks = tasks.filter(task => task.id !== id);
        saveTasks();
        renderTasks();
    });
}

// Clear All Tasks
function clearAllTasks() {
    tasks = [];
    saveTasks();
    renderTasks();
}

// Save to localStorage
function saveTasks() {
    localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
}

// --- 7. UI Rendering ---
function renderTasks() {
    // Clear list container
    todoList.innerHTML = '';
    
    // Filter & Search tasks
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.text.toLowerCase().includes(currentSearch);
        
        if (currentFilter === 'pending') {
            return !task.completed && matchesSearch;
        } else if (currentFilter === 'completed') {
            return task.completed && matchesSearch;
        }
        return matchesSearch;
    });

    // Check empty state
    if (filteredTasks.length === 0) {
        emptyState.style.display = 'flex';
    } else {
        emptyState.style.display = 'none';
    }

    // Build task item nodes
    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `todo-item ${task.completed ? 'completed' : ''}`;
        li.dataset.id = task.id;
        
        // Checklist Container
        const checkboxLabel = document.createElement('label');
        checkboxLabel.className = 'checkbox-container';
        
        const checkboxInput = document.createElement('input');
        checkboxInput.type = 'checkbox';
        checkboxInput.checked = task.completed;
        checkboxInput.addEventListener('change', () => toggleTask(task.id));
        
        const checkmarkSpan = document.createElement('span');
        checkmarkSpan.className = 'checkmark';
        // Inner checkmark svg icon
        checkmarkSpan.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4.1 12.6l4.6 4.6 11.2-11.2"/></svg>`;
        
        checkboxLabel.appendChild(checkboxInput);
        checkboxLabel.appendChild(checkmarkSpan);
        
        // Task Details Container (Text & Timestamp)
        const detailsContainer = document.createElement('div');
        detailsContainer.className = 'todo-details';
        
        const textSpan = document.createElement('span');
        textSpan.className = 'todo-text';
        textSpan.textContent = task.text;
        
        const timeTag = document.createElement('span');
        timeTag.className = 'todo-time-tag';
        timeTag.textContent = task.createdAt;
        
        detailsContainer.appendChild(textSpan);
        detailsContainer.appendChild(timeTag);
        
        // Action Buttons Container
        const actionsContainer = document.createElement('div');
        actionsContainer.className = 'todo-actions';
        
        // Edit Button
        const editBtn = document.createElement('button');
        editBtn.className = 'btn-item-action edit-btn';
        editBtn.setAttribute('aria-label', 'Edit task');
        editBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`;
        
        // Disable edit if task is completed
        if (task.completed) {
            editBtn.disabled = true;
            editBtn.style.opacity = '0.3';
            editBtn.style.cursor = 'not-allowed';
        } else {
            editBtn.addEventListener('click', () => editTask(task.id, textSpan, editBtn, detailsContainer));
        }
        
        // Delete Button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-item-action delete-btn';
        deleteBtn.setAttribute('aria-label', 'Delete task');
        deleteBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/></svg>`;
        deleteBtn.addEventListener('click', () => deleteTask(task.id, li));
        
        actionsContainer.appendChild(editBtn);
        actionsContainer.appendChild(deleteBtn);
        
        // Assemble Card
        li.appendChild(checkboxLabel);
        li.appendChild(detailsContainer);
        li.appendChild(actionsContainer);
        
        todoList.appendChild(li);
    });

    // Refresh Dashboard Statistics
    updateStats();
}

// --- 8. Statistics Updates ---
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    
    // Update textual values
    countTotal.textContent = total;
    countCompleted.textContent = completed;
    countPending.textContent = pending;
    
    // Update completion rate progress bar
    const rate = total === 0 ? 0 : Math.round((completed / total) * 100);
    progressPercent.textContent = `${rate}%`;
    progressFill.style.width = `${rate}%`;
    
    // Show/Hide Clear All action based on total tasks list length
    if (total === 0) {
        clearAllBtn.style.display = 'none';
    } else {
        clearAllBtn.style.display = 'flex';
    }
}
