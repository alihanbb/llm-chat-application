using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using LlmChat.Data;
using LlmChat.Models;
using LlmChat.Services;

namespace LlmChat.Controllers;

[Route("api/[controller]")]
[ApiController]
public class ChatController : ControllerBase
{
    private readonly ChatDbContext _dbContext;
    private readonly OllamaService _ollamaService;

    public ChatController(ChatDbContext dbContext, OllamaService ollamaService)
    {
        _dbContext = dbContext;
        _ollamaService = ollamaService;
    }

    [HttpGet("models")]
    public async Task<IActionResult> GetModels()
    {
        var models = await _ollamaService.GetModelsAsync();
        return Ok(models);
    }

    [HttpGet("conversations")]
    public async Task<IActionResult> GetConversations()
    {
        var conversations = await _dbContext.Conversations
            .OrderByDescending(c => c.UpdatedAt)
            .Select(c => new { c.Id, c.Title, c.Model, c.CreatedAt, c.UpdatedAt })
            .ToListAsync();
        return Ok(conversations);
    }

    [HttpPost("conversations")]
    public async Task<IActionResult> CreateConversation([FromBody] CreateConversationRequest request)
    {
        var conversation = new Conversation
        {
            Title = request.Title ?? "Yeni Sohbet",
            Model = request.Model ?? "deepseek-r1:7b"
        };
        _dbContext.Conversations.Add(conversation);
        await _dbContext.SaveChangesAsync();
        return Ok(new { conversation.Id, conversation.Title, conversation.Model });
    }

    [HttpDelete("conversations/{id}")]
    public async Task<IActionResult> DeleteConversation(int id)
    {
        var conversation = await _dbContext.Conversations.FindAsync(id);
        if (conversation == null) return NotFound();
        
        _dbContext.Conversations.Remove(conversation);
        await _dbContext.SaveChangesAsync();
        return Ok();
    }

    [HttpGet("conversations/{id}/messages")]
    public async Task<IActionResult> GetMessages(int id)
    {
        var messages = await _dbContext.Messages
            .Where(m => m.ConversationId == id)
            .OrderBy(m => m.Timestamp)
            .Select(m => new { m.Id, m.Role, m.Content, m.Timestamp })
            .ToListAsync();
        return Ok(messages);
    }
}

public class CreateConversationRequest
{
    public string? Title { get; set; }
    public string? Model { get; set; }
}
