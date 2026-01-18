using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models.ViewModels;

public class CommentViewModel
{
    public int Id { get; set; }

    [Required]
    public int TaskId { get; set; }

    [Required(ErrorMessage = "Comment text is required")]
    public string Text { get; set; } = string.Empty;

    public int? ParentCommentId { get; set; }
}