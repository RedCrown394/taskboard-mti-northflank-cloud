using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class CommentController : ControllerBase
{
    private readonly ICommentService _commentService;

    public CommentController(ICommentService commentService)
    {
        _commentService = commentService;
    }

    // GET: api/Comment/task/5
    [HttpGet("task/{taskId}")]
    public async Task<IActionResult> GetByTaskId(int taskId)
    {
        var comments = await _commentService.GetCommentsByTaskIdAsync(taskId);
        return Ok(comments.Select(c => new
        {
            c.Id,
            c.TaskId,
            c.Text,
            c.Author,
            c.ParentCommentId,
            c.CreatedAt,
            c.UpdatedAt,
            Replies = c.Replies.Select(r => new
            {
                r.Id,
                r.TaskId,
                r.Text,
                r.Author,
                r.ParentCommentId,
                r.CreatedAt,
                r.UpdatedAt
            })
        }));
    }

    // POST: api/Comment
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CommentViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var author = User.Identity?.Name ?? "User";
        var comment = await _commentService.CreateCommentAsync(model, author);

        return Ok(new
        {
            success = true,
            id = comment.Id,
            author = comment.Author,
            createdAt = comment.CreatedAt
        });
    }

    // PUT: api/Comment/5
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] CommentUpdateModel model)
    {
        if (string.IsNullOrWhiteSpace(model.Text))
            return BadRequest(new { message = "Comment text is required" });

        var comment = await _commentService.UpdateCommentAsync(id, model.Text);
        if (comment == null)
            return NotFound();

        return Ok(new { success = true, updatedAt = comment.UpdatedAt });
    }

    // DELETE: api/Comment/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _commentService.DeleteCommentAsync(id);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }
}

public class CommentUpdateModel
{
    public string Text { get; set; } = string.Empty;
}