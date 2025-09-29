// DOMManager Module - Handles all DOM manipulation
import { format, isToday, isTomorrow, isThisWeek } from 'date-fns';

export class DOMManager {
    constructor(todoApp) {
        this.todoApp = todoApp;
        this.setupEventListeners();
    }

    // Date formatting using date-fns
    formatDate(dateString) {
        if (!dateString) return '';
        
        const date = new Date(dateString);
        
        if (isToday(date)) {
            return 'Today';
        } else if (isTomorrow(date)) {
            return 'Tomorrow';
        } else if (isThisWeek(date)) {
            return format(date, 'EEEE'); // Day name
        } else {
            return format(date, 'MMM d, yyyy');
        }
    }

    // Rendering Methods
    renderProjects() {
        const container = document.getElementById('projects-list');
        if (!container) return;

        const projects = this.todoApp.getProjects();
        const currentProjectId = this.todoApp.currentProjectId;

        container.innerHTML = projects.map(project => `
            <div class="project-item ${project.id === currentProjectId ? 'active' : ''}" data-project-id="${project.id}">
                <span>${project.name}</span>
                ${!project.isDefault ? `<button class="delete-project" data-project-id="${project.id}">&times;</button>` : ''}
            </div>
        `).join('');
    }

    renderTodos() {
        const container = document.getElementById('todos-list');
        const titleElement = document.getElementById('current-project-title');
        
        if (!container || !titleElement) return;

        const project = this.todoApp.getCurrentProject();
        if (!project) {
            container.innerHTML = '<p>No project selected</p>';
            titleElement.textContent = 'No Project';
            return;
        }

        titleElement.textContent = project.name;

        const sortedTodos = this.todoApp.getSortedTodos();
        
        if (sortedTodos.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; color: #ffffffff;">
                    <h3>No To-Dos yet</h3>
                    <p>Click "+ Add To-Do" to create your first task!</p>
                </div>
            `;
            return;
        }

        container.innerHTML = sortedTodos.map(todo => {
            const dueDateText = this.formatDate(todo.dueDate);
            const overdue = this.todoApp.isOverdue(todo.dueDate);
            const completedChecklist = todo.checklist.filter(item => item.completed).length;
            const totalChecklist = todo.checklist.length;
            
            return `
                <div class="todo-item priority-${todo.priority} ${todo.completed ? 'completed' : ''}" data-todo-id="${todo.id}">
                    <div class="todo-header">
                        <div class="todo-title">${todo.title}</div>
                        <div class="todo-actions">
                            <button class="complete-btn" data-todo-id="${todo.id}" title="${todo.completed ? 'Mark incomplete' : 'Mark complete'}">
                                ${todo.completed ? '↺' : '✓'}
                            </button>
                            <button class="edit-btn" data-todo-id="${todo.id}" title="Edit">✎</button>
                            <button class="delete-btn" data-todo-id="${todo.id}" title="Delete">✕</button>
                        </div>
                    </div>
                    <div class="todo-meta">
                        <span class="priority-badge priority-${todo.priority}">${todo.priority}</span>
                        ${todo.dueDate ? `<span style="color: ${overdue && !todo.completed ? '#dc3545' : '#6c757d'}">Due: ${dueDateText}</span>` : ''}
                        ${totalChecklist > 0 ? `<span>✓ ${completedChecklist}/${totalChecklist}</span>` : ''}
                    </div>
                    ${todo.description ? `<div class="todo-description">${todo.description}</div>` : ''}
                </div>
            `;
        }).join('');
    }

    renderAll() {
        this.renderProjects();
        this.renderTodos();
    }

    // Modal Management
    showModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
        }
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
        }
        if (modalId === 'todo-modal') {
            this.todoApp.clearEditingTodo();
        }
    }

    populateProjectDropdown(selectedProjectId = null) {
        const projectSelect = document.getElementById('todo-project');
        if (!projectSelect) return;

        const projects = this.todoApp.getProjects();
        const currentProjectId = selectedProjectId || this.todoApp.currentProjectId;

        projectSelect.innerHTML = projects.map(project => 
            `<option value="${project.id}" ${project.id === currentProjectId ? 'selected' : ''}>
                ${project.name}
            </option>`
        ).join('');
    }

    // Todo Modal Management
    showAddTodo() {
        this.todoApp.clearEditingTodo();
        document.getElementById('todo-modal-title').textContent = 'Add New Todo';
        this.clearTodoForm();
        this.populateProjectDropdown();
        this.showModal('todo-modal');
        document.getElementById('todo-title').focus();
    }

    showEditTodo(todoId) {
        const todo = this.todoApp.getTodo(todoId);
        if (!todo) return;

        this.todoApp.setEditingTodo(todoId);
        document.getElementById('todo-modal-title').textContent = 'Edit Todo';
        this.populateTodoForm(todo);
        
        const projectId = this.findTodoProject(todoId);
        this.populateProjectDropdown(projectId);
        
        this.showModal('todo-modal');
        document.getElementById('todo-title').focus();
    }

    showTodoDetails(todoId) {
        const todo = this.todoApp.getTodo(todoId);
        if (!todo) return;

        let details = `Title: ${todo.title}\n`;
        if (todo.description) details += `Description: ${todo.description}\n`;
        if (todo.dueDate) details += `Due Date: ${format(new Date(todo.dueDate), 'PPP')}\n`;
        details += `Priority: ${todo.priority.toUpperCase()}\n`;
        if (todo.notes) details += `Notes: ${todo.notes}\n`;
        if (todo.checklist.length > 0) {
            details += `\nChecklist:\n${todo.checklist.map(item => `${item.completed ? '✓' : '○'} ${item.text}`).join('\n')}`;
        }
        
        alert(details);
    }

    // Project Modal Management
    showAddProject() {
        document.getElementById('project-name').value = '';
        this.showModal('project-modal');
        document.getElementById('project-name').focus();
    }

    // Find which project contains a specific todo
    findTodoProject(todoId) {
        const projects = this.todoApp.getProjects();
        for (const project of projects) {
            if (project.todos.find(todo => todo.id === todoId)) {
                return project.id;
            }
        }
        return this.todoApp.currentProjectId;
    }

    // Form Management
    clearTodoForm() {
        document.getElementById('todo-title').value = '';
        document.getElementById('todo-description').value = '';
        document.getElementById('todo-due-date').value = '';
        document.getElementById('todo-priority').value = 'medium';
        document.getElementById('todo-notes').value = '';
        
        const container = document.getElementById('checklist-container');
        if (container) container.innerHTML = '';
        
        this.populateProjectDropdown();
    }

    populateTodoForm(todo) {
        document.getElementById('todo-title').value = todo.title || '';
        document.getElementById('todo-description').value = todo.description || '';
        document.getElementById('todo-due-date').value = todo.dueDate || '';
        document.getElementById('todo-priority').value = todo.priority || 'medium';
        document.getElementById('todo-notes').value = todo.notes || '';
        
        const container = document.getElementById('checklist-container');
        container.innerHTML = '';
        
        if (todo.checklist && todo.checklist.length > 0) {
            todo.checklist.forEach(item => {
                this.addChecklistItem(item.text, item.completed);
            });
        }
    }

    addChecklistItem(text = '', completed = false) {
        const container = document.getElementById('checklist-container');
        const div = document.createElement('div');
        div.className = 'checklist-item';
        div.innerHTML = `
            <input type="checkbox" ${completed ? 'checked' : ''}>
            <input type="text" placeholder="Checklist item..." value="${text}" style="flex: 1;">
            <button type="button" style="background: none; border: none; color: #000000ff; cursor: pointer; font-size: 1.5rem;">&times;</button>
        `;
        
        div.querySelector('button').onclick = function() {
            div.remove();
        };
        
        container.appendChild(div);
    }

    getFormData() {
        const checklist = Array.from(document.querySelectorAll('.checklist-item')).map(item => ({
            text: item.querySelector('input[type="text"]').value,
            completed: item.querySelector('input[type="checkbox"]').checked
        })).filter(item => item.text.trim() !== '');

        return {
            title: document.getElementById('todo-title').value,
            projectId: document.getElementById('todo-project').value,
            description: document.getElementById('todo-description').value,
            dueDate: document.getElementById('todo-due-date').value,
            priority: document.getElementById('todo-priority').value,
            notes: document.getElementById('todo-notes').value,
            checklist: checklist
        };
    }

    // Event Handlers
    handleTodoSave() {
        const formData = this.getFormData();
        if (!formData.title.trim()) {
            alert('Please enter a title');
            return;
        }

        
        const selectedProjectId = formData.projectId;
        if (selectedProjectId !== this.todoApp.currentProjectId) {
            this.todoApp.setCurrentProject(selectedProjectId);
        }

        if (this.todoApp.getEditingTodo()) {
            this.todoApp.updateTodo(this.todoApp.getEditingTodo(), formData);
        } else {
            this.todoApp.addTodo(
                formData.title,
                formData.description,
                formData.dueDate,
                formData.priority,
                formData.notes,
                formData.checklist
            );
        }
        
        this.hideModal('todo-modal');
        this.renderAll();
    }

    handleProjectClick(e) {
        const projectItem = e.target.closest('.project-item');
        if (!projectItem) return;

        if (e.target.classList.contains('delete-project')) {
            if (confirm('Are you sure you want to delete this project? All To-Dos will be lost.')) {
                const projectId = e.target.dataset.projectId;
                if (this.todoApp.deleteProject(projectId)) {
                    this.renderAll();
                } else {
                    alert('Cannot delete the default project!');
                }
            }
        } else {
            this.todoApp.setCurrentProject(projectItem.dataset.projectId);
            this.renderAll();
        }
    }

    handleTodoClick(e) {
        const todoItem = e.target.closest('.todo-item');
        if (!todoItem) return;

        const todoId = todoItem.dataset.todoId;

        if (e.target.classList.contains('complete-btn')) {
            this.todoApp.toggleTodoComplete(todoId);
            this.renderTodos();
        } else if (e.target.classList.contains('edit-btn')) {
            this.showEditTodo(todoId);
        } else if (e.target.classList.contains('delete-btn')) {
            if (confirm('Are you sure you want to delete this To-Do?')) {
                this.todoApp.deleteTodo(todoId);
                this.renderTodos();
            }
        } else if (!e.target.closest('.todo-actions')) {
            this.showTodoDetails(todoId);
        }
    }

    handleTodoSave() {
        const formData = this.getFormData();
        if (!formData.title.trim()) {
            alert('Please enter a title');
            return;
        }

        if (this.todoApp.getEditingTodo()) {
            this.todoApp.updateTodo(this.todoApp.getEditingTodo(), formData);
        } else {
            this.todoApp.addTodo(
                formData.title,
                formData.description,
                formData.dueDate,
                formData.priority,
                formData.notes,
                formData.checklist
            );
        }
        
        this.hideModal('todo-modal');
        this.renderTodos();
    }

    handleProjectSave() {
        const name = document.getElementById('project-name').value.trim();
        if (!name) {
            alert('Please enter a project name');
            return;
        }

        const existingProject = this.todoApp.getProjects().find(p => p.name.toLowerCase() === name.toLowerCase());
        if (existingProject) {
            alert('A project with this name already exists');
            return;
        }

        const newProject = this.todoApp.addProject(name);
        this.todoApp.setCurrentProject(newProject.id);
        this.hideModal('project-modal');
        this.renderAll();
        
        this.populateProjectDropdown(newProject.id);
    }

    // Event Listeners Setup
    setupEventListeners() {
        // Wait for DOM to be ready
        document.addEventListener('DOMContentLoaded', () => {
            this.setupButtonListeners();
            this.setupDelegatedListeners();
            this.setupModalListeners();
        });
    }

    setupButtonListeners() {
        // Main action buttons
        const addProjectBtn = document.getElementById('add-project-btn');
        const addTodoBtn = document.getElementById('add-todo-btn');
        const addChecklistBtn = document.getElementById('add-checklist-btn');
        const saveTodoBtn = document.getElementById('save-todo-btn');
        const saveProjectBtn = document.getElementById('save-project-btn');
        const cancelTodoBtn = document.getElementById('cancel-todo-btn');
        const cancelProjectBtn = document.getElementById('cancel-project-btn');

        if (addProjectBtn) {
            addProjectBtn.addEventListener('click', () => this.showAddProject());
        }

        if (addTodoBtn) {
            addTodoBtn.addEventListener('click', () => this.showAddTodo());
        }

        if (addChecklistBtn) {
            addChecklistBtn.addEventListener('click', () => this.addChecklistItem());
        }

        if (saveTodoBtn) {
            saveTodoBtn.addEventListener('click', () => this.handleTodoSave());
        }

        if (saveProjectBtn) {
            saveProjectBtn.addEventListener('click', () => this.handleProjectSave());
        }

        if (cancelTodoBtn) {
            cancelTodoBtn.addEventListener('click', () => this.hideModal('todo-modal'));
        }

        if (cancelProjectBtn) {
            cancelProjectBtn.addEventListener('click', () => this.hideModal('project-modal'));
        }
    }

    setupDelegatedListeners() {
    // Projects list
    const projectsList = document.getElementById('projects-list');
    if (projectsList) {
        projectsList.addEventListener('click', (e) => this.handleProjectClick(e));
    }

    // Todos list
    const todosList = document.getElementById('todos-list');
    if (todosList) {
        todosList.addEventListener('click', (e) => this.handleTodoClick(e));
    }
}

    setupModalListeners() {
        // Click outside modal to close
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.hideModal(e.target.id);
            }
        });
    }

    // Initialization
    init() {
        // Set minimum date for date inputs
        const today = new Date().toISOString().split('T')[0];
        const dueDateInput = document.getElementById('todo-due-date');
        if (dueDateInput) {
            dueDateInput.setAttribute('min', today);
        }

        // Initial render
        this.renderAll();
    }
}