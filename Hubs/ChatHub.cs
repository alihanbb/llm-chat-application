using Microsoft.AspNetCore.SignalR;
using LlmChat.Data;
using LlmChat.Models;
using LlmChat.Services;

namespace LlmChat.Hubs;

public class ChatHub : Hub
{
    private readonly OllamaService _ollamaService;
    private readonly ChatDbContext _dbContext;
    private readonly ILogger<ChatHub> _logger;

    public ChatHub(OllamaService ollamaService, ChatDbContext dbContext, ILogger<ChatHub> logger)
    {
        _ollamaService = ollamaService;
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task SendMessage(int conversationId, string message, string model)
    {
        try
        {
            // Kullanıcı mesajını kaydet
            var userMessage = new Message
            {
                ConversationId = conversationId,
                Role = "user",
                Content = message
            };
            _dbContext.Messages.Add(userMessage);
            await _dbContext.SaveChangesAsync();

            // Sohbet geçmişini al
            var conversation = await _dbContext.Conversations
                .FindAsync(conversationId);
            
            if (conversation == null)
            {
                await Clients.Caller.SendAsync("ReceiveError", "Sohbet bulunamadı");
                return;
            }

            // Geçmiş mesajları al
            var messages = _dbContext.Messages
                .Where(m => m.ConversationId == conversationId)
                .OrderBy(m => m.Timestamp)
                .Select(m => new ChatMessage { Role = m.Role, Content = m.Content })
                .ToList();

            // Streaming yanıt
            var fullResponse = new System.Text.StringBuilder();
            
            await foreach (var chunk in _ollamaService.StreamChatAsync(model, messages))
            {
                fullResponse.Append(chunk);
                await Clients.Caller.SendAsync("ReceiveChunk", chunk);
            }

            // Asistan yanıtını kaydet
            var assistantMessage = new Message
            {
                ConversationId = conversationId,
                Role = "assistant",
                Content = fullResponse.ToString()
            };
            _dbContext.Messages.Add(assistantMessage);
            
            // Sohbet başlığını güncelle (ilk mesajda)
            if (conversation.Title == "Yeni Sohbet" && message.Length > 0)
            {
                conversation.Title = message.Length > 50 ? message[..50] + "..." : message;
            }
            conversation.UpdatedAt = DateTime.UtcNow;
            
            await _dbContext.SaveChangesAsync();
            await Clients.Caller.SendAsync("ReceiveComplete", conversationId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Mesaj gönderilirken hata oluştu");
            await Clients.Caller.SendAsync("ReceiveError", ex.Message);
        }
    }
}
