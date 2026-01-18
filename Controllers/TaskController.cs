using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class TaskController : ControllerBase
{
    private readonly ITaskService _taskService;

    public TaskController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    // GET: api/Task
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var tasks = await _taskService.GetAllTasksAsync();
        return Ok(tasks.Select(t => new
        {
            t.Id,
            t.Title,
            t.Description,
            t.Status,
            t.Priority,
            t.CategoryId,
            CategoryName = t.Category?.Name,
            CategoryColor = t.Category?.Color,
            t.Subtasks,
            t.EstimatedTime,
            t.Archived,
            t.CreatedAt,
            t.UpdatedAt,
            CommentCount = t.Comments.Count,
            TotalHours = t.TimeEntries.Sum(te => te.Hours),
            DependsOn = t.DependsOn.Select(d => new { d.DependsOnTaskId, d.DependsOnTask.Title })
        }));
    }

    // GET: api/Task/filter
    [HttpGet("filter")]
    public async Task<IActionResult> GetFiltered([FromQuery] string? search, [FromQuery] int? categoryId, [FromQuery] string? priority)
    {
        var tasks = await _taskService.GetFilteredTasksAsync(search, categoryId, priority);
        return Ok(tasks.Select(t => new
        {
            t.Id,
            t.Title,
            t.Description,
            t.Status,
            t.Priority,
            t.CategoryId,
            CategoryName = t.Category?.Name,
            CategoryColor = t.Category?.Color,
            t.Subtasks,
            t.EstimatedTime,
            t.Archived,
            CommentCount = t.Comments.Count,
            TotalHours = t.TimeEntries.Sum(te => te.Hours)
        }));
    }

    // GET: api/Task/5
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var task = await _taskService.GetTaskByIdAsync(id);
        if (task == null)
            return NotFound();

        return Ok(new
        {
            task.Id,
            task.Title,
            task.Description,
            task.Status,
            task.Priority,
            task.CategoryId,
            CategoryName = task.Category?.Name,
            CategoryColor = task.Category?.Color,
            task.Subtasks,
            task.EstimatedTime,
            task.Archived,
            task.CreatedAt,
            task.UpdatedAt,
            Comments = task.Comments.Where(c => c.ParentCommentId == null).Select(c => new
            {
                c.Id,
                c.Text,
                c.Author,
                c.CreatedAt,
                c.UpdatedAt,
                Replies = c.Replies.Select(r => new
                {
                    r.Id,
                    r.Text,
                    r.Author,
                    r.CreatedAt,
                    r.UpdatedAt
                })
            }),
            TimeEntries = task.TimeEntries.Select(te => new
            {
                te.Id,
                te.Hours,
                te.Date,
                te.Description,
                te.Author,
                te.CreatedAt
            }),
            TotalHours = task.TimeEntries.Sum(te => te.Hours),
            DependsOn = task.DependsOn.Select(d => new
            {
                d.DependsOnTaskId,
                d.DependsOnTask.Title
            })
        });
    }

    // POST: api/Task
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] TaskViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var username = User.Identity?.Name ?? "User";
        var task = await _taskService.CreateTaskAsync(model, username);
        return Ok(new { success = true, id = task.Id });
    }

    // PUT: api/Task/5
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] TaskViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        model.Id = id;
        var task = await _taskService.UpdateTaskAsync(model);
        if (task == null)
            return NotFound();

        return Ok(new { success = true });
    }

    // DELETE: api/Task/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _taskService.DeleteTaskAsync(id);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }

    // PATCH: api/Task/5/move?status=done
    [HttpPatch("{id}/move")]
    public async Task<IActionResult> Move(int id, [FromQuery] string status)
    {
        if (string.IsNullOrWhiteSpace(status))
            return BadRequest(new { message = "Status is required" });

        var result = await _taskService.MoveTaskAsync(id, status);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }

    // POST: api/Task/bulk-move
    [HttpPost("bulk-move")]
    public async Task<IActionResult> BulkMove([FromBody] BulkMoveViewModel model)
    {
        if (!ModelState.IsValid || !model.TaskIds.Any())
            return BadRequest(new { message = "Invalid request" });

        var result = await _taskService.BulkMoveTasksAsync(model.TaskIds, model.NewStatus);
        if (!result)
            return BadRequest(new { message = "Failed to move tasks" });

        return Ok(new { success = true, count = model.TaskIds.Count });
    }

    // PATCH: api/Task/5/archive
    [HttpPatch("{id}/archive")]
    public async Task<IActionResult> Archive(int id)
    {
        var result = await _taskService.ArchiveTaskAsync(id);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }

    // PATCH: api/Task/5/restore
    [HttpPatch("{id}/restore")]
    public async Task<IActionResult> Restore(int id)
    {
        var result = await _taskService.RestoreTaskAsync(id);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }

    // GET: api/Task/archived
    [HttpGet("archived")]
    public async Task<IActionResult> GetArchived()
    {
        var tasks = await _taskService.GetArchivedTasksAsync();
        return Ok(tasks.Select(t => new
        {
            t.Id,
            t.Title,
            t.Description,
            t.Status,
            t.Priority,
            CategoryName = t.Category?.Name,
            t.UpdatedAt
        }));
    }

    // POST: api/Task/5/duplicate
    [HttpPost("{id}/duplicate")]
    public async Task<IActionResult> Duplicate(int id)
    {
        var task = await _taskService.DuplicateTaskAsync(id);
        if (task == null)
            return NotFound();

        return Ok(new { success = true, id = task.Id });
    }

    // POST: api/Task/check-overdue
    [HttpPost("check-overdue")]
    public async Task<IActionResult> CheckOverdue()
    {
        var count = await _taskService.MoveOverdueTasksToBacklogAsync();
        return Ok(new { success = true, movedCount = count });
    }

    // GET: api/Task/export/json
    [HttpGet("export/json")]
    public async Task<IActionResult> ExportJson()
    {
        var json = await _taskService.ExportTasksAsJsonAsync();
        return File(System.Text.Encoding.UTF8.GetBytes(json), "application/json", "tasks-export.json");
    }

    // GET: api/Task/export/csv
    [HttpGet("export/csv")]
    public async Task<IActionResult> ExportCsv()
    {
        var csv = await _taskService.ExportTasksAsCsvAsync();
        return File(System.Text.Encoding.UTF8.GetBytes(csv), "text/csv", "tasks-export.csv");
    }

    // POST: api/Task/bulk-delete
    [HttpPost("bulk-delete")]
    public async Task<IActionResult> BulkDelete([FromBody] BulkMoveViewModel model)
    {
        if (model.TaskIds == null || !model.TaskIds.Any())
            return BadRequest(new { message = "No tasks specified" });

        var result = await _taskService.BulkDeleteTasksAsync(model.TaskIds);
        if (!result) 
            return NotFound();
        
        return Ok(new { success = true, count = model.TaskIds.Count });
    }
}