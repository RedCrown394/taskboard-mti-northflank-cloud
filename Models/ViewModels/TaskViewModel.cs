using System.ComponentModel.DataAnnotations;
using System.Collections.Generic;

namespace Task_Board_Project.Models.ViewModels;

public class TaskViewModel
{
    public int Id { get; set; }

    [Required(ErrorMessage = "Title is required")]
    [MaxLength(500)]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    [Required]
    public string Status { get; set; } = "todo";

    [Required]
    public string Priority { get; set; } = "medium";

    public int? CategoryId { get; set; }

    public DateTime? EstimatedTime { get; set; }

    public bool Archived { get; set; }

    // Subtasks as JSON string
    public string? Subtasks { get; set; }

    // For dependencies
    public List<int>? DependsOnTaskIds { get; set; }
}