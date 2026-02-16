# 🎤 Local Voice Summarizer Bot

A privacy-focused and self-hosted Telegram bot that transcribes and summarizes voice messages using **100% local AI models**. No cloud APIs, no data sharing, completely private.

## ✨ Features

- 🎙️ **Voice Transcription** - Converts voice messages to text using Whisper
- 📝 **Smart Summarization** - Generates concise summaries using a local LLM
- 🔒 **Complete Privacy** - Everything runs locally on your machine/VPS
- ⚡ **Lightweight** - Optimized for CPU-only inference
- 💰 **Free** - No API costs, no subscriptions

## 🛠️ Tech Stack

- **Transcription**: [whisper-ctranslate2](https://github.com/Softcatala/whisper-ctranslate2) (Faster Whisper implementation)
- **Summarization**: [Ollama](https://ollama.com) with Qwen 2.5 1.5B model
- **Bot Framework**: [Telegraf](https://telegraf.js.org/) (Node.js)
- **Runtime**: Node.js 20+

## 🚀 Quick Start (Local)

### Prerequisites

- Node.js 20+ ([Download](https://nodejs.org/))
- Python 3.10+ (for Whisper)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/voice-summarizer-bot.git
cd voice-summarizer-bot
```

2. **Install Whisper**
```bash
pip install whisper-ctranslate2
```

3. **Install Ollama and pull the model**
```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull the summarization model
ollama pull qwen2.5:1.5b

# Start Ollama server
ollama serve
```

4. **Install Node.js dependencies**
```bash
npm install
```

5. **Configure your bot token**

Get a bot token from [@BotFather](https://t.me/BotFather) on Telegram, then edit `bot.js`:

```javascript
const TELEGRAM_BOT_TOKEN = 'YOUR_BOT_TOKEN_HERE';
```

6. **Run the bot**
```bash
node bot.js
```

That's it! Send a voice message to your bot on Telegram.

## ⚙️ Configuration

Edit these variables in `bot.js`:

```javascript
const WHISPER_MODEL = 'base';         // Options: tiny, base, small, medium, large
const OLLAMA_MODEL = 'qwen2.5:1.5b';  // Options: qwen2.5:1.5b, phi3:mini, gemma:2b
```

### Model Comparison

| Model | Size | Speed | Accuracy | RAM Usage |
|-------|------|-------|----------|-----------|
| **Whisper tiny** | ~75MB | Very Fast | Good | ~1GB |
| **Whisper base** | ~142MB | Fast | Better | ~1GB |
| **Whisper small** | ~466MB | Medium | Great | ~2GB |
| **Qwen 2.5 1.5B** | ~1GB | Fast | Great | ~2GB |
| **Phi-3 Mini** | ~2.3GB | Medium | Better | ~3GB |
| **Gemma 2B** | ~1.4GB | Fast | Good | ~2GB |

## 🔧 Troubleshooting

### Bot doesn't respond
```bash
# Check if bot is running
pm2 status

# View logs
pm2 logs voice-bot

# Restart bot
pm2 restart voice-bot
```

### Whisper not found
```bash
# Verify installation
which whisper-ctranslate2

# Reinstall if needed
pip install whisper-ctranslate2 --break-system-packages
```

### Ollama connection failed
```bash
# Check if Ollama is running
ollama list

# Start Ollama
ollama serve

# Verify model is downloaded
ollama pull qwen2.5:1.5b
```

### Out of memory
- Use smaller models: `tiny` for Whisper, `gemma:2b` for Ollama
- Upgrade VPS to 8GB RAM
- Limit concurrent requests (see Rate Limiting below)

## 🛡️ Rate Limiting

To prevent abuse when sharing with friends, add this to `bot.js`:

```javascript
// Simple rate limiting - max 5 messages per user per minute
const userMessageCount = new Map();

function checkRateLimit(userId) {
  const now = Date.now();
  const userKey = `${userId}`;
  const timestamps = userMessageCount.get(userKey) || [];
  
  const recent = timestamps.filter(t => now - t < 60000);
  
  if (recent.length >= 5) {
    return false;
  }
  
  recent.push(now);
  userMessageCount.set(userKey, recent);
  return true;
}

// Add to voice handler
bot.on(message('voice'), async (ctx) => {
  if (!checkRateLimit(ctx.from.id)) {
    return ctx.reply('⏳ Please wait before sending another message.');
  }
  // ... rest of code
});
```

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Credits

- [OpenAI Whisper](https://github.com/openai/whisper) - Speech recognition model
- [whisper.cpp](https://github.com/ggerganov/whisper.cpp) - Efficient Whisper implementation
- [Ollama](https://ollama.com) - Local LLM runtime
- [Qwen](https://github.com/QwenLM/Qwen) - Summarization model
- [Telegraf](https://telegraf.js.org/) - Telegram bot framework

## ⚠️ Privacy Notice

This bot is designed for privacy. All processing happens locally:
- ✅ Voice messages are processed on your machine/VPS
- ✅ No data is sent to external APIs
- ✅ Temporary files are deleted after processing
- ✅ No conversation history is stored

**Note**: Voice messages are still stored on Telegram's servers. For maximum privacy, use self-destructing messages.

## 🤝 Contributing

Contributions welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📧 Support

Having issues? Please open an issue on GitHub with:
- Your OS and Node.js version
- Error logs from `pm2 logs voice-bot`
- Steps to reproduce the problem

---

**Made with ❤️ for privacy-conscious users**
