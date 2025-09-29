/**
 * To-Do App
 * Created by: Vasilis Katogiannis
 * Date: September 2025
 * The Odin Project - JavaScript Course
 */

// Main entry point - Webpack will bundle from here
import './style.css';
import { TodoApp } from './modules/todoApp.js';
import { DOMManager } from './modules/domManager.js';

console.log('Todo App starting with Webpack...');

// Initialize the application
const todoApp = new TodoApp();
const domManager = new DOMManager(todoApp);

// Initialize app data
todoApp.init();

// Initialize DOM when ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        domManager.init();
        console.log('Todo App initialized successfully!');
    });
} else {
    domManager.init();
    console.log('Todo App initialized successfully!');
}