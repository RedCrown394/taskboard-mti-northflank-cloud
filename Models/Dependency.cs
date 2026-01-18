using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models;

public class Dependency
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int DependentTaskId { get; set; }
    public TaskItem DependentTask { get; set; } = null!;

    [Required]
    public int DependsOnTaskId { get; set; }
    public TaskItem DependsOnTask { get; set; } = null!;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}