using Microsoft.EntityFrameworkCore;
using TodoApi.Data;
using TodoApi.Dtos;
using TodoApi.Models;

namespace TodoApi.Services;

public class TodoService(TodoDbContext db) : ITodoService
{
    // Сначала невыполненные, внутри — по приоритету, затем по дедлайну.
    // Сортировка в памяти: Priority хранится строкой, поэтому ORDER BY в SQL
    // сортировал бы по алфавиту ("High" < "Low" < "Medium"), а не по важности.
    public async Task<IReadOnlyList<TodoItem>> GetAllAsync(CancellationToken ct = default)
    {
        var items = await db.Todos.AsNoTracking().ToListAsync(ct);
        return items
            .OrderBy(t => t.IsCompleted)
            .ThenByDescending(t => t.Priority)
            .ThenBy(t => t.DueDate ?? DateOnly.MaxValue)
            .ThenBy(t => t.Id)
            .ToList();
    }

    public async Task<TodoItem> CreateAsync(CreateTodoRequest request, CancellationToken ct = default)
    {
        var todo = new TodoItem
        {
            Title = request.Title.Trim(),
            Priority = request.Priority ?? Priority.Medium,
            DueDate = request.DueDate,
        };

        db.Todos.Add(todo);
        await db.SaveChangesAsync(ct);
        return todo;
    }

    public async Task<TodoItem?> UpdateAsync(int id, UpdateTodoRequest request, CancellationToken ct = default)
    {
        var todo = await db.Todos.FindAsync([id], ct);
        if (todo is null)
            return null;

        if (request.Title is not null && !string.IsNullOrWhiteSpace(request.Title))
            todo.Title = request.Title.Trim();
        if (request.IsCompleted.HasValue)
            todo.IsCompleted = request.IsCompleted.Value;
        if (request.Priority.HasValue)
            todo.Priority = request.Priority.Value;
        if (request.DueDate.HasValue)
            todo.DueDate = request.DueDate;

        await db.SaveChangesAsync(ct);
        return todo;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var todo = await db.Todos.FindAsync([id], ct);
        if (todo is null)
            return false;

        db.Todos.Remove(todo);
        await db.SaveChangesAsync(ct);
        return true;
    }
}
