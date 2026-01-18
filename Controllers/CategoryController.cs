using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class CategoryController : ControllerBase
{
    private readonly ICategoryService _categoryService;

    public CategoryController(ICategoryService categoryService)
    {
        _categoryService = categoryService;
    }

    // GET: api/Category
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var categories = await _categoryService.GetAllCategoriesAsync();
        return Ok(categories.Select(c => new
        {
            c.Id,
            c.Name,
            c.Color,
            TaskCount = c.Tasks.Count(t => !t.Archived)
        }));
    }

    // GET: api/Category/5
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var category = await _categoryService.GetCategoryByIdAsync(id);
        if (category == null)
            return NotFound();

        return Ok(new
        {
            category.Id,
            category.Name,
            category.Color,
            TaskCount = category.Tasks.Count(t => !t.Archived)
        });
    }

    // POST: api/Category
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CategoryViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        var category = await _categoryService.CreateCategoryAsync(model);
        return Ok(new { success = true, id = category.Id });
    }

    // PUT: api/Category/5
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] CategoryViewModel model)
    {
        if (!ModelState.IsValid)
            return BadRequest(ModelState);

        model.Id = id;
        var category = await _categoryService.UpdateCategoryAsync(model);
        if (category == null)
            return NotFound();

        return Ok(new { success = true });
    }

    // DELETE: api/Category/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var result = await _categoryService.DeleteCategoryAsync(id);
        if (!result)
            return NotFound();

        return Ok(new { success = true });
    }
}