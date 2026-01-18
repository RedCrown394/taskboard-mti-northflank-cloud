using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models.ViewModels;

public class BulkMoveViewModel
{
    [Required]
    public List<int> TaskIds { get; set; } = new();

    [Required]
    public string NewStatus { get; set; } = string.Empty;
}