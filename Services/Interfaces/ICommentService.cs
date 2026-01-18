using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;

namespace Task_Board_Project.Services.Interfaces;

public interface ICommentService
{
    Task<IEnumerable<Comment>> GetCommentsByTaskIdAsync(int taskId);
    Task<Comment?> GetCommentByIdAsync(int id);
    Task<Comment> CreateCommentAsync(CommentViewModel model, string author);
    Task<Comment?> UpdateCommentAsync(int id, string newText);
    Task<bool> DeleteCommentAsync(int id);
    Task<int> GetCommentCountByTaskIdAsync(int taskId);
}