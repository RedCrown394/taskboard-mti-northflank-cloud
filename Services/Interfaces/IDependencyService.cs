using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;

namespace Task_Board_Project.Services.Interfaces;

public interface IDependencyService
{
    Task<IEnumerable<Dependency>> GetDependenciesByTaskIdAsync(int taskId);
    Task<IEnumerable<TaskItem>> GetDependsOnTasksAsync(int taskId);
    Task<Dependency> CreateDependencyAsync(DependencyViewModel model);
    Task<bool> DeleteDependencyAsync(int dependentTaskId, int dependsOnTaskId);
    Task<bool> SetDependenciesAsync(int taskId, List<int> dependsOnTaskIds);
    Task<bool> HasCircularDependency(int dependentTaskId, int dependsOnTaskId);
}