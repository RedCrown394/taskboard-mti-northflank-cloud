using Microsoft.EntityFrameworkCore;
using Task_Board_Project.Data;
using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Services.Implementations;

public class CategoryService : ICategoryService
{
    private readonly TaskBoardDbContext _context;

    public CategoryService(TaskBoardDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<Category>> GetAllCategoriesAsync()
    {
        return await _context.Categories
            .Include(c => c.Tasks.Where(t => !t.Archived))
            .OrderBy(c => c.Name)
            .ToListAsync();
    }

    public async Task<Category?> GetCategoryByIdAsync(int id)
    {
        return await _context.Categories
            .Include(c => c.Tasks)
            .FirstOrDefaultAsync(c => c.Id == id);
    }

    public async Task<Category> CreateCategoryAsync(CategoryViewModel model)
    {
        var category = new Category
        {
            Name = model.Name,
            Color = model.Color,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return category;
    }

    public async Task<Category?> UpdateCategoryAsync(CategoryViewModel model)
    {
        var category = await _context.Categories.FindAsync(model.Id);
        if (category == null) return null;

        category.Name = model.Name;
        category.Color = model.Color;
        category.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        return category;
    }

    public async Task<bool> DeleteCategoryAsync(int id)
    {
        var category = await _context.Categories.FindAsync(id);
        if (category == null) return false;

        _context.Categories.Remove(category);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<int> GetTaskCountByCategoryAsync(int categoryId)
    {
        return await _context.Tasks
            .Where(t => t.CategoryId == categoryId && !t.Archived)
            .CountAsync();
    }
}