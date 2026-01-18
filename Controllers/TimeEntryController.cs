using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class TimeEntryController : ControllerBase
{
    private readonly ITimeEntryService _timeEntryService;

    public TimeEntryController(ITimeEntryService timeEntryService)
    {
        _timeEntryService = timeEntryService;
    }

    // GET: api/TimeEntry/task/5
    [HttpGet("task/{taskId}")]
    public async Task<IActionResult> GetByTaskId(int taskId)
    {
        var entries = await _timeEntryService.GetTimeEntriesByTaskIdAsync(taskId);
        var totalHours = await _timeEntryService.GetTotalHoursByTaskIdAsync(taskId);

        return Ok(new
        {
            totalHours,
            entries = entries.Select(te => new
            {
                te.Id,
                te.TaskId,
                te.Hours,
                te.Date,
                te.Description,
                te.Author,
                te.CreatedAt
            })
        });
    }

    // POST: api/TimeEntry
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] TimeEntryViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var author = User.Identity?.Name ?? "User";
        var entry = await _timeEntryService.CreateTimeEntryAsync(model, author);

        return Ok(new
        {
            success = true,
            id = entry.Id,
            author = entry.Author,
            createdAt = entry.CreatedAt
        });
    }

    // DELETE: api/TimeEntry/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _timeEntryService.DeleteTimeEntryAsync(id);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }

    // GET: api/TimeEntry/task/5/total
    [HttpGet("task/{taskId}/total")]
    public async Task<IActionResult> GetTotalHours(int taskId)
    {
        var totalHours = await _timeEntryService.GetTotalHoursByTaskIdAsync(taskId);
        return Ok(new { taskId, totalHours });
    }
}