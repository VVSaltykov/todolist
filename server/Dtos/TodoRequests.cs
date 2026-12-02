using System.ComponentModel.DataAnnotations;
using TodoApi.Models;

namespace TodoApi.Dtos;

public record CreateTodoRequest(
    [Required, StringLength(500)] string Title,
    Priority? Priority,
    DateOnly? DueDate);

public record UpdateTodoRequest(
    string? Title,
    bool? IsCompleted,
    Priority? Priority,
    DateOnly? DueDate);
