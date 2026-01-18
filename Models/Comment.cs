using System.ComponentModel.DataAnnotations;

namespace Task_Board_Project.Models;

public class Comment
{
    [Key]
    public int Id { get; set; }

    [Required]
    public int TaskId { get; set; }
    public TaskItem Task { get; set; } = null!;

    [Required]
    public string Text { get; set; } = string.Empty;

    [MaxLength(100)]
    public string Author { get; set; } = "User";

    public int? ParentCommentId { get; set; }
    public Comment? ParentComment { get; set; }

    public ICollection<Comment> Replies { get; set; } = new List<Comment>();

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}