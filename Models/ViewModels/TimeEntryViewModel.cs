using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models.ViewModels;

public class TimeEntryViewModel
{
    public int Id { get; set; }

    [Required]
    public int TaskId { get; set; }

    [Required]
    [Range(0.1, 24, ErrorMessage = "Hours must be between 0.1 and 24")]
    public decimal Hours { get; set; }

    [Required]
    public DateTime Date { get; set; } = DateTime.Today;

    [MaxLength(500)]
    public string? Description { get; set; }
}