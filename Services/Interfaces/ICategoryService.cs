using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;

namespace Task_Board_Project.Services.Interfaces;

public interface ICategoryService
{
    Task<IEnumerable<Category>> GetAllCategoriesAsync();
    Task<Category?> GetCategoryByIdAsync(int id);
    Task<Category> CreateCategoryAsync(CategoryViewModel model);
    Task<Category?> UpdateCategoryAsync(CategoryViewModel model);
    Task<bool> DeleteCategoryAsync(int id);
    Task<int> GetTaskCountByCategoryAsync(int categoryId);
}