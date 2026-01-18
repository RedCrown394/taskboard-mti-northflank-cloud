using Microsoft.EntityFrameworkCore;
using Task_Board_Project.Models;

namespace Task_Board_Project.Data;

public class TaskBoardDbContext : DbContext
{
    public TaskBoardDbContext(DbContextOptions<TaskBoardDbContext> options)
        : base(options)
    {
    }

    public DbSet<TaskItem> Tasks { get; set; }
    public DbSet<Category> Categories { get; set; }
    public DbSet<Comment> Comments { get; set; }
    public DbSet<Dependency> Dependencies { get; set; }
    public DbSet<TimeEntry> TimeEntries { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Decimal precision for Hours
        modelBuilder.Entity<TimeEntry>()
            .Property(t => t.Hours)
            .HasPrecision(10, 2);

        // Category - Task: SetNull when category deleted
        modelBuilder.Entity<TaskItem>()
            .HasOne(t => t.Category)
            .WithMany(c => c.Tasks)
            .HasForeignKey(t => t.CategoryId)
            .OnDelete(DeleteBehavior.SetNull);

        // Comment - Task: Cascade delete comments when task deleted
        modelBuilder.Entity<Comment>()
            .HasOne(c => c.Task)
            .WithMany(t => t.Comments)
            .HasForeignKey(c => c.TaskId)
            .OnDelete(DeleteBehavior.Cascade);

        // Comment replies: Cascade delete replies when parent deleted
        modelBuilder.Entity<Comment>()
            .HasOne(c => c.ParentComment)
            .WithMany(c => c.Replies)
            .HasForeignKey(c => c.ParentCommentId)
            .OnDelete(DeleteBehavior.NoAction);

        // TimeEntry - Task: Cascade delete time entries when task deleted
        modelBuilder.Entity<TimeEntry>()
            .HasOne(te => te.Task)
            .WithMany(t => t.TimeEntries)
            .HasForeignKey(te => te.TaskId)
            .OnDelete(DeleteBehavior.Cascade);

        // Dependency - DependentTask: Cascade when task deleted
        modelBuilder.Entity<Dependency>()
            .HasOne(d => d.DependentTask)
            .WithMany(t => t.DependsOn)
            .HasForeignKey(d => d.DependentTaskId)
            .OnDelete(DeleteBehavior.Cascade);

        // Dependency - DependsOnTask: NoAction to avoid multiple cascade paths
        modelBuilder.Entity<Dependency>()
            .HasOne(d => d.DependsOnTask)
            .WithMany(t => t.DependentOf)
            .HasForeignKey(d => d.DependsOnTaskId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}