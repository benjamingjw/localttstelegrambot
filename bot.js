#!/usr/bin/env node

/**
 * Minimal Telegram bot for voice transcription and summarization.
 * Uses local models only - completely private.
 */

const { Telegraf } = require('telegraf');
const { message } = require('telegraf/filters');
const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const https = require('https');
const http = require('http');

const execAsync = promisify(exec);

// Configuration
const TELEGRAM_BOT_TOKEN = 'YOUR_BOT_TOKEN_HERE'; // Replace with your bot token from @BotFather
const WHISPER_MODEL = 'base';
const OLLAMA_MODEL = 'qwen2.5:1.5b';
const OLLAMA_HOST = 'http://localhost:11434'; // Ollama's local server

// Create bot
const bot = new Telegraf(TELEGRAM_BOT_TOKEN);

// Download file helper
async function downloadFile(url, filepath) {
  const file = await fs.open(filepath, 'w');
  
  return new Promise((resolve, reject) => {
    https.get(url, (response) => {
      response.pipe(file.createWriteStream());
      response.on('end', () => {
        file.close();
        resolve();
      });
    }).on('error', (err) => {
      fs.unlink(filepath);
      reject(err);
    });
  });
}

// Call Ollama via local HTTP API
async function callOllamaAPI(prompt) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false
    });

    const options = {
      hostname: 'localhost',
      port: 11434,
      path: '/api/generate',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const response = JSON.parse(data);
          resolve(response.response);
        } catch (e) {
          reject(new Error('Failed to parse Ollama response: ' + e.message));
        }
      });
    });

    req.on('error', (e) => {
      reject(new Error('Ollama connection failed. Make sure Ollama is running: ' + e.message));
    });

    req.setTimeout(300000, () => { // 5 minute timeout
      req.destroy();
      reject(new Error('Ollama request timed out'));
    });

    req.write(postData);
    req.end();
  });
}

// Handle /start command
bot.start((ctx) => {
  ctx.reply(
    '👋 Hi! Send me a voice message and I\'ll transcribe and summarize it.\n\n' +
    '🔒 Everything runs locally - your data never leaves your machine!'
  );
});

// Handle voice messages
bot.on(message('voice'), async (ctx) => {
  let audioPath;
  let transcriptPath;
  
  try {
    // Send initial status
    await ctx.reply('🎤 Processing your voice message...');
    
    // Get file link
    const fileLink = await ctx.telegram.getFileLink(ctx.message.voice.file_id);
    console.log('Downloading voice file...');
    
    // Download voice message to temporary file
    audioPath = path.join(os.tmpdir(), `voice_${Date.now()}.ogg`);
    await downloadFile(fileLink.href, audioPath);
    console.log('Downloaded to:', audioPath);
    
    // Step 1: Transcribe with whisper-ctranslate2
    await ctx.reply('📝 Transcribing...');
    
    const whisperCmd = `whisper-ctranslate2 "${audioPath}" --model ${WHISPER_MODEL} --compute_type int8 --output_format txt --output_dir "${os.tmpdir()}"`;
    console.log('Running whisper command:', whisperCmd);
    
    const { stdout, stderr } = await execAsync(whisperCmd, { 
      maxBuffer: 1024 * 1024 * 10,
      timeout: 300000  // 5 minutes
    });
    
    console.log('Whisper completed');
    
    // Read transcription
    const baseName = path.basename(audioPath, '.ogg');
    transcriptPath = path.join(os.tmpdir(), `${baseName}.txt`);
    console.log('Looking for transcript at:', transcriptPath);
    
    const transcription = (await fs.readFile(transcriptPath, 'utf-8')).trim();
    console.log('Transcription:', transcription);
    
    if (!transcription) {
      await ctx.reply('❌ Could not transcribe audio.');
      return;
    }
    
    // Step 2: Summarize with Ollama (using local HTTP API)
    await ctx.reply('🤖 Generating summary...');
    
    const prompt = `Summarize this voice message in 2-3 concise bullet points:\n\n${transcription}`;
    console.log('Calling Ollama local API...');
    
    const summary = await callOllamaAPI(prompt);
    console.log('Summary received');
    
    // Send results (summary only)
    await ctx.reply(summary.trim());
    
  } catch (error) {
    console.error('Full error:', error);
    await ctx.reply(`❌ Error: ${error.message}`);
  } finally {
    // Cleanup temporary files
    try {
      if (audioPath) await fs.unlink(audioPath).catch(() => {});
      if (transcriptPath) await fs.unlink(transcriptPath).catch(() => {});
    } catch (e) {
      // Ignore cleanup errors
    }
  }
});

// Start bot
if (TELEGRAM_BOT_TOKEN === 'YOUR_BOT_TOKEN_HERE') {
  console.error('ERROR: Please set your Telegram bot token in the script!');
  console.error('Get one from @BotFather on Telegram');
  process.exit(1);
}

console.log('🤖 Starting bot...');
console.log('🔒 All processing happens locally on your machine!');
console.log('📝 Make sure Ollama is running: ollama serve');

bot.launch().then(() => {
  console.log('✅ Bot is running... Press Ctrl+C to stop.');
});

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
