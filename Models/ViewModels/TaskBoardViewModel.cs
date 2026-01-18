namespace Task_Board_Project.Models.ViewModels;

public class TaskBoardViewModel
{
    public List<TaskItem> Tasks { get; set; } = new();
    public List<Category> Categories { get; set; } = new();

    // Filtered task lists
    public List<TaskItem> BacklogTasks => Tasks.Where(t => t.Status == "backlog" && !t.Archived).ToList();
    public List<TaskItem> TodoTasks => Tasks.Where(t => t.Status == "todo" && !t.Archived).ToList();
    public List<TaskItem> InProgressTasks => Tasks.Where(t => t.Status == "progress" && !t.Archived).ToList();
    public List<TaskItem> ReviewTasks => Tasks.Where(t => t.Status == "review" && !t.Archived).ToList();
    public List<TaskItem> DoneTasks => Tasks.Where(t => t.Status == "done" && !t.Archived).ToList();
    public List<TaskItem> ArchivedTasks => Tasks.Where(t => t.Archived).ToList();

    // Search and filter properties
    public string? SearchQuery { get; set; }
    public string? CategoryFilter { get; set; }
    public string? PriorityFilter { get; set; }
}