using System.Diagnostics;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Controllers;

[Authorize]
public class HomeController : Controller
{
    private readonly ILogger<HomeController> _logger;
    private readonly ITaskService _taskService;
    private readonly ICategoryService _categoryService;

    public HomeController(
        ILogger<HomeController> logger,
        ITaskService taskService,
        ICategoryService categoryService)
    {
        _logger = logger;
        _taskService = taskService;
        _categoryService = categoryService;
    }

    public async Task<IActionResult> Index(string? search, int? categoryId, string? priority)
    {
        // Check and move overdue tasks
        await _taskService.MoveOverdueTasksToBacklogAsync();

        var tasks = await _taskService.GetAllTasksAsync();
        var categories = await _categoryService.GetAllCategoriesAsync();

        var viewModel = new TaskBoardViewModel
        {
            Tasks = tasks.ToList(),
            Categories = categories.ToList(),
            SearchQuery = search,
            CategoryFilter = categoryId?.ToString(),
            PriorityFilter = priority
        };

        return View(viewModel);
    }

    [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
    public IActionResult Error()
    {
        return View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
    }
}
