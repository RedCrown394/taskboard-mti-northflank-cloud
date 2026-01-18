using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;

namespace Task_Board_Project.Services.Interfaces;

public interface ITimeEntryService
{
    Task<IEnumerable<TimeEntry>> GetTimeEntriesByTaskIdAsync(int taskId);
    Task<TimeEntry?> GetTimeEntryByIdAsync(int id);
    Task<TimeEntry> CreateTimeEntryAsync(TimeEntryViewModel model, string author);
    Task<bool> DeleteTimeEntryAsync(int id);
    Task<decimal> GetTotalHoursByTaskIdAsync(int taskId);
}