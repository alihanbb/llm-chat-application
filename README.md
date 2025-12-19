# LLM Chat

A real-time chat application built with **ASP.NET Core MVC** and **SignalR** that integrates with local LLM models via the **Ollama API**. Features conversation history persistence, streaming AI responses, and a modern responsive UI.

![.NET 8](https://img.shields.io/badge/.NET-8.0-512BD4?style=flat&logo=dotnet)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat&logo=postgresql&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-Local%20LLM-000000?style=flat)

## ✨ Features

- 🤖 **Local LLM Integration** - Connect to any Ollama-hosted model (DeepSeek, Llama, Mistral, etc.)
- 💬 **Real-time Streaming** - AI responses stream in real-time via SignalR
- 📝 **Conversation History** - All chats are persisted in PostgreSQL database
- 🎨 **Modern UI** - Clean, responsive interface with dark mode support
- 🐳 **Docker Support** - One-command database setup with Docker Compose

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | ASP.NET Core 8 MVC |
| Real-time | SignalR |
| Database | PostgreSQL 16 |
| ORM | Entity Framework Core 8 |
| LLM Provider | Ollama API |
| Containerization | Docker Compose |

## 📋 Prerequisites

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Ollama](https://ollama.com/) with a downloaded model

## 🚀 Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/alihanbb/llm-chat-application.git
cd llm-chat-application
```

### 2. Start the database

```bash
docker-compose up -d
```

### 3. Install and run Ollama

```bash
# Install Ollama from https://ollama.com/
# Pull your preferred model
ollama pull deepseek-r1:7b
```

### 4. Run the application

```bash
dotnet run
```

Navigate to `https://localhost:5001` or `http://localhost:5000`

## ⚙️ Configuration

### Database Connection

Update the connection string in `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Database=chatdb;Username=chatuser;Password=chatpass"
  }
}
```

### Ollama Settings

Configure the Ollama API endpoint and model in `appsettings.json`:

```json
{
  "Ollama": {
    "BaseUrl": "http://localhost:11434",
    "Model": "deepseek-r1:7b"
  }
}
```

## 📁 Project Structure

```
llm-chat/
├── Controllers/        # MVC Controllers
├── Data/               # EF Core DbContext
├── Hubs/               # SignalR Chat Hub
├── Migrations/         # Database migrations
├── Models/             # Domain models
├── Services/           # Ollama integration service
├── Views/              # Razor views
├── wwwroot/            # Static files (CSS, JS)
├── docker-compose.yml  # PostgreSQL container config
└── Program.cs          # Application entry point
```

## 🐳 Docker Services

| Service | Port | Description |
|---------|------|-------------|
| PostgreSQL | 5432 | Chat history database |

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
