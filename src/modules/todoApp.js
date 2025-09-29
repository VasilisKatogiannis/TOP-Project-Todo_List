// TodoApp Module - Application Logic (separate from DOM)
import { Storage } from './storage.js';

export class TodoApp {
    constructor() {
        this.projects = [];
        this.currentProjectId = null;
        this.editingTodoId = null;
        this.storageKey = 'todoAppData';
    }

    // Factory Functions
    createTodo(title, description, dueDate, priority, notes = '', checklist = []) {
        return {
            id: 'todo_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            title,
            description: description || '',
            dueDate: dueDate || '',
            priority: priority || 'medium',
            notes: notes || '',
            checklist: (checklist || []).map(item => ({
                id: 'check_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                text: item.text || item,
                completed: item.completed || false
            })),
            completed: false,
            createdAt: new Date().toISOString()
        };
    }

    createProject(name, isDefault = false) {
        return {
            id: 'proj_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            name,
            isDefault,
            todos: [],
            createdAt: new Date().toISOString()
        };
    }

    // Data Persistence
    saveData() {
        const data = {
            projects: this.projects,
            currentProjectId: this.currentProjectId
        };
        return Storage.save(this.storageKey, data);
    }

    loadData() {
        const data = Storage.load(this.storageKey);
        if (data) {
            this.projects = data.projects || [];
            this.currentProjectId = data.currentProjectId;
            return true;
        }
        return false;
    }

    // Initialization
    init() {
        if (!this.loadData() || this.projects.length === 0) {
            this.initializeDefaultProject();
        }

        if (!this.currentProjectId && this.projects.length > 0) {
            this.currentProjectId = this.projects[0].id;
            this.saveData();
        }
    }

    initializeDefaultProject() {
        const defaultProject = this.createProject('My Tasks', true);
        this.projects = [defaultProject];
        this.currentProjectId = defaultProject.id;
        this.saveData();
    }

    // Project Management
    addProject(name) {
        const project = this.createProject(name);
        this.projects.push(project);
        this.saveData();
        return project;
    }

    deleteProject(projectId) {
        const project = this.projects.find(p => p.id === projectId);
        if (project && project.isDefault) {
            return false; // Cannot delete default project
        }

        this.projects = this.projects.filter(p => p.id !== projectId);
        
        if (this.currentProjectId === projectId) {
            this.currentProjectId = this.projects[0]?.id || null;
        }
        
        this.saveData();
        return true;
    }

    setCurrentProject(projectId) {
        this.currentProjectId = projectId;
        this.saveData();
    }

    getCurrentProject() {
        return this.projects.find(p => p.id === this.currentProjectId);
    }

    getProjects() {
        return this.projects;
    }

    // Add Todo with optional projectId parameter
    addTodo(title, description, dueDate, priority, notes, checklist) {
    const project = this.getCurrentProject();
    
    if (!project) return null;

    const todo = this.createTodo(title, description, dueDate, priority, notes, checklist);
    project.todos.push(todo);
    this.saveData();
    return todo;
}

    // Update Todo to handle project switching
    updateTodo(todoId, updates) {
        // Find which project currently contains the todo
        const currentProject = this.projects.find(p => 
            p.todos.find(t => t.id === todoId)
        );
        
        if (!currentProject) return null;

        const todoIndex = currentProject.todos.findIndex(t => t.id === todoId);
        if (todoIndex === -1) return null;

        // If project is being changed, move the todo
        if (updates.projectId && updates.projectId !== currentProject.id) {
            const newProject = this.projects.find(p => p.id === updates.projectId);
            if (!newProject) return null;

            // Remove from current project
            const [todo] = currentProject.todos.splice(todoIndex, 1);
            
            // Update todo properties
            const updatedTodo = { ...todo, ...updates };
            delete updatedTodo.projectId; // Remove projectId from todo object
            
            // Add to new project
            newProject.todos.push(updatedTodo);
            this.saveData();
            return updatedTodo;
        } else {
            // Update within same project
            const updatedTodo = { ...currentProject.todos[todoIndex], ...updates };
            delete updatedTodo.projectId; // Remove projectId from todo object
            currentProject.todos[todoIndex] = updatedTodo;
            this.saveData();
            return updatedTodo;
        }
    }

    deleteTodo(todoId) {
        const project = this.getCurrentProject();
        if (!project) return false;

        project.todos = project.todos.filter(t => t.id !== todoId);
        this.saveData();
        return true;
    }

    toggleTodoComplete(todoId) {
        const project = this.getCurrentProject();
        if (!project) return null;

        const todo = project.todos.find(t => t.id === todoId);
        if (!todo) return null;

        todo.completed = !todo.completed;
        this.saveData();
        return todo;
    }

    getTodo(todoId) {
        const project = this.getCurrentProject();
        return project ? project.todos.find(t => t.id === todoId) : null;
    }

    // Editing State
    setEditingTodo(id) {
        this.editingTodoId = id;
    }

    getEditingTodo() {
        return this.editingTodoId;
    }

    clearEditingTodo() {
        this.editingTodoId = null;
    }

    // Utility Methods
    getSortedTodos() {
        const project = this.getCurrentProject();
        if (!project) return [];

        return [...project.todos].sort((a, b) => {
            // Completed todos go to bottom
            if (a.completed !== b.completed) return a.completed - b.completed;
            
            // Then sort by priority (high > medium > low)
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            }
            
            // Then by due date (earliest first)
            if (a.dueDate && b.dueDate) {
                return new Date(a.dueDate) - new Date(b.dueDate);
            }
            if (a.dueDate) return -1;
            if (b.dueDate) return 1;
            
            // Finally by creation date
            return new Date(a.createdAt) - new Date(b.createdAt);
        });
    }

    getStats() {
        const stats = {
            totalProjects: this.projects.length,
            totalTodos: 0,
            completedTodos: 0,
            overdueTodos: 0,
            todayTodos: 0,
            highPriorityTodos: 0
        };

        this.projects.forEach(project => {
            project.todos.forEach(todo => {
                stats.totalTodos++;
                if (todo.completed) stats.completedTodos++;
                if (todo.dueDate && this.isOverdue(todo.dueDate) && !todo.completed) stats.overdueTodos++;
                if (todo.dueDate && this.isToday(todo.dueDate) && !todo.completed) stats.todayTodos++;
                if (todo.priority === 'high' && !todo.completed) stats.highPriorityTodos++;
            });
        });

        return stats;
    }

    // Date utilities
    isOverdue(dateString) {
        if (!dateString) return false;
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return date < today;
    }

    isToday(dateString) {
        if (!dateString) return false;
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        date.setHours(0, 0, 0, 0);
        return date.getTime() === today.getTime();
    }
}