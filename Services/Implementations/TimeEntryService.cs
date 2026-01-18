using Microsoft.EntityFrameworkCore;
using Task_Board_Project.Data;
using Task_Board_Project.Models;
using Task_Board_Project.Models.ViewModels;
using Task_Board_Project.Services.Interfaces;

namespace Task_Board_Project.Services.Implementations;

public class TimeEntryService : ITimeEntryService
{
    private readonly TaskBoardDbContext _context;

    public TimeEntryService(TaskBoardDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<TimeEntry>> GetTimeEntriesByTaskIdAsync(int taskId)
    {
        return await _context.TimeEntries
            .Where(te => te.TaskId == taskId)
            .OrderByDescending(te => te.Date)
            .ToListAsync();
    }

    public async Task<TimeEntry?> GetTimeEntryByIdAsync(int id)
    {
        return await _context.TimeEntries.FindAsync(id);
    }

    public async Task<TimeEntry> CreateTimeEntryAsync(TimeEntryViewModel model, string author)
    {
        var timeEntry = new TimeEntry
        {
            TaskId = model.TaskId,
            Hours = model.Hours,
            Date = model.Date,
            Description = model.Description,
            Author = author,
            CreatedAt = DateTime.UtcNow
        };

        _context.TimeEntries.Add(timeEntry);
        await _context.SaveChangesAsync();

        return timeEntry;
    }

    public async Task<bool> DeleteTimeEntryAsync(int id)
    {
        var timeEntry = await _context.TimeEntries.FindAsync(id);
        if (timeEntry == null) return false;

        _context.TimeEntries.Remove(timeEntry);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<decimal> GetTotalHoursByTaskIdAsync(int taskId)
    {
        return await _context.TimeEntries
            .Where(te => te.TaskId == taskId)
            .SumAsync(te => te.Hours);
    }
}