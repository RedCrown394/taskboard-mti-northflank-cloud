using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models;

public class TaskItem
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(500)]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Required]
    [MaxLength(50)]
    public string Status { get; set; } = "todo";

    [Required]
    [MaxLength(50)]
    public string Priority { get; set; } = "medium";

    public int? CategoryId { get; set; }
    public Category? Category { get; set; }

    // Subtasks stored as JSON string: [{"text":"subtask1","completed":false}]
    public string? Subtasks { get; set; }

    public DateTime? EstimatedTime { get; set; }

    public bool Archived { get; set; } = false;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<Comment> Comments { get; set; } = new List<Comment>();
    public ICollection<TimeEntry> TimeEntries { get; set; } = new List<TimeEntry>();
    public ICollection<Dependency> DependsOn { get; set; } = new List<Dependency>();
    public ICollection<Dependency> DependentOf { get; set; } = new List<Dependency>();
}