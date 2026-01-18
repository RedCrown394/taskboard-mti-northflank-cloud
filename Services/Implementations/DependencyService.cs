using Microsoft.EntityFrameworkCore;
using Task_Board_Project.Data;
using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Services.Implementations;

public class DependencyService : IDependencyService
{
    private readonly TaskBoardDbContext _context;

    public DependencyService(TaskBoardDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Dependency>> GetDependenciesByTaskIdAsync(int taskId)
    {
        return await _context.Dependencies
            .Include(d => d.DependsOnTask)
            .Where(d => d.DependentTaskId == taskId)
            .ToListAsync();
    }

    public async Task<IEnumerable<TaskItem>> GetDependsOnTasksAsync(int taskId)
    {
        var dependencyIds = await _context.Dependencies
            .Where(d => d.DependentTaskId == taskId)
            .Select(d => d.DependsOnTaskId)
            .ToListAsync();

        return await _context.Tasks
            .Where(t => dependencyIds.Contains(t.Id))
            .ToListAsync();
    }

    public async Task<Dependency> CreateDependencyAsync(DependencyViewModel model)
    {
        // Check for circular dependency
        if (await HasCircularDependency(model.DependentTaskId, model.DependsOnTaskId))
        {
            throw new InvalidOperationException("Cannot create circular dependency");
        }

        var dependency = new Dependency
        {
            DependentTaskId = model.DependentTaskId,
            DependsOnTaskId = model.DependsOnTaskId,
            CreatedAt = DateTime.UtcNow
        };

        _context.Dependencies.Add(dependency);
        await _context.SaveChangesAsync();

        return dependency;
    }

    public async Task<bool> DeleteDependencyAsync(int dependentTaskId, int dependsOnTaskId)
    {
        var dependency = await _context.Dependencies
            .FirstOrDefaultAsync(d => d.DependentTaskId == dependentTaskId && d.DependsOnTaskId == dependsOnTaskId);

        if (dependency == null) return false;

        _context.Dependencies.Remove(dependency);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> SetDependenciesAsync(int taskId, List<int> dependsOnTaskIds)
    {
        // Remove existing dependencies
        var existingDeps = await _context.Dependencies
            .Where(d => d.DependentTaskId == taskId)
            .ToListAsync();

        _context.Dependencies.RemoveRange(existingDeps);

        // Add new dependencies
        foreach (var depId in dependsOnTaskIds)
        {
            if (!await HasCircularDependency(taskId, depId))
            {
                _context.Dependencies.Add(new Dependency
                {
                    DependentTaskId = taskId,
                    DependsOnTaskId = depId,
                    CreatedAt = DateTime.UtcNow
                });
            }
        }

        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> HasCircularDependency(int dependentTaskId, int dependsOnTaskId)
    {
        // If the task depends on itself
        if (dependentTaskId == dependsOnTaskId) return true;

        // Check if dependsOnTask depends on dependentTask (directly or indirectly)
        var visited = new HashSet<int>();
        var queue = new Queue<int>();
        queue.Enqueue(dependsOnTaskId);

        while (queue.Count > 0)
        {
            var currentId = queue.Dequeue();
            if (currentId == dependentTaskId) return true;

            if (visited.Contains(currentId)) continue;
            visited.Add(currentId);

            var dependencies = await _context.Dependencies
                .Where(d => d.DependentTaskId == currentId)
                .Select(d => d.DependsOnTaskId)
                .ToListAsync();

            foreach (var depId in dependencies)
            {
                queue.Enqueue(depId);
            }
        }

        return false;
    }
}