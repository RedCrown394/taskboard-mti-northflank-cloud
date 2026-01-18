using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;

namespace Task_Board_Project.Services.Interfaces;

public interface ITaskService
{
    // Task CRUD
    Task<IEnumerable<TaskItem>> GetAllTasksAsync();
    Task<IEnumerable<TaskItem>> GetFilteredTasksAsync(string? search, int? categoryId, string? priority);
    Task<TaskItem?> GetTaskByIdAsync(int id);
    Task<TaskItem> CreateTaskAsync(TaskViewModel model, string username);
    Task<TaskItem?> UpdateTaskAsync(TaskViewModel model);
    Task<bool> DeleteTaskAsync(int id);
    Task<bool> BulkDeleteTasksAsync(List<int> taskIds);
    
    // Status management
    Task<bool> MoveTaskAsync(int id, string newStatus);
    Task<bool> BulkMoveTasksAsync(List<int> taskIds, string newStatus);
    
    // Archive management
    Task<bool> ArchiveTaskAsync(int id);
    Task<bool> RestoreTaskAsync(int id);
    Task<IEnumerable<TaskItem>> GetArchivedTasksAsync();
    
    // Duplicate
    Task<TaskItem?> DuplicateTaskAsync(int id);
    
    // Overdue check
    Task<int> MoveOverdueTasksToBacklogAsync();
    
    // Export
    Task<string> ExportTasksAsJsonAsync();
    Task<string> ExportTasksAsCsvAsync();
}