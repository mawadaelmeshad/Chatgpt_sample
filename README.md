# Advanced Chat Application

A feature-rich chat application with multiple AI providers, vision capabilities, image generation, and voice features.

## Features

### Core Features
- **Multi-Provider Support**: Hugging Face & Groq models
- **Streaming Responses**: Real-time message streaming
- **Chat History**: Persistent conversation storage
- **File Upload**: Support for images, PDFs, documents
- **Voice Input**: Speech-to-text functionality
- **Voice Output**: Text-to-speech for AI responses

### Advanced Features
- **Vision Models**: Image understanding and analysis
- **Image Generation**: Create images from text prompts
- **Message Controls**: Edit, delete, and regenerate responses
- **Responsive Design**: Mobile-friendly interface

## Setup

### 1. Environment Configuration
Copy `.env.example` to `.env` and add your API keys:

```bash
cp .env.example .env
```

Required API Keys:
- **Hugging Face**: Get from https://huggingface.co/settings/tokens
- **Groq** (optional): Get from https://console.groq.com/keys

### 2. Installation
No dependencies required - just open `index.html` in your browser.

## Models & Providers

### Hugging Face Models

#### Text Models
| Model | Size | Speed | Best For |
|-------|------|------|-----------|
| **Llama 3.1 8B (Cerebras)** | 8B | Fast | General conversation |
| **DeepSeek R1 1.5B** | 1.5B | Very Fast | Quick responses, coding |
| **DeepSeek R1 Llama 8B** | 8B | Fast | Reasoning, complex tasks |
| **DialoGPT Medium** | 345M | Fast | Conversational AI |
| **Gemma 2 2B IT** | 2B | Very Fast | Lightweight tasks |
| **Zephyr 7B Beta** | 7B | Fast | Creative writing |
| **Mistral 7B Instruct** | 7B | Fast | Instruction following |
| **Falcon 7B Instruct** | 7B | Fast | General purpose |
| **OpenChat 3.5** | 7B | Fast | Chat optimization |
| **Qwen2.5 7B Instruct** | 7B | Fast | Multilingual tasks |

#### Vision Models
| Model | Capability | Use Case |
|-------|------------|-----------|
| **Llama 3.2 11B Vision** | Image + Text | Image analysis, OCR |
| **GPT-4o Mini (Vision)** | Image + Text | Complex visual reasoning |

#### Image Generation Models
| Model | Quality | Speed | Best For |
|-------|---------|------|-----------|
| **Stable Diffusion 3.5 Large** | High | Medium | Photorealistic images |
| **FLUX.1 Dev** | Very High | Slow | Artistic creation |
| **Stable Diffusion XL** | High | Medium | General generation |
| **Kandinsky 3** | Medium | Fast | Quick concepts |

### Groq Models (Free & Fast)

| Model | Size | Speed | Context | Best For |
|-------|------|------|---------|-----------|
| **Groq Llama 3.1 8B Instant** | 8B | Ultra Fast | 128K | Real-time chat |
| **Groq Llama 3.1 70B Versatile** | 70B | Fast | 128K | Complex reasoning |
| **Groq Mixtral 8x7B 32K** | 46B | Fast | 32K | Long contexts |
| **Groq Gemma 7B IT** | 7B | Ultra Fast | 8K | Quick tasks |

## Why These Models?

### Hugging Face Selection Rationale:
1. **Llama 3.1**: State-of-the-art reasoning, excellent performance
2. **DeepSeek R1**: Strong reasoning capabilities, open source
3. **Gemma 2**: Google's efficient, lightweight model
4. **Mistral 7B**: Balanced performance and speed
5. **Stability Models**: Industry standard for image generation

### Groq Selection Rationale:
1. **Speed**: Fastest inference available (up to 500 tokens/second)
2. **Free Tier**: Generous free limits for development
3. **Reliability**: Enterprise-grade infrastructure
4. **Compatibility**: OpenAI-compatible API

## Usage

### Basic Chat
1. Select a model from the dropdown
2. Type your message and press Enter
3. View real-time streaming responses

### Vision Features
1. Select a vision model (Llama 3.2 Vision or GPT-4o Mini)
2. Upload an image using the 📎 button
3. Ask questions about the image

### Image Generation
1. Select an image generation model
2. Type a descriptive prompt
3. View generated images in chat

### Voice Features
- **🎤 Voice Input**: Click to record speech
- **🔊 Speak Response**: Click to hear AI responses
- **⏹️ Stop Speaking**: Interrupt speech playback

### Message Controls
- **🔄 Regenerate**: Get a new AI response
- **✏️ Edit**: Modify your last message
- **🗑️ Delete**: Remove last exchange

## API Integration

### Hugging Face Router
- Unified endpoint for multiple models
- Streaming support
- Vision and text generation

### Groq API
- Ultra-fast inference
- OpenAI-compatible format
- Large context windows

## Browser Support

- **Chrome/Edge**: Full feature support (including voice)
- **Firefox/Safari**: All features except voice input
- **Mobile**: Responsive design, touch-friendly

## Security Notes

- API keys are stored in environment variables only
- No keys are committed to version control
- Local storage for chat history only
- No data sent to third parties

## Development

### File Structure
```
├── index.html          # Main application
├── styles.css          # Styling
├── script.js           # Core functionality
├── .env.example       # Environment template
└── README.md          # This file
```

### Key Functions
- `processMessage()`: Handles API calls and streaming
- `addMessageWithControls()`: Creates interactive messages
- `toggleVoiceRecording()`: Manages speech recognition
- `generateImage()`: Handles image generation

## Troubleshooting

### Common Issues
1. **Voice not working**: Use Chrome/Edge for speech recognition
2. **Slow responses**: Try Groq models for speed
3. **Image generation fails**: Check model selection
4. **API errors**: Verify environment variables

### Performance Tips
- Use Groq models for speed
- Use smaller models for quick tasks
- Clear chat history for better performance
- Use vision models only when needed

## License

Educational use only. Respect API provider terms of service.
