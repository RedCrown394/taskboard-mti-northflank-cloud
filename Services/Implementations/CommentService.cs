using Microsoft.EntityFrameworkCore;
using Task_Board_Project.Data;
using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Services.Implementations;

public class CommentService : ICommentService
{
    private readonly TaskBoardDbContext _context;

    public CommentService(TaskBoardDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Comment>> GetCommentsByTaskIdAsync(int taskId)
    {
        return await _context.Comments
            .Include(c => c.Replies.OrderBy(r => r.CreatedAt))
            .Where(c => c.TaskId == taskId && c.ParentCommentId == null)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();
    }

    public async Task<Comment?> GetCommentByIdAsync(int id)
    {
        return await _context.Comments
            .Include(c => c.Replies)
            .FirstOrDefaultAsync(c => c.Id == id);
    }

    public async Task<Comment> CreateCommentAsync(CommentViewModel model, string author)
    {
        var comment = new Comment
        {
            TaskId = model.TaskId,
            Text = model.Text,
            Author = author,
            ParentCommentId = model.ParentCommentId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        return comment;
    }

    public async Task<Comment?> UpdateCommentAsync(int id, string newText)
    {
        var comment = await _context.Comments.FindAsync(id);
        if (comment == null) return null;

        comment.Text = newText;
        comment.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return comment;
    }

    public async Task<bool> DeleteCommentAsync(int id)
    {
        var comment = await _context.Comments
            .Include(c => c.Replies)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (comment == null) return false;

        // Delete all replies first
        if (comment.Replies.Any())
        {
            _context.Comments.RemoveRange(comment.Replies);
        }

        _context.Comments.Remove(comment);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<int> GetCommentCountByTaskIdAsync(int taskId)
    {
        return await _context.Comments
            .Where(c => c.TaskId == taskId)
            .CountAsync();
    }
}