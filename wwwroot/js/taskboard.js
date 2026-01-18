// Task Board JavaScript - Full Implementation (FIXED)
const API = '/api';

// State
let currentTaskId = null;
let currentCategoryId = null;
let isEditMode = false;
let isCategoryEditMode = false;
let deleteTarget = null;
let deleteId = null;
let selectedTasks = new Set();
let allTasks = [];
let allCategories = [];

// ==================== UTILITY FUNCTIONS ====================

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast px-4 py-3 rounded shadow-lg text-sm font-medium text-white flex items-center gap-2';
    toast.style.background = type === 'error' ? '#DE350B' : '#00875A';
    
    const icon = type === 'success' ? '✓' : '✕';
    toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
    
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString();
}

function formatDateTime(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().slice(0, 16);
}

function getTimeSince(dateString) {
    const date = new Date(dateString);
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`;
    return formatDate(dateString);
}

// ==================== VIEW SWITCHING ====================

function switchView(view) {
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === view);
    });

    const boardView = document.getElementById('board-view');
    const calendarView = document.getElementById('calendar-view');
    const categoriesView = document.getElementById('categories-view');
    const archiveView = document.getElementById('archive-view');
    const bulkToolbar = document.getElementById('bulk-toolbar');

    if (boardView) boardView.classList.toggle('hidden', view !== 'board');
    if (calendarView) calendarView.classList.toggle('hidden', view !== 'calendar');
    if (categoriesView) categoriesView.classList.toggle('hidden', view !== 'categories');
    if (archiveView) archiveView.classList.toggle('hidden', view !== 'archive');
    if (bulkToolbar) bulkToolbar.classList.add('hidden');
    
    if (view === 'archive') {
        loadArchivedTasks();
    }
    
    if (view === 'calendar') {
        renderCalendar();
    }
}

// ==================== TASK CRUD ====================

async function loadTasks() {
    try {
        const response = await fetch(`${API}/Task`);
        if (response.ok) {
            allTasks = await response.json();
            updateDependencyDropdown();
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
}

async function loadCategories() {
    try {
        const response = await fetch(`${API}/Category`);
        if (response.ok) {
            allCategories = await response.json();
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}

function openCreateTaskModal() {
    isEditMode = false;
    currentTaskId = null;

    const modalTitle = document.getElementById('modal-title');
    const submitBtn = document.getElementById('submit-task-btn');
    const deleteBtn = document.getElementById('delete-task-btn');
    const duplicateBtn = document.getElementById('duplicate-task-btn');
    const archiveBtn = document.getElementById('archive-task-btn');
    const timeSection = document.getElementById('time-tracking-section');
    const commentsSection = document.getElementById('comments-section');

    if (modalTitle) modalTitle.textContent = 'Create Task';
    if (submitBtn) submitBtn.textContent = 'Create';
    if (deleteBtn) deleteBtn.classList.add('hidden');
    if (duplicateBtn) duplicateBtn.classList.add('hidden');
    if (archiveBtn) archiveBtn.classList.add('hidden');
    if (timeSection) timeSection.classList.add('hidden');
    if (commentsSection) commentsSection.classList.add('hidden');

    // Reset form
    const fields = ['task-id', 'task-title-input', 'task-description-input'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    
    const statusInput = document.getElementById('task-status-input');
    const priorityInput = document.getElementById('task-priority-input');
    const categoryInput = document.getElementById('task-category-input');
    const estimatedInput = document.getElementById('task-estimated-time-input');
    const subtasksContainer = document.getElementById('subtasks-container');
    const depsContainer = document.getElementById('dependencies-container');

    if (statusInput) statusInput.value = 'todo';
    if (priorityInput) priorityInput.value = 'medium';
    if (categoryInput) categoryInput.value = '';
    if (estimatedInput) estimatedInput.value = '';
    if (subtasksContainer) subtasksContainer.innerHTML = '';
    if (depsContainer) depsContainer.innerHTML = '';

    updateDependencyDropdown();
    
    const modal = document.getElementById('task-modal');
    if (modal) {
        modal.classList.remove('hidden');
        const titleInput = document.getElementById('task-title-input');
        if (titleInput) titleInput.focus();
    }
}

async function openEditTaskModal(taskId) {
    console.log('Opening task modal for ID:', taskId);
    try {
        const response = await fetch(`${API}/Task/${taskId}`);
        if (!response.ok) throw new Error('Failed to fetch task');

        const task = await response.json();
        console.log('Task data:', task);

        isEditMode = true;
        currentTaskId = task.id;

        const modalTitle = document.getElementById('modal-title');
        const submitBtn = document.getElementById('submit-task-btn');
        const deleteBtn = document.getElementById('delete-task-btn');
        const duplicateBtn = document.getElementById('duplicate-task-btn');
        const archiveBtn = document.getElementById('archive-task-btn');
        const timeSection = document.getElementById('time-tracking-section');
        const commentsSection = document.getElementById('comments-section');

        if (modalTitle) modalTitle.textContent = 'Edit Task';
        if (submitBtn) submitBtn.textContent = 'Save';
        if (deleteBtn) deleteBtn.classList.remove('hidden');
        if (duplicateBtn) duplicateBtn.classList.remove('hidden');
        if (archiveBtn) archiveBtn.classList.toggle('hidden', task.status !== 'done');
        if (timeSection) timeSection.classList.remove('hidden');
        if (commentsSection) commentsSection.classList.remove('hidden');

        // Populate form
        const taskIdInput = document.getElementById('task-id');
        const titleInput = document.getElementById('task-title-input');
        const descInput = document.getElementById('task-description-input');
        const statusInput = document.getElementById('task-status-input');
        const priorityInput = document.getElementById('task-priority-input');
        const categoryInput = document.getElementById('task-category-input');
        const estimatedInput = document.getElementById('task-estimated-time-input');
        const timeDateInput = document.getElementById('time-date-input');

        if (taskIdInput) taskIdInput.value = task.id;
        if (titleInput) titleInput.value = task.title || '';
        if (descInput) descInput.value = task.description || '';
        if (statusInput) statusInput.value = task.status || 'todo';
        if (priorityInput) priorityInput.value = task.priority || 'medium';
        if (categoryInput) categoryInput.value = task.categoryId || '';
        if (estimatedInput) estimatedInput.value = task.estimatedTime ? formatDateTime(task.estimatedTime) : '';
        if (timeDateInput) timeDateInput.value = new Date().toISOString().split('T')[0];

        // Load subtasks
        renderSubtasks(task.subtasks);

        // Load dependencies
        renderDependencies(task.dependsOn || []);
        updateDependencyDropdown(task.id);

        // Load time entries
        renderTimeEntries(task.timeEntries || [], task.totalHours || 0);

        // Load comments
        renderComments(task.comments || []);

        const modal = document.getElementById('task-modal');
        if (modal) {
            modal.classList.remove('hidden');
            if (titleInput) titleInput.focus();
        }
    } catch (error) {
        console.error('Error loading task:', error);
        showToast('Failed to load task', 'error');
    }
}

function closeTaskModal() {
    const modal = document.getElementById('task-modal');
    if (modal) modal.classList.add('hidden');
    currentTaskId = null;
    isEditMode = false;
}

async function saveTask(e) {
    e.preventDefault();

    const subtasks = getSubtasksData();
    const dependencies = getDependenciesData();
    const categoryInput = document.getElementById('task-category-input');
    const categoryValue = categoryInput ? categoryInput.value : '';

    const data = {
        title: document.getElementById('task-title-input')?.value || '',
        description: document.getElementById('task-description-input')?.value || '',
        status: document.getElementById('task-status-input')?.value || 'todo',
        priority: document.getElementById('task-priority-input')?.value || 'medium',
        categoryId: categoryValue ? parseInt(categoryValue) : null,
        estimatedTime: document.getElementById('task-estimated-time-input')?.value || null,
        subtasks: JSON.stringify(subtasks),
        dependsOnTaskIds: dependencies
    };

    const btn = document.getElementById('submit-task-btn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = isEditMode ? 'Saving...' : 'Creating...';
    }

    try {
        const url = isEditMode ? `${API}/Task/${currentTaskId}` : `${API}/Task`;
        const method = isEditMode ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            showToast(isEditMode ? 'Task updated successfully' : 'Task created successfully');
            closeTaskModal();
            location.reload();
        } else {
            showToast('Failed to save task', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = isEditMode ? 'Save' : 'Create';
        }
    }
}

async function deleteTask() {
    if (!currentTaskId) return;

    try {
        const response = await fetch(`${API}/Task/${currentTaskId}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Task deleted successfully');
            closeTaskModal();
            closeDeleteModal();
            location.reload();
        } else {
            showToast('Failed to delete task', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function duplicateTask() {
    if (!currentTaskId) return;

    const btn = document.getElementById('duplicate-task-btn');
    if (btn) {
        btn.disabled = true;
        btn.textContent = 'Duplicating...';
    }

    try {
        const response = await fetch(`${API}/Task/${currentTaskId}/duplicate`, { method: 'POST' });
        if (response.ok) {
            showToast('Task duplicated successfully');
            closeTaskModal();
            location.reload();
        } else {
            showToast('Failed to duplicate task', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Duplicate';
        }
    }
}

async function archiveTask() {
    if (!currentTaskId) return;

    try {
        const response = await fetch(`${API}/Task/${currentTaskId}/archive`, { method: 'PATCH' });
        if (response.ok) {
            showToast('Task archived successfully');
            closeTaskModal();
            location.reload();
        } else {
            showToast('Failed to archive task', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function restoreTask(taskId) {
    try {
        const response = await fetch(`${API}/Task/${taskId}/restore`, { method: 'PATCH' });
        if (response.ok) {
            showToast('Task restored successfully');
            location.reload();
        } else {
            showToast('Failed to restore task', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function loadArchivedTasks() {
    try {
        const response = await fetch(`${API}/Task/archived`);
        if (response.ok) {
            const tasks = await response.json();
            renderArchivedTasks(tasks);
        }
    } catch (error) {
        console.error('Error loading archived tasks:', error);
    }
}

function renderArchivedTasks(tasks) {
    const container = document.getElementById('archive-list');
    if (!container) return;
    container.innerHTML = '';

    if (tasks.length === 0) {
        container.innerHTML = `
            <div class="text-center py-20">
                <div class="text-6xl mb-4">📦</div>
                <h3 class="text-xl font-semibold mb-2" style="color: #172B4D;">No archived tasks</h3>
                <p class="text-sm" style="color: #5E6C84;">Completed tasks you archive will appear here</p>
            </div>
        `;
        return;
    }

    tasks.forEach(task => {
        const div = document.createElement('div');
        div.className = 'card-shadow p-4 rounded flex justify-between items-center mb-3';
        div.style.cssText = 'background: #FFFFFF; border: 1px solid #DFE1E6;';
        div.innerHTML = `
            <div>
                <h3 class="font-medium text-sm" style="color: #172B4D;">${task.title}</h3>
                <div class="flex items-center gap-3 mt-1">
                    ${task.categoryName ? `<span class="text-xs" style="color: #5E6C84;">${task.categoryName}</span>` : ''}
                    <span class="text-xs" style="color: #5E6C84;">${task.priority}</span>
                </div>
            </div>
            <div class="flex gap-2">
                <button class="restore-btn px-3 py-1 rounded text-sm text-white" data-id="${task.id}" style="background: #0052CC;">Restore</button>
                <button class="delete-btn px-3 py-1 rounded text-sm" data-id="${task.id}" style="color: #DE350B;">Delete</button>
            </div>
        `;

        div.querySelector('.restore-btn').addEventListener('click', () => restoreTask(task.id));
        div.querySelector('.delete-btn').addEventListener('click', () => {
            deleteTarget = 'archived-task';
            deleteId = task.id;
            const deleteModalTitle = document.getElementById('delete-modal-title');
            const deleteModalMessage = document.getElementById('delete-modal-message');
            const deleteModal = document.getElementById('delete-modal');
            if (deleteModalTitle) deleteModalTitle.textContent = 'Delete task permanently?';
            if (deleteModalMessage) deleteModalMessage.textContent = 'This action cannot be undone.';
            if (deleteModal) deleteModal.classList.remove('hidden');
        });

        container.appendChild(div);
    });
}

// ==================== DRAG AND DROP (FIXED) ====================

function setupDragAndDrop() {
    console.log('Setting up drag and drop...');
    
    // Use setTimeout to ensure DOM is fully ready
    setTimeout(() => {
        const taskCards = document.querySelectorAll('.task-card');
        const statusColumns = document.querySelectorAll('.status-column');
        
        console.log('Found task cards:', taskCards.length);
        console.log('Found status columns:', statusColumns.length);

        // Setup task cards for dragging and clicking
        taskCards.forEach(card => {
            card.setAttribute('draggable', 'true');
            card.style.cursor = 'grab';
            
            // Click to open task
            card.onclick = function(e) {
                if (e.target.type === 'checkbox' || e.target.classList.contains('task-checkbox')) {
                    return;
                }
                const taskId = this.dataset.taskId;
                console.log('Card clicked, taskId:', taskId);
                if (taskId) {
                    openEditTaskModal(taskId);
                }
            };
            
            // Drag start
            card.ondragstart = function(e) {
                console.log('Drag started:', this.dataset.taskId);
                this.classList.add('dragging');
                this.style.opacity = '0.5';
                e.dataTransfer.setData('text/plain', this.dataset.taskId);
                e.dataTransfer.effectAllowed = 'move';
            };
            
            // Drag end
            card.ondragend = function() {
                this.classList.remove('dragging');
                this.style.opacity = '1';
                document.querySelectorAll('.task-column, .status-column').forEach(col => {
                    col.classList.remove('drag-over');
                    col.style.background = '';
                });
            };
        });

        // Setup status columns as drop zones
        statusColumns.forEach(column => {
            const status = column.dataset.status;
            const dropZone = column.querySelector('.task-column') || column;
            
            console.log('Setting up drop zone for status:', status);
            
            dropZone.ondragover = function(e) {
                e.preventDefault();
                e.stopPropagation();
                this.classList.add('drag-over');
                this.style.background = 'rgba(0, 82, 204, 0.1)';
                this.style.border = '2px dashed #0052CC';
                return false;
            };
            
            dropZone.ondragleave = function(e) {
                e.preventDefault();
                this.classList.remove('drag-over');
                this.style.background = '#F4F5F7';
                this.style.border = '';
            };
            
            dropZone.ondrop = async function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                this.classList.remove('drag-over');
                this.style.background = '#F4F5F7';
                this.style.border = '';
                
                const taskId = e.dataTransfer.getData('text/plain');
                const parentColumn = this.closest('.status-column');
                const newStatus = parentColumn ? parentColumn.dataset.status : status;
                
                console.log('Dropped! TaskId:', taskId, 'NewStatus:', newStatus);
                
                if (taskId && newStatus) {
                    if (selectedTasks.size > 0 && selectedTasks.has(parseInt(taskId))) {
                        await bulkMoveTasks(newStatus);
                    } else {
                        await moveTask(taskId, newStatus);
                    }
                }
            };
        });
        
        console.log('Drag and drop setup complete!');
    }, 100);
}

async function moveTask(taskId, newStatus) {
    console.log('Moving task', taskId, 'to', newStatus);
    try {
        const response = await fetch(`${API}/Task/${taskId}/move?status=${newStatus}`, { 
            method: 'PATCH' 
        });
        
        if (response.ok) {
            showToast('Task moved successfully');
            location.reload();
        } else {
            const errorText = await response.text();
            console.error('Move failed:', errorText);
            showToast('Failed to move task', 'error');
        }
    } catch (error) {
        console.error('Move error:', error);
        showToast('An error occurred', 'error');
    }
}

// ==================== BULK OPERATIONS ====================

function updateBulkToolbar() {
    const toolbar = document.getElementById('bulk-toolbar');
    const countEl = document.getElementById('selected-count');

    if (selectedTasks.size > 0) {
        if (toolbar) toolbar.classList.remove('hidden');
        if (countEl) countEl.textContent = `${selectedTasks.size} task${selectedTasks.size !== 1 ? 's' : ''} selected`;
    } else {
        if (toolbar) toolbar.classList.add('hidden');
    }
}

async function bulkDeleteTasks() {
    if (selectedTasks.size === 0) return;
    
    const confirmMsg = `Are you sure you want to delete ${selectedTasks.size} task(s)? This cannot be undone.`;
    if (!confirm(confirmMsg)) return;
    
    try {
        const deletePromises = Array.from(selectedTasks).map(taskId => 
            fetch(`${API}/Task/${taskId}`, { method: 'DELETE' })
        );
        
        await Promise.all(deletePromises);
        showToast(`${selectedTasks.size} task(s) deleted successfully`);
        deselectAllTasks();
        location.reload();
    } catch (error) {
        showToast('Failed to delete some tasks', 'error');
    }
}

function selectAllTasks() {
    document.querySelectorAll('.task-card:not(.hidden)').forEach(card => {
        const id = parseInt(card.dataset.taskId);
        selectedTasks.add(id);
        card.classList.add('selected');
        const checkbox = card.querySelector('.task-checkbox');
        if (checkbox) checkbox.checked = true;
    });
    updateBulkToolbar();
}

function deselectAllTasks() {
    selectedTasks.clear();
    document.querySelectorAll('.task-card').forEach(card => {
        card.classList.remove('selected');
        const checkbox = card.querySelector('.task-checkbox');
        if (checkbox) checkbox.checked = false;
    });
    updateBulkToolbar();
}

async function bulkMoveTasks(newStatus) {
    if (selectedTasks.size === 0) return;

    try {
        const response = await fetch(`${API}/Task/bulk-move`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                taskIds: Array.from(selectedTasks),
                newStatus: newStatus
            })
        });

        if (response.ok) {
            showToast(`${selectedTasks.size} task${selectedTasks.size !== 1 ? 's' : ''} moved successfully`);
            deselectAllTasks();
            location.reload();
        } else {
            showToast('Failed to move tasks', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

// ==================== SUBTASKS ====================

function renderSubtasks(subtasksJson) {
    const container = document.getElementById('subtasks-container');
    if (!container) return;
    container.innerHTML = '';

    let subtasks = [];
    if (subtasksJson) {
        try {
            subtasks = JSON.parse(subtasksJson);
        } catch (e) { }
    }

    subtasks.forEach((subtask) => {
        addSubtaskElement(subtask.text || '', subtask.completed || false);
    });
}

function addSubtaskElement(text = '', completed = false) {
    const container = document.getElementById('subtasks-container');
    if (!container) return;

    const div = document.createElement('div');
    div.className = 'subtask-item flex items-center gap-2 p-2 rounded mb-2';
    div.style.background = '#F4F5F7';
    div.innerHTML = `
        <input type="checkbox" class="subtask-checkbox w-4 h-4" ${completed ? 'checked' : ''} style="accent-color: #0052CC;">
        <input type="text" class="subtask-text flex-1 px-2 py-1 text-sm bg-transparent border-none outline-none" placeholder="Subtask description" value="${text.replace(/"/g, '&quot;')}">
        <button type="button" class="remove-subtask-btn p-1 hover:bg-gray-200 rounded" style="color: #5E6C84;">✕</button>
    `;

    div.querySelector('.remove-subtask-btn').addEventListener('click', () => div.remove());
    container.appendChild(div);
}

function getSubtasksData() {
    const subtasks = [];
    document.querySelectorAll('.subtask-item').forEach(item => {
        const textInput = item.querySelector('.subtask-text');
        const text = textInput ? textInput.value.trim() : '';
        if (text) {
            const checkbox = item.querySelector('.subtask-checkbox');
            subtasks.push({
                text: text,
                completed: checkbox ? checkbox.checked : false
            });
        }
    });
    return subtasks;
}

// ==================== DEPENDENCIES ====================

function renderDependencies(dependencies) {
    const container = document.getElementById('dependencies-container');
    if (!container) return;
    container.innerHTML = '';
    dependencies.forEach(dep => addDependencyTag(dep.dependsOnTaskId, dep.title));
}

function addDependencyTag(taskId, title) {
    const container = document.getElementById('dependencies-container');
    if (!container) return;
    if (container.querySelector(`[data-dep-id="${taskId}"]`)) return;

    const tag = document.createElement('span');
    tag.className = 'inline-flex items-center gap-1 px-2 py-1 rounded text-xs mr-2 mb-1';
    tag.style.cssText = 'background: #E6F2FF; color: #0052CC;';
    tag.dataset.depId = taskId;
    tag.innerHTML = `${title} <button type="button" class="remove-dep-btn ml-1">✕</button>`;
    tag.querySelector('.remove-dep-btn').addEventListener('click', () => tag.remove());
    container.appendChild(tag);
}

function updateDependencyDropdown(excludeTaskId = null) {
    const select = document.getElementById('add-dependency-select');
    if (!select) return;

    select.innerHTML = '<option value="">+ Add dependency...</option>';
    allTasks
        .filter(t => !t.archived && t.id !== excludeTaskId)
        .forEach(task => {
            const option = document.createElement('option');
            option.value = task.id;
            option.textContent = task.title;
            select.appendChild(option);
        });
}

function getDependenciesData() {
    const deps = [];
    document.querySelectorAll('#dependencies-container [data-dep-id]').forEach(tag => {
        deps.push(parseInt(tag.dataset.depId));
    });
    return deps;
}

// ==================== TIME TRACKING ====================

function renderTimeEntries(entries, totalHours) {
    const totalDisplay = document.getElementById('total-time-display');
    if (totalDisplay) totalDisplay.textContent = `${totalHours}h`;

    const container = document.getElementById('time-entries-list');
    if (!container) return;
    container.innerHTML = '';

    if (!entries || entries.length === 0) {
        container.innerHTML = '<p class="text-sm text-center py-2" style="color: #5E6C84;">No time entries yet</p>';
        return;
    }

    entries.forEach(entry => {
        const div = document.createElement('div');
        div.className = 'flex justify-between items-start p-2 rounded mb-2';
        div.style.background = '#F4F5F7';
        div.innerHTML = `
            <div>
                <div class="font-semibold text-sm" style="color: #172B4D;">${entry.hours}h</div>
                <div class="text-xs" style="color: #5E6C84;">${formatDate(entry.date)}</div>
                ${entry.description ? `<div class="text-xs mt-1" style="color: #5E6C84;">${entry.description}</div>` : ''}
            </div>
            <button class="delete-time-btn p-1 hover:bg-gray-200 rounded" data-id="${entry.id}" style="color: #DE350B;">🗑</button>
        `;
        div.querySelector('.delete-time-btn').addEventListener('click', () => deleteTimeEntry(entry.id));
        container.appendChild(div);
    });
}

async function addTimeEntry() {
    const hoursInput = document.getElementById('time-hours-input');
    const dateInput = document.getElementById('time-date-input');
    const descInput = document.getElementById('time-description-input');
    
    const hours = hoursInput ? parseFloat(hoursInput.value) : 0;
    const date = dateInput ? dateInput.value : '';
    const description = descInput ? descInput.value : '';

    if (!hours || !date) {
        showToast('Please enter hours and date', 'error');
        return;
    }

    try {
        const response = await fetch(`${API}/TimeEntry`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ taskId: currentTaskId, hours, date, description })
        });

        if (response.ok) {
            showToast('Time logged successfully');
            if (hoursInput) hoursInput.value = '';
            if (descInput) descInput.value = '';
            openEditTaskModal(currentTaskId);
        } else {
            showToast('Failed to log time', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function deleteTimeEntry(entryId) {
    try {
        const response = await fetch(`${API}/TimeEntry/${entryId}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Time entry deleted');
            openEditTaskModal(currentTaskId);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

// ==================== COMMENTS ====================

function renderComments(comments) {
    const container = document.getElementById('comments-list');
    if (!container) return;
    container.innerHTML = '';

    if (!comments || comments.length === 0) {
        container.innerHTML = '<p class="text-sm text-center py-2" style="color: #5E6C84;">No comments yet</p>';
        return;
    }

    comments.forEach(comment => {
        container.appendChild(createCommentElement(comment, false));
    });
}

function createCommentElement(comment, isReply = false) {
    const div = document.createElement('div');
    div.className = isReply ? 'ml-6 mt-2 p-2 rounded' : 'p-3 rounded mb-3';
    div.style.background = isReply ? '#FAFBFC' : '#F4F5F7';
    div.dataset.commentId = comment.id;

    const authorInitial = (comment.author || 'U').substring(0, 1).toUpperCase();

    div.innerHTML = `
        <div class="flex items-start gap-2 mb-2">
            <div class="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0" style="background: #6554C0;">
                ${authorInitial}
            </div>
            <div class="flex-1">
                <div class="flex items-center gap-2 mb-1">
                    <span class="text-sm font-semibold" style="color: #172B4D;">${comment.author || 'User'}</span>
                    <span class="text-xs" style="color: #5E6C84;">${getTimeSince(comment.createdAt)}</span>
                </div>
                <p class="text-sm comment-text" style="color: #172B4D;">${comment.text}</p>
            </div>
        </div>
        <div class="flex items-center gap-3 ml-8 text-xs comment-actions">
            ${!isReply ? `<button type="button" class="reply-btn font-medium" style="color: #0052CC;">Reply</button>` : ''}
            <button type="button" class="edit-comment-btn font-medium" style="color: #0052CC;">Edit</button>
            <button type="button" class="delete-comment-btn font-medium" style="color: #DE350B;">Delete</button>
        </div>
        ${!isReply ? `
        <div class="reply-form hidden mt-3 ml-8">
            <textarea class="reply-input w-full px-2 py-1 border rounded text-sm resize-none" rows="2" placeholder="Write a reply..." style="border-color: #DFE1E6;"></textarea>
            <div class="flex gap-2 mt-2">
                <button type="button" class="submit-reply-btn px-3 py-1 rounded text-xs font-medium text-white" style="background: #0052CC;">Post Reply</button>
                <button type="button" class="cancel-reply-btn px-3 py-1 rounded text-xs font-medium" style="color: #42526E;">Cancel</button>
            </div>
        </div>
        ` : ''}
        <div class="replies-container"></div>
    `;

    // Reply button
    const replyBtn = div.querySelector('.reply-btn');
    if (replyBtn) {
        replyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const form = div.querySelector('.reply-form');
            if (form) {
                form.classList.remove('hidden');
                const input = form.querySelector('.reply-input');
                if (input) input.focus();
            }
        });
    }

    // Cancel reply
    const cancelReplyBtn = div.querySelector('.cancel-reply-btn');
    if (cancelReplyBtn) {
        cancelReplyBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const form = div.querySelector('.reply-form');
            const input = div.querySelector('.reply-input');
            if (form) form.classList.add('hidden');
            if (input) input.value = '';
        });
    }

    // Submit reply
    const submitReplyBtn = div.querySelector('.submit-reply-btn');
    if (submitReplyBtn) {
        submitReplyBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const input = div.querySelector('.reply-input');
            const text = input ? input.value.trim() : '';
            if (text) {
                submitReplyBtn.disabled = true;
                submitReplyBtn.textContent = 'Posting...';
                await addComment(text, comment.id);
            }
        });
    }

    // Edit button
    const editBtn = div.querySelector('.edit-comment-btn');
    if (editBtn) {
        editBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const textEl = div.querySelector('.comment-text');
            const actionsEl = div.querySelector('.comment-actions');
            if (!textEl) return;
            
            const currentText = textEl.textContent;
            if (actionsEl) actionsEl.classList.add('hidden');
            
            textEl.innerHTML = `
                <textarea class="edit-input w-full px-2 py-1 border rounded text-sm resize-none" rows="2" style="border-color: #DFE1E6;">${currentText}</textarea>
                <div class="flex gap-2 mt-2">
                    <button type="button" class="save-edit-btn px-3 py-1 rounded text-xs font-medium text-white" style="background: #0052CC;">Save</button>
                    <button type="button" class="cancel-edit-btn px-3 py-1 rounded text-xs font-medium" style="color: #42526E;">Cancel</button>
                </div>
            `;

            textEl.querySelector('.save-edit-btn').addEventListener('click', async (ev) => {
                ev.stopPropagation();
                const editInput = textEl.querySelector('.edit-input');
                const newText = editInput ? editInput.value.trim() : '';
                if (newText) await updateComment(comment.id, newText);
            });

            textEl.querySelector('.cancel-edit-btn').addEventListener('click', (ev) => {
                ev.stopPropagation();
                textEl.textContent = currentText;
                if (actionsEl) actionsEl.classList.remove('hidden');
            });
        });
    }

    // Delete button
    const deleteBtn = div.querySelector('.delete-comment-btn');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            deleteTarget = 'comment';
            deleteId = comment.id;
            const deleteModalTitle = document.getElementById('delete-modal-title');
            const deleteModalMessage = document.getElementById('delete-modal-message');
            const deleteModal = document.getElementById('delete-modal');
            if (deleteModalTitle) deleteModalTitle.textContent = 'Delete comment?';
            if (deleteModalMessage) deleteModalMessage.textContent = 'This will also delete all replies.';
            if (deleteModal) deleteModal.classList.remove('hidden');
        });
    }

    // Render replies
    if (comment.replies && comment.replies.length > 0) {
        const repliesContainer = div.querySelector('.replies-container');
        if (repliesContainer) {
            comment.replies.forEach(reply => {
                repliesContainer.appendChild(createCommentElement(reply, true));
            });
        }
    }

    return div;
}

async function addComment(text, parentCommentId = null) {
    try {
        const response = await fetch(`${API}/Comment`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ taskId: currentTaskId, text, parentCommentId })
        });

        if (response.ok) {
            showToast(parentCommentId ? 'Reply added' : 'Comment added');
            const newInput = document.getElementById('new-comment-input');
            if (newInput) newInput.value = '';
            openEditTaskModal(currentTaskId);
        } else {
            showToast('Failed to add comment', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function updateComment(commentId, newText) {
    try {
        const response = await fetch(`${API}/Comment/${commentId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: newText })
        });

        if (response.ok) {
            showToast('Comment updated');
            openEditTaskModal(currentTaskId);
        } else {
            showToast('Failed to update', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function deleteComment(commentId) {
    try {
        const response = await fetch(`${API}/Comment/${commentId}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Comment deleted');
            closeDeleteModal();
            openEditTaskModal(currentTaskId);
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

// ==================== CATEGORIES ====================

function openCreateCategoryModal() {
    isCategoryEditMode = false;
    currentCategoryId = null;

    const modalTitle = document.getElementById('category-modal-title');
    const submitBtn = document.getElementById('submit-category-btn');
    const deleteBtn = document.getElementById('delete-category-btn');

    if (modalTitle) modalTitle.textContent = 'Create Category';
    if (submitBtn) submitBtn.textContent = 'Create';
    if (deleteBtn) deleteBtn.classList.add('hidden');

    const idInput = document.getElementById('category-id');
    const nameInput = document.getElementById('category-name-input');
    const colorInput = document.getElementById('category-color-input');

    if (idInput) idInput.value = '';
    if (nameInput) nameInput.value = '';
    if (colorInput) colorInput.value = '#6554C0';

    document.querySelectorAll('.color-option').forEach(btn => {
        btn.style.borderColor = btn.dataset.color === '#6554C0' ? '#0052CC' : 'transparent';
    });

    const modal = document.getElementById('category-modal');
    if (modal) modal.classList.remove('hidden');
}

function openEditCategoryModal(categoryId, name, color) {
    isCategoryEditMode = true;
    currentCategoryId = categoryId;

    const modalTitle = document.getElementById('category-modal-title');
    const submitBtn = document.getElementById('submit-category-btn');
    const deleteBtn = document.getElementById('delete-category-btn');

    if (modalTitle) modalTitle.textContent = 'Edit Category';
    if (submitBtn) submitBtn.textContent = 'Save';
    if (deleteBtn) deleteBtn.classList.remove('hidden');

    const idInput = document.getElementById('category-id');
    const nameInput = document.getElementById('category-name-input');
    const colorInput = document.getElementById('category-color-input');

    if (idInput) idInput.value = categoryId;
    if (nameInput) nameInput.value = name;
    if (colorInput) colorInput.value = color;

    document.querySelectorAll('.color-option').forEach(btn => {
        btn.style.borderColor = btn.dataset.color === color ? '#0052CC' : 'transparent';
    });

    const modal = document.getElementById('category-modal');
    if (modal) modal.classList.remove('hidden');
}

function closeCategoryModal() {
    const modal = document.getElementById('category-modal');
    if (modal) modal.classList.add('hidden');
    currentCategoryId = null;
    isCategoryEditMode = false;
}

async function saveCategory(e) {
    e.preventDefault();

    const nameInput = document.getElementById('category-name-input');
    const colorInput = document.getElementById('category-color-input');

    const data = {
        name: nameInput ? nameInput.value : '',
        color: colorInput ? colorInput.value : '#6554C0'
    };

    try {
        const url = isCategoryEditMode ? `${API}/Category/${currentCategoryId}` : `${API}/Category`;
        const method = isCategoryEditMode ? 'PUT' : 'POST';
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            showToast(isCategoryEditMode ? 'Category updated' : 'Category created');
            closeCategoryModal();
            location.reload();
        } else {
            showToast('Failed to save category', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

async function deleteCategory() {
    if (!currentCategoryId) return;

    try {
        const response = await fetch(`${API}/Category/${currentCategoryId}`, { method: 'DELETE' });
        if (response.ok) {
            showToast('Category deleted');
            closeCategoryModal();
            closeDeleteModal();
            location.reload();
        } else {
            showToast('Failed to delete', 'error');
        }
    } catch (error) {
        showToast('An error occurred', 'error');
    }
}

// ==================== DELETE MODAL ====================

function closeDeleteModal() {
    const modal = document.getElementById('delete-modal');
    if (modal) modal.classList.add('hidden');
    deleteTarget = null;
    deleteId = null;
}

async function confirmDelete() {
    switch (deleteTarget) {
        case 'task': 
            await deleteTask(); 
            break;
        case 'archived-task':
            await fetch(`${API}/Task/${deleteId}`, { method: 'DELETE' });
            showToast('Task deleted permanently');
            closeDeleteModal();
            loadArchivedTasks();
            break;
        case 'category': 
            await deleteCategory(); 
            break;
        case 'comment': 
            await deleteComment(deleteId); 
            break;
    }
}

// ==================== FILTERS ====================

function applyFilters() {
    const searchInput = document.getElementById('search-input');
    const categorySelect = document.getElementById('category-filter');
    const prioritySelect = document.getElementById('priority-filter');
    
    const search = searchInput ? searchInput.value.toLowerCase().trim() : '';
    const categoryName = categorySelect && categorySelect.value ? 
        categorySelect.options[categorySelect.selectedIndex].textContent.toLowerCase() : '';
    const priority = prioritySelect ? prioritySelect.value.toLowerCase() : '';

    document.querySelectorAll('.task-card').forEach(card => {
        const titleEl = card.querySelector('.task-title');
        const descEl = card.querySelector('.task-description');
        const categoryEl = card.querySelector('.task-category');
        const priorityEl = card.querySelector('.task-priority');
        
        const title = titleEl ? titleEl.textContent.toLowerCase() : '';
        const description = descEl ? descEl.textContent.toLowerCase() : '';
        const cardCategory = categoryEl ? categoryEl.textContent.trim().toLowerCase() : '';
        const cardPriority = priorityEl ? priorityEl.textContent.trim().toLowerCase() : '';

        let visible = true;

        if (search && !title.includes(search) && !description.includes(search)) visible = false;
        if (categoryName && cardCategory !== categoryName) visible = false;
        if (priority && !cardPriority.includes(priority)) visible = false;

        card.classList.toggle('hidden', !visible);
    });

    // Update counts
    document.querySelectorAll('.status-column').forEach(column => {
        const count = column.querySelectorAll('.task-card:not(.hidden)').length;
        const countEl = column.querySelector('.task-count');
        if (countEl) countEl.textContent = count;
    });
}

function clearFilters() {
    const searchInput = document.getElementById('search-input');
    const categorySelect = document.getElementById('category-filter');
    const prioritySelect = document.getElementById('priority-filter');
    
    if (searchInput) searchInput.value = '';
    if (categorySelect) categorySelect.value = '';
    if (prioritySelect) prioritySelect.value = '';
    
    document.querySelectorAll('.task-card').forEach(card => card.classList.remove('hidden'));

    document.querySelectorAll('.status-column').forEach(column => {
        const count = column.querySelectorAll('.task-card').length;
        const countEl = column.querySelector('.task-count');
        if (countEl) countEl.textContent = count;
    });
}

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', () => {
    console.log('Initializing Task Board...');
    
    loadTasks();
    loadCategories();

    // Tabs
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.addEventListener('click', () => switchView(btn.dataset.tab));
    });

    // Task modal
    document.getElementById('create-task-btn')?.addEventListener('click', openCreateTaskModal);
    document.getElementById('close-modal-btn')?.addEventListener('click', closeTaskModal);
    document.getElementById('cancel-modal-btn')?.addEventListener('click', closeTaskModal);
    document.getElementById('task-form')?.addEventListener('submit', saveTask);
    
    document.getElementById('delete-task-btn')?.addEventListener('click', () => {
        deleteTarget = 'task';
        const deleteModalTitle = document.getElementById('delete-modal-title');
        const deleteModalMessage = document.getElementById('delete-modal-message');
        const deleteModal = document.getElementById('delete-modal');
        if (deleteModalTitle) deleteModalTitle.textContent = 'Delete task?';
        if (deleteModalMessage) deleteModalMessage.textContent = 'This action cannot be undone.';
        if (deleteModal) deleteModal.classList.remove('hidden');
    });
    
    document.getElementById('duplicate-task-btn')?.addEventListener('click', duplicateTask);
    document.getElementById('archive-task-btn')?.addEventListener('click', archiveTask);
    document.getElementById('add-subtask-btn')?.addEventListener('click', () => addSubtaskElement());
    
    document.getElementById('add-dependency-select')?.addEventListener('change', (e) => {
        if (e.target.value) {
            addDependencyTag(e.target.value, e.target.options[e.target.selectedIndex].textContent);
            e.target.value = '';
        }
    });
    
    document.getElementById('add-time-entry-btn')?.addEventListener('click', addTimeEntry);
    
    document.getElementById('add-comment-btn')?.addEventListener('click', () => {
        const input = document.getElementById('new-comment-input');
        const text = input ? input.value.trim() : '';
        if (text) addComment(text);
    });

    // Category modal
    document.getElementById('create-category-btn')?.addEventListener('click', openCreateCategoryModal);
    document.getElementById('close-category-modal-btn')?.addEventListener('click', closeCategoryModal);
    document.getElementById('cancel-category-modal-btn')?.addEventListener('click', closeCategoryModal);
    document.getElementById('category-form')?.addEventListener('submit', saveCategory);
    
    document.getElementById('delete-category-btn')?.addEventListener('click', () => {
        deleteTarget = 'category';
        const deleteModalTitle = document.getElementById('delete-modal-title');
        const deleteModalMessage = document.getElementById('delete-modal-message');
        const deleteModal = document.getElementById('delete-modal');
        if (deleteModalTitle) deleteModalTitle.textContent = 'Delete category?';
        if (deleteModalMessage) deleteModalMessage.textContent = 'Tasks in this category will not be affected.';
        if (deleteModal) deleteModal.classList.remove('hidden');
    });

    // Color picker
    document.querySelectorAll('.color-option').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const colorInput = document.getElementById('category-color-input');
            if (colorInput) colorInput.value = btn.dataset.color;
            document.querySelectorAll('.color-option').forEach(b => b.style.borderColor = 'transparent');
            btn.style.borderColor = '#0052CC';
        });
    });

    // Category cards
    document.querySelectorAll('.category-card').forEach(card => {
        card.addEventListener('click', () => {
            openEditCategoryModal(card.dataset.categoryId, card.dataset.categoryName, card.dataset.categoryColor);
        });
    });

    // Delete modal
    document.getElementById('confirm-delete-btn')?.addEventListener('click', confirmDelete);
    document.getElementById('cancel-delete-btn')?.addEventListener('click', closeDeleteModal);

    // Export modal
    document.getElementById('export-btn')?.addEventListener('click', () => {
        const modal = document.getElementById('export-modal');
        if (modal) modal.classList.remove('hidden');
    });
    
    document.getElementById('close-export-modal-btn')?.addEventListener('click', () => {
        const modal = document.getElementById('export-modal');
        if (modal) modal.classList.add('hidden');
    });

    // Filters
    document.getElementById('search-input')?.addEventListener('input', applyFilters);
    document.getElementById('category-filter')?.addEventListener('change', applyFilters);
    document.getElementById('priority-filter')?.addEventListener('change', applyFilters);
    document.getElementById('clear-filters-btn')?.addEventListener('click', clearFilters);

    // Bulk operations
    document.getElementById('select-all-btn')?.addEventListener('click', selectAllTasks);
    document.getElementById('deselect-all-btn')?.addEventListener('click', deselectAllTasks);
    
    document.querySelectorAll('.bulk-move-btn')?.forEach(btn => {
        btn.addEventListener('click', () => bulkMoveTasks(btn.dataset.status));
    });

    // Bulk delete
    document.getElementById('bulk-delete-btn')?.addEventListener('click', bulkDeleteTasks);

    // Task checkboxes
    document.querySelectorAll('.task-checkbox').forEach(checkbox => {
        checkbox.addEventListener('change', (e) => {
            e.stopPropagation();
            const taskId = parseInt(checkbox.dataset.taskId);
            const card = checkbox.closest('.task-card');
            if (checkbox.checked) {
                selectedTasks.add(taskId);
                if (card) card.classList.add('selected');
            } else {
                selectedTasks.delete(taskId);
                if (card) card.classList.remove('selected');
            }
            updateBulkToolbar();
        });
    });

    // Archive buttons
    document.querySelectorAll('.restore-task-btn').forEach(btn => {
        btn.addEventListener('click', () => restoreTask(btn.dataset.taskId));
    });
    
    document.querySelectorAll('.delete-archived-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            deleteTarget = 'archived-task';
            deleteId = btn.dataset.taskId;
            const deleteModalTitle = document.getElementById('delete-modal-title');
            const deleteModalMessage = document.getElementById('delete-modal-message');
            const deleteModal = document.getElementById('delete-modal');
            if (deleteModalTitle) deleteModalTitle.textContent = 'Delete task permanently?';
            if (deleteModalMessage) deleteModalMessage.textContent = 'This action cannot be undone.';
            if (deleteModal) deleteModal.classList.remove('hidden');
        });
    });

    // Initialize calendar
    initCalendar();
    
    // Setup drag and drop - THIS IS KEY
    setupDragAndDrop();
    
    console.log('Task Board initialized successfully');
});

// ==================== CALENDAR VIEW ====================

let currentCalendarDate = new Date();

function initCalendar() {
    const calendarView = document.getElementById('calendar-view');
    if (!calendarView) {
        console.log('Calendar view not found in DOM');
        return;
    }
    
    console.log('Initializing calendar...');
    renderCalendar();
    
    document.getElementById('calendar-prev-btn')?.addEventListener('click', () => {
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() - 1);
        renderCalendar();
    });
    
    document.getElementById('calendar-next-btn')?.addEventListener('click', () => {
        currentCalendarDate.setMonth(currentCalendarDate.getMonth() + 1);
        renderCalendar();
    });
    
    document.getElementById('calendar-today-btn')?.addEventListener('click', () => {
        currentCalendarDate = new Date();
        renderCalendar();
    });
    
    document.getElementById('calendar-create-btn')?.addEventListener('click', openCreateTaskModal);
}

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    if (!grid) return;
    
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
    
    const monthYearEl = document.getElementById('calendar-month-year');
    if (monthYearEl) monthYearEl.textContent = `${monthNames[month]} ${year}`;
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    
    const tasksWithDates = allTasks.filter(t => t.estimatedTime && !t.archived);
    
    grid.innerHTML = '';
    
    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        grid.appendChild(createCalendarCell(day, true, false, []));
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isToday = isCurrentMonth && today.getDate() === day;
        
        const dayTasks = tasksWithDates.filter(t => {
            const taskDate = new Date(t.estimatedTime);
            return taskDate.getFullYear() === year && 
                   taskDate.getMonth() === month && 
                   taskDate.getDate() === day;
        });
        
        grid.appendChild(createCalendarCell(day, false, isToday, dayTasks, dateStr));
    }
    
    // Fill remaining cells
    const totalCells = grid.children.length;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (let day = 1; day <= remainingCells; day++) {
        grid.appendChild(createCalendarCell(day, true, false, []));
    }
}

function createCalendarCell(day, isOtherMonth, isToday, tasks, dateStr = null) {
    const cell = document.createElement('div');
    cell.className = 'min-h-[100px] p-2 border-b border-r';
    cell.style.borderColor = '#DFE1E6';
    cell.style.background = isOtherMonth ? '#FAFBFC' : '#FFFFFF';
    
    // Day number
    const dayDiv = document.createElement('div');
    dayDiv.className = 'mb-1';
    
    if (isToday) {
        dayDiv.innerHTML = `<span class="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-bold text-white" style="background: #0052CC;">${day}</span>`;
    } else {
        dayDiv.innerHTML = `<span class="text-sm ${isOtherMonth ? 'text-gray-400' : 'text-gray-700'}">${day}</span>`;
    }
    cell.appendChild(dayDiv);
    
    // Tasks
    if (tasks && tasks.length > 0) {
        tasks.slice(0, 3).forEach(task => {
            const taskEl = document.createElement('div');
            taskEl.className = 'text-xs px-1 py-0.5 mb-1 rounded truncate cursor-pointer';
            
            const now = new Date();
            const dueDate = new Date(task.estimatedTime);
            const isOverdue = dueDate < now && task.status !== 'done';
            const isDone = task.status === 'done';
            
            if (isDone) {
                taskEl.style.cssText = 'background: #E3FCEF; color: #00875A;';
            } else if (isOverdue) {
                taskEl.style.cssText = 'background: #FFEBE6; color: #DE350B;';
            } else {
                taskEl.style.cssText = 'background: #DEEBFF; color: #0052CC;';
            }
            
            taskEl.textContent = task.title;
            taskEl.onclick = (e) => {
                e.stopPropagation();
                openEditTaskModal(task.id);
            };
            cell.appendChild(taskEl);
        });
        
        if (tasks.length > 3) {
            const moreEl = document.createElement('div');
            moreEl.className = 'text-xs text-gray-500 cursor-pointer hover:underline';
            moreEl.textContent = `+${tasks.length - 3} more`;
            cell.appendChild(moreEl);
        }
    }
    
    // Double-click to create task
    if (dateStr && !isOtherMonth) {
        cell.ondblclick = () => {
            openCreateTaskModal();
            setTimeout(() => {
                const input = document.getElementById('task-estimated-time-input');
                if (input) input.value = dateStr + 'T12:00';
            }, 100);
        };
    }
    
    return cell;
}