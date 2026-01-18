using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models;

public class TimeEntry
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int TaskId { get; set; }
    public TaskItem Task { get; set; } = null!;

    [Required]
    public decimal Hours { get; set; }

    public DateTime Date { get; set; } = DateTime.UtcNow;

    [MaxLength(500)]
    public string? Description { get; set; }

    [MaxLength(100)]
    public string Author { get; set; } = "User";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}