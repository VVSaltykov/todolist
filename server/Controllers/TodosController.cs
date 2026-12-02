using Microsoft.AspNetCore.Mvc;
using TodoApi.Dtos;
using TodoApi.Models;
using TodoApi.Services;

namespace TodoApi.Controllers;

[ApiController]
[Route("api/todos")]
public class TodosController(ITodoService todoService) : ControllerBase
{
    // GET /api/todos — список всех задач
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<TodoItem>>> GetAll(CancellationToken ct)
        => Ok(await todoService.GetAllAsync(ct));

    // POST /api/todos — создать задачу
    [HttpPost]
    public async Task<ActionResult<TodoItem>> Create(CreateTodoRequest request, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { error = "Название задачи не может быть пустым" });

        var created = await todoService.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = created.Id }, created);
    }

    // PATCH /api/todos/{id} — обновить задачу
    [HttpPatch("{id:int}")]
    public async Task<ActionResult<TodoItem>> Update(int id, UpdateTodoRequest request, CancellationToken ct)
    {
        var updated = await todoService.UpdateAsync(id, request, ct);
        return updated is null ? NotFound() : Ok(updated);
    }

    // DELETE /api/todos/{id} — удалить задачу
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
        => await todoService.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
