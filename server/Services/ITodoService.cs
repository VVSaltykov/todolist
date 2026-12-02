using TodoApi.Dtos;
using TodoApi.Models;

namespace TodoApi.Services;

public interface ITodoService
{
    Task<IReadOnlyList<TodoItem>> GetAllAsync(CancellationToken ct = default);

    Task<TodoItem> CreateAsync(CreateTodoRequest request, CancellationToken ct = default);

    Task<TodoItem?> UpdateAsync(int id, UpdateTodoRequest request, CancellationToken ct = default);

    Task<bool> DeleteAsync(int id, CancellationToken ct = default);
}
