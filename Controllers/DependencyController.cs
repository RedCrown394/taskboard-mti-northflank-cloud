using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class DependencyController : ControllerBase
{
    private readonly IDependencyService _dependencyService;

    public DependencyController(IDependencyService dependencyService)
    {
        _dependencyService = dependencyService;
    }

    // GET: api/Dependency/task/5
    [HttpGet("task/{taskId}")]
    public async Task<IActionResult> GetByTaskId(int taskId)
    {
        var tasks = await _dependencyService.GetDependsOnTasksAsync(taskId);
        return Ok(tasks.Select(t => new
        {
            t.Id,
            t.Title,
            t.Status,
            t.Priority
        }));
    }

    // POST: api/Dependency
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] DependencyViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        try
        {
            var dependency = await _dependencyService.CreateDependencyAsync(model);
            return Ok(new { success = true, id = dependency.Id });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // DELETE: api/Dependency
    [HttpDelete]
    public async Task<IActionResult> Delete([FromQuery] int dependentTaskId, [FromQuery] int dependsOnTaskId)
    {
        var result = await _dependencyService.DeleteDependencyAsync(dependentTaskId, dependsOnTaskId);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }

    // PUT: api/Dependency/task/5
    [HttpPut("task/{taskId}")]
    public async Task<IActionResult> SetDependencies(int taskId, [FromBody] List<int> dependsOnTaskIds)
    {
        var result = await _dependencyService.SetDependenciesAsync(taskId, dependsOnTaskIds ?? new List<int>());
        return Ok(new { success = result });
    }

    // GET: api/Dependency/check-circular
    [HttpGet("check-circular")]
    public async Task<IActionResult> CheckCircular([FromQuery] int dependentTaskId, [FromQuery] int dependsOnTaskId)
    {
        var hasCircular = await _dependencyService.HasCircularDependency(dependentTaskId, dependsOnTaskId);
        return Ok(new { hasCircularDependency = hasCircular });
    }
}