using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using Task_Board_Project.Data;
using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Services.Implementations;

public class TaskService : ITaskService
{
    private readonly TaskBoardDbContext _context;
    private readonly IDependencyService _dependencyService;

    public TaskService(TaskBoardDbContext context, IDependencyService dependencyService)
    {
        _context = context;
        _dependencyService = dependencyService;
    }

    public async Task<IEnumerable<TaskItem>> GetAllTasksAsync()
    {
        return await _context.Tasks
            .Include(t => t.Category)
            .Include(t => t.Comments)
            .Include(t => t.TimeEntries)
            .Include(t => t.DependsOn)
                .ThenInclude(d => d.DependsOnTask)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();
    }

    public async Task<IEnumerable<TaskItem>> GetFilteredTasksAsync(string? search, int? categoryId, string? priority)
    {
        var query = _context.Tasks
            .Include(t => t.Category)
            .Include(t => t.Comments)
            .Include(t => t.TimeEntries)
            .Where(t => !t.Archived)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            search = search.ToLower();
            query = query.Where(t =>
                t.Title.ToLower().Contains(search) ||
                (t.Description != null && t.Description.ToLower().Contains(search)));
        }

        if (categoryId.HasValue)
        {
            query = query.Where(t => t.CategoryId == categoryId.Value);
        }

        if (!string.IsNullOrWhiteSpace(priority))
        {
            query = query.Where(t => t.Priority == priority);
        }

        return await query.OrderByDescending(t => t.CreatedAt).ToListAsync();
    }

    public async Task<TaskItem?> GetTaskByIdAsync(int id)
    {
        return await _context.Tasks
            .Include(t => t.Category)
            .Include(t => t.Comments.OrderByDescending(c => c.CreatedAt))
                .ThenInclude(c => c.Replies)
            .Include(t => t.TimeEntries.OrderByDescending(te => te.Date))
            .Include(t => t.DependsOn)
                .ThenInclude(d => d.DependsOnTask)
            .FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task<TaskItem> CreateTaskAsync(TaskViewModel model, string username)
    {
        var task = new TaskItem
        {
            Title = model.Title,
            Description = model.Description,
            Status = model.Status,
            Priority = model.Priority,
            CategoryId = model.CategoryId,
            EstimatedTime = model.EstimatedTime,
            Subtasks = model.Subtasks,
            Archived = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Tasks.Add(task);
        await _context.SaveChangesAsync();

        // Handle dependencies
        if (model.DependsOnTaskIds != null && model.DependsOnTaskIds.Any())
        {
            await _dependencyService.SetDependenciesAsync(task.Id, model.DependsOnTaskIds);
        }

        return task;
    }

    public async Task<TaskItem?> UpdateTaskAsync(TaskViewModel model)
    {
        var task = await _context.Tasks.FindAsync(model.Id);
        if (task == null) return null;

        task.Title = model.Title;
        task.Description = model.Description;
        task.Status = model.Status;
        task.Priority = model.Priority;
        task.CategoryId = model.CategoryId;
        task.EstimatedTime = model.EstimatedTime;
        task.Subtasks = model.Subtasks;
        task.Archived = model.Archived;
        task.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        // Handle dependencies
        if (model.DependsOnTaskIds != null)
        {
            await _dependencyService.SetDependenciesAsync(task.Id, model.DependsOnTaskIds);
        }

        return task;
    }

    public async Task<bool> DeleteTaskAsync(int id)
    {
        // 1. Delete dependencies where this task depends on others
        var dependsOn = await _context.Dependencies
            .Where(d => d.DependentTaskId == id)
            .ToListAsync();
        
        if (dependsOn.Any())
        {
            _context.Dependencies.RemoveRange(dependsOn);
        }

        // 2. Delete dependencies where other tasks depend on this task
        var dependentOf = await _context.Dependencies
            .Where(d => d.DependsOnTaskId == id)
            .ToListAsync();
        
        if (dependentOf.Any())
        {
            _context.Dependencies.RemoveRange(dependentOf);
        }

        // 3. Save dependency deletions
        await _context.SaveChangesAsync();

        // 4. Get and delete the task (cascade handles Comments and TimeEntries)
        var task = await _context.Tasks.FindAsync(id);
        if (task == null) return false;

        _context.Tasks.Remove(task);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> MoveTaskAsync(int id, string newStatus)
    {
        var task = await _context.Tasks.FindAsync(id);
        if (task == null) return false;

        task.Status = newStatus;
        task.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> BulkMoveTasksAsync(List<int> taskIds, string newStatus)
    {
        var tasks = await _context.Tasks
            .Where(t => taskIds.Contains(t.Id))
            .ToListAsync();

        if (!tasks.Any()) return false;

        foreach (var task in tasks)
        {
            task.Status = newStatus;
            task.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ArchiveTaskAsync(int id)
    {
        var task = await _context.Tasks.FindAsync(id);
        if (task == null) return false;

        task.Archived = true;
        task.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RestoreTaskAsync(int id)
    {
        var task = await _context.Tasks.FindAsync(id);
        if (task == null) return false;

        task.Archived = false;
        task.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<IEnumerable<TaskItem>> GetArchivedTasksAsync()
    {
        return await _context.Tasks
            .Include(t => t.Category)
            .Where(t => t.Archived)
            .OrderByDescending(t => t.UpdatedAt)
            .ToListAsync();
    }

    public async Task<TaskItem?> DuplicateTaskAsync(int id)
    {
        var original = await _context.Tasks
            .Include(t => t.DependsOn)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (original == null) return null;

        var duplicate = new TaskItem
        {
            Title = $"{original.Title} (Copy)",
            Description = original.Description,
            Status = "todo",
            Priority = original.Priority,
            CategoryId = original.CategoryId,
            EstimatedTime = original.EstimatedTime,
            Subtasks = original.Subtasks,
            Archived = false,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Tasks.Add(duplicate);
        await _context.SaveChangesAsync();

        return duplicate;
    }

    public async Task<int> MoveOverdueTasksToBacklogAsync()
    {
        var now = DateTime.UtcNow;
        var overdueTasks = await _context.Tasks
            .Where(t => !t.Archived &&
                        t.Status != "done" &&
                        t.Status != "backlog" &&
                        t.EstimatedTime.HasValue &&
                        t.EstimatedTime.Value < now)
            .ToListAsync();

        foreach (var task in overdueTasks)
        {
            task.Status = "backlog";
            task.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return overdueTasks.Count;
    }

    public async Task<string> ExportTasksAsJsonAsync()
    {
        var tasks = await _context.Tasks
            .Include(t => t.Category)
            .Include(t => t.Comments)
            .Include(t => t.TimeEntries)
            .Where(t => !t.Archived)
            .ToListAsync();

        var categories = await _context.Categories.ToListAsync();

        var exportData = new
        {
            ExportDate = DateTime.UtcNow,
            Tasks = tasks.Select(t => new
            {
                t.Id,
                t.Title,
                t.Description,
                t.Status,
                t.Priority,
                Category = t.Category?.Name,
                t.Subtasks,
                t.EstimatedTime,
                t.CreatedAt,
                t.UpdatedAt,
                CommentCount = t.Comments.Count,
                TotalHours = t.TimeEntries.Sum(te => te.Hours)
            }),
            Categories = categories.Select(c => new
            {
                c.Id,
                c.Name,
                c.Color
            })
        };

        return JsonSerializer.Serialize(exportData, new JsonSerializerOptions { WriteIndented = true });
    }

    public async Task<string> ExportTasksAsCsvAsync()
    {
        var tasks = await _context.Tasks
            .Include(t => t.Category)
            .Include(t => t.TimeEntries)
            .Where(t => !t.Archived)
            .ToListAsync();

        var csv = new System.Text.StringBuilder();
        csv.AppendLine("Id,Title,Description,Status,Priority,Category,EstimatedTime,TotalHours,CreatedAt,UpdatedAt");

        foreach (var task in tasks)
        {
            var description = task.Description?.Replace("\"", "\"\"") ?? "";
            var categoryName = task.Category?.Name ?? "";
            var totalHours = task.TimeEntries.Sum(te => te.Hours);

            csv.AppendLine($"{task.Id},\"{task.Title}\",\"{description}\",{task.Status},{task.Priority},\"{categoryName}\",{task.EstimatedTime?.ToString("yyyy-MM-dd") ?? ""},{totalHours},{task.CreatedAt:yyyy-MM-dd},{task.UpdatedAt:yyyy-MM-dd}");
        }

        return csv.ToString();
    }

    public async Task<bool> BulkDeleteTasksAsync(List<int> taskIds)
    {
        // 1. Delete dependencies where these tasks DEPEND ON other tasks
        var dependsOnToRemove = await _context.Dependencies
            .Where(d => taskIds.Contains(d.DependentTaskId))
            .ToListAsync();
        
        if (dependsOnToRemove.Any())
        {
            _context.Dependencies.RemoveRange(dependsOnToRemove);
        }

        // 2. Delete dependencies where OTHER tasks depend on these tasks
        var dependentOfToRemove = await _context.Dependencies
            .Where(d => taskIds.Contains(d.DependsOnTaskId))
            .ToListAsync();
        
        if (dependentOfToRemove.Any())
        {
            _context.Dependencies.RemoveRange(dependentOfToRemove);
        }

        // 3. Save dependency deletions first
        await _context.SaveChangesAsync();

        // 4. Now get and delete the tasks
        var tasks = await _context.Tasks
            .Where(t => taskIds.Contains(t.Id))
            .ToListAsync();

        if (!tasks.Any()) return false;

        _context.Tasks.RemoveRange(tasks);
        await _context.SaveChangesAsync();
        return true;
    }
}