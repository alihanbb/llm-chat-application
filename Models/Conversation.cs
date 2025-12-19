namespace LlmChat.Models;

public class Conversation
{
    public int Id { get; set; }
    public string Title { get; set; } = "Yeni Sohbet";
    public string Model { get; set; } = "deepseek-r1:7b";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    public ICollection<Message> Messages { get; set; } = new List<Message>();
}
