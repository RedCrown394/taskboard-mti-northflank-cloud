using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models.ViewModels;

public class DependencyViewModel
{
    [Required]
    public int DependentTaskId { get; set; }

    [Required]
    public int DependsOnTaskId { get; set; }
}