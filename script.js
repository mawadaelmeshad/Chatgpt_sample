// API Configuration - Load from environment variables
const API_KEY = window.env?.HUGGINGFACE_API_KEY || 'hf_your_huggingface_api_key_here';
const GROQ_API_KEY = window.env?.GROQ_API_KEY || 'gsk_your_groq_api_key_here';
const API_URL = window.env?.HUGGINGFACE_API_URL || 'https://router.huggingface.co/v1/chat/completions';
const GROQ_API_URL = window.env?.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions';

const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const newChatBtn = document.querySelector('.new-chat-btn');
const chatList = document.querySelector('.chat-list');
const modelSelect = document.getElementById('model-select');
const uploadBtn = document.getElementById('upload-btn');
const fileInput = document.getElementById('file-input');
const filePreview = document.getElementById('file-preview');
const voiceBtn = document.getElementById('voice-btn');
const speakBtn = document.getElementById('speak-btn');
const stopSpeakBtn = document.getElementById('stop-speak-btn');

let chats = JSON.parse(localStorage.getItem('chats')) || [];
let currentChatId = localStorage.getItem('currentChatId') || null;
let uploadedFile = null;
let isRecording = false;
let recognition = null;
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;

sendButton.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

newChatBtn.addEventListener('click', createNewChat);
uploadBtn.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileUpload);
voiceBtn.addEventListener('click', toggleVoiceRecording);
speakBtn.addEventListener('click', speakLastResponse);
stopSpeakBtn.addEventListener('click', stopSpeaking);

function initialize() {
    if (chats.length === 0) {
        createNewChat();
    } else {
        if (!currentChatId || !chats.find(c => c.id === currentChatId)) {
            currentChatId = chats[0].id;
        }
        loadChat(currentChatId);
        renderChatList();
    }
}

function createNewChat() {
    // Save current chat if exists
    if (currentChatId) {
        saveCurrentChat();
    }
    // Create new chat
    const newChat = {
        id: Date.now().toString(),
        messages: [],
        title: 'New Chat'
    };
    chats.unshift(newChat); // Add to beginning
    currentChatId = newChat.id;
    localStorage.setItem('chats', JSON.stringify(chats));
    localStorage.setItem('currentChatId', currentChatId);
    clearMessages();
    renderChatList();
}

function saveCurrentChat() {
    const chat = chats.find(c => c.id === currentChatId);
    if (chat) {
        chat.messages = getCurrentMessages();
        if (chat.messages.length > 0 && chat.messages[0].role === 'user') {
            chat.title = chat.messages[0].content.substring(0, 30) + '...';
        }
        localStorage.setItem('chats', JSON.stringify(chats));
    }
}

function loadChat(chatId) {
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
        clearMessages();
        chat.messages.forEach(msg => {
            addMessage(msg.content, msg.role);
        });
        currentChatId = chatId;
        localStorage.setItem('currentChatId', currentChatId);
        renderChatList();
    }
}

function renderChatList() {
    chatList.innerHTML = '';
    chats.forEach(chat => {
        const item = document.createElement('div');
        item.className = `chat-item ${chat.id === currentChatId ? 'active' : ''}`;
        item.textContent = chat.title;
        item.addEventListener('click', () => loadChat(chat.id));
        chatList.appendChild(item);
    });
}

function getCurrentMessages() {
    const messages = [];
    const messageElements = chatMessages.querySelectorAll('.message');
    messageElements.forEach(el => {
        const role = el.classList.contains('user') ? 'user' : 'ai';
        messages.push({ role, content: el.textContent });
    });
    return messages;
}

function clearMessages() {
    chatMessages.innerHTML = '';
}

function sendMessage() {
    const message = messageInput.value.trim();
    if (!message && !uploadedFile) return;

    let messageContent = message;
    if (uploadedFile) {
        if (uploadedFile.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                addMessage({ content: message, image: e.target.result }, 'user');
                processMessage(message, e.target.result);
            };
            reader.readAsDataURL(uploadedFile);
        } else {
            addMessage(`${message}\n📎 Attached: ${uploadedFile.name}`, 'user');
            processMessage(message, null);
        }
        removeFile();
    } else {
        addMessage(message, 'user');
        processMessage(message, null);
    }
    
    messageInput.value = '';
}

function processMessage(message, imageData) {
    saveCurrentChat();

    const loadingMessage = addMessage('Thinking...', 'ai');
    loadingMessage.id = 'loading';

    const messages = getCurrentMessages();
    const apiMessages = [
        { role: "system", content: "You are a helpful assistant." },
        ...messages.map(m => ({
            role: m.role === 'ai' ? 'assistant' : 'user',
            content: m.content
        }))
    ];

    const selectedModel = modelSelect.value;
    const isGroqModel = selectedModel.startsWith('groq/');
    
    let apiUrl, apiKey;
    if (isGroqModel) {
        apiUrl = GROQ_API_URL;
        apiKey = GROQ_API_KEY;
    } else {
        apiUrl = API_URL;
        apiKey = API_KEY;
    }

    const requestBody = {
        model: selectedModel,
        messages: apiMessages,
        max_tokens: 1000,
        temperature: 0.7,
        stream: true
    };

    if (imageData && selectedModel.includes('Vision')) {
        const lastMessage = apiMessages[apiMessages.length - 1];
        lastMessage.content = [
            { type: "text", text: message },
            { type: "image_url", image_url: { url: imageData } }
        ];
    }

    fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody)
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        document.getElementById('loading').remove();
        
        const streamingMessage = addMessage('', 'ai');
        streamingMessage.id = 'streaming';
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        
        function processText(text) {
            buffer += text;
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            
            for (const line of lines) {
                if (line.trim() === '') continue;
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') {
                        finalizeStreamingMessage();
                        return;
                    }
                    
                    try {
                        const parsed = JSON.parse(data);
                        if (parsed.choices && parsed.choices[0] && parsed.choices[0].delta) {
                            const content = parsed.choices[0].delta.content;
                            if (content) {
                                streamingMessage.textContent += content;
                                chatMessages.scrollTop = chatMessages.scrollHeight;
                            }
                        }
                    } catch (e) {
                        console.error('Error parsing SSE data:', e);
                    }
                }
            }
        }
        
        function finalizeStreamingMessage() {
            if (streamingMessage && streamingMessage.id === 'streaming') {
                streamingMessage.removeAttribute('id');
                const finalContent = streamingMessage.textContent;
                streamingMessage.remove();
                addMessageWithControls(finalContent, 'ai');
                saveCurrentChat();
            }
        }
        
        function pump() {
            return reader.read().then(({ done, value }) => {
                if (done) {
                    finalizeStreamingMessage();
                    return;
                }
                
                const text = decoder.decode(value, { stream: true });
                processText(text);
                return pump();
            });
        }
        
        return pump();
    })
    .then(() => {
        // Handle response
    })
    .catch(error => {
        console.error('Error:', error);
    });
}

function addMessage(text, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    if (typeof text === 'object' && text.image) {
        messageDiv.innerHTML = `
            <img src="${text.image}" style="max-width: 200px; max-height: 200px; border-radius: 8px; margin-bottom: 0.5rem;">
            <div>${text.content}</div>
        `;
    } else {
        messageDiv.textContent = text;
    }
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return messageDiv;
}

function addMessageWithControls(text, sender) {
    const messageContainer = document.createElement('div');
    messageContainer.className = 'message-container';
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    messageDiv.textContent = text;
    
    const controls = document.createElement('div');
    controls.className = 'message-controls';
    
    if (sender === 'ai') {
        const regenerateBtn = document.createElement('button');
        regenerateBtn.textContent = '🔄 Regenerate';
        regenerateBtn.className = 'control-btn';
        regenerateBtn.onclick = () => regenerateResponse();
        controls.appendChild(regenerateBtn);
    }
    
    const messageElements = chatMessages.querySelectorAll('.message');
    const isLastMessage = messageElements.length === 0 || 
        messageElements[messageElements.length - 1] === messageDiv;
    
    if (sender === 'user' && isLastMessage) {
        const editBtn = document.createElement('button');
        editBtn.textContent = '✏️ Edit';
        editBtn.className = 'control-btn';
        editBtn.onclick = () => editLastMessage();
        controls.appendChild(editBtn);
        
        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = '🗑️ Delete';
        deleteBtn.className = 'control-btn';
        deleteBtn.onclick = () => deleteLastMessage();
        controls.appendChild(deleteBtn);
    }
    
    messageContainer.appendChild(messageDiv);
    messageContainer.appendChild(controls);
    
    chatMessages.appendChild(messageContainer);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return messageDiv;
}

function regenerateResponse() {
    const messages = getCurrentMessages();
    if (messages.length < 2) return;
    
    const lastAIMessageIndex = messages.findLastIndex(m => m.role === 'ai');
    if (lastAIMessageIndex === -1) return;
    
    messages.splice(lastAIMessageIndex, 1);
    
    const lastMessageContainer = chatMessages.lastElementChild;
    if (lastMessageContainer && lastMessageContainer.classList.contains('message-container')) {
        lastMessageContainer.remove();
    }
    
    const lastUserMessage = messages[messages.length - 1];
    processMessage(lastUserMessage.content, null);
}

function editLastMessage() {
    const messages = getCurrentMessages();
    const lastUserMessageIndex = messages.findLastIndex(m => m.role === 'user');
    if (lastUserMessageIndex === -1) return;
    
    const lastMessage = messages[lastUserMessageIndex];
    const newText = prompt('Edit your message:', lastMessage.content);
    if (newText && newText !== lastMessage.content) {
        messages[lastUserMessageIndex].content = newText;
        
        const messageContainers = chatMessages.querySelectorAll('.message-container');
        for (let i = messageContainers.length - 1; i >= 0; i--) {
            const container = messageContainers[i];
            const message = container.querySelector('.message');
            if (message && message.classList.contains('user')) {
                message.textContent = newText;
                break;
            }
        }
        
        const chat = chats.find(c => c.id === currentChatId);
        if (chat) {
            chat.messages = messages;
            localStorage.setItem('chats', JSON.stringify(chats));
        }
    }
}

function deleteLastMessage() {
    const messages = getCurrentMessages();
    if (messages.length === 0) return;
    
    const lastMessageIndex = messages.length - 1;
    const lastMessage = messages[lastMessageIndex];
    
    if (lastMessage.role === 'user') {
        messages.splice(lastMessageIndex);
        
        const messageContainers = chatMessages.querySelectorAll('.message-container');
        if (messageContainers.length > 0) {
            messageContainers[messageContainers.length - 1].remove();
        }
        
        const aiMessageIndex = messages.findLastIndex(m => m.role === 'ai');
        if (aiMessageIndex !== -1) {
            messages.splice(aiMessageIndex);
            if (messageContainers.length > 1) {
                messageContainers[messageContainers.length - 2].remove();
            }
        }
        
        const chat = chats.find(c => c.id === currentChatId);
        if (chat) {
            chat.messages = messages;
            localStorage.setItem('chats', JSON.stringify(chats));
        }
    }
}

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    uploadedFile = file;
    
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            showFilePreview(e.target.result, file.name);
        };
        reader.readAsDataURL(file);
    } else {
        showFilePreview(null, file.name);
    }
}

function showFilePreview(imageSrc, fileName) {
    filePreview.style.display = 'flex';
    filePreview.innerHTML = `
        ${imageSrc ? `<img src="${imageSrc}" alt="${fileName}">` : '<div>📄</div>'}
        <div class="file-info">
            <div>${fileName}</div>
            <small>${uploadedFile.type || 'Unknown type'}</small>
        </div>
        <button class="remove-file" onclick="removeFile()">Remove</button>
    `;
}

function removeFile() {
    uploadedFile = null;
    filePreview.style.display = 'none';
    fileInput.value = '';
}

function toggleVoiceRecording() {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
        alert('Speech recognition is not supported in your browser. Please try Chrome or Edge.');
        return;
    }

    if (!recognition) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            messageInput.value = transcript;
            messageInput.focus();
        };

        recognition.onerror = (event) => {
            console.error('Speech recognition error:', event.error);
            isRecording = false;
            voiceBtn.textContent = '🎤';
        };

        recognition.onend = () => {
            isRecording = false;
            voiceBtn.textContent = '🎤';
        };
    }

    if (isRecording) {
        recognition.stop();
        isRecording = false;
        voiceBtn.textContent = '🎤';
    } else {
        recognition.start();
        isRecording = true;
        voiceBtn.textContent = '⏹️';
    }
}

function speakLastResponse() {
    const messages = getCurrentMessages();
    const lastAIMessageIndex = messages.findLastIndex(m => m.role === 'ai');
    
    if (lastAIMessageIndex === -1) {
        alert('No AI response to speak.');
        return;
    }
    
    const lastAIMessage = messages[lastAIMessageIndex];
    
    if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
    }
    
    currentUtterance = new SpeechSynthesisUtterance(lastAIMessage.content);
    currentUtterance.rate = 1.0;
    currentUtterance.pitch = 1.0;
    currentUtterance.volume = 1.0;
    
    currentUtterance.onstart = () => {
        speakBtn.style.display = 'none';
        stopSpeakBtn.style.display = 'flex';
    };
    
    currentUtterance.onend = () => {
        speakBtn.style.display = 'flex';
        stopSpeakBtn.style.display = 'none';
        currentUtterance = null;
    };
    
    speechSynthesis.speak(currentUtterance);
}

function stopSpeaking() {
    if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
        speakBtn.style.display = 'flex';
        stopSpeakBtn.style.display = 'none';
        currentUtterance = null;
    }
}

function generateImage(prompt) {
    const imageGenModels = [
        'stabilityai/stable-diffusion-3-5-large',
        'black-forest-labs/FLUX.1-dev',
        'stabilityai/stable-diffusion-xl-base-1.0',
        'kandinsky-community/kandinsky-3'
    ];
    
    if (!imageGenModels.includes(modelSelect.value)) {
        alert('Please select an image generation model first.');
        return;
    }
    
    const loadingMessage = addMessage('Generating image...', 'ai');
    loadingMessage.id = 'image-loading';
    
    const requestBody = {
        model: modelSelect.value,
        inputs: prompt,
        parameters: {
            num_inference_steps: 20,
            guidance_scale: 7.5,
            width: 512,
            height: 512
        }
    };
    
    fetch(window.env?.IMAGE_GENERATION_URL || 'https://router.huggingface.co/v1/models/inference', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify(requestBody)
    })
    .then(response => response.json())
    .then(data => {
        document.getElementById('image-loading').remove();
        
        if (data && data[0] && data[0].url) {
            const imageMessage = addMessage({
                content: `Generated image: ${prompt}`,
                image: data[0].url
            }, 'ai');
            addMessageWithControls(`Image generated successfully! Prompt: "${prompt}"`, 'ai');
            saveCurrentChat();
        } else {
            addMessage('Error: Failed to generate image', 'ai');
            saveCurrentChat();
        }
    })
    .catch(error => {
        document.getElementById('image-loading').remove();
        addMessage('Error generating image: ' + error.message, 'ai');
        saveCurrentChat();
    });
}

// Initialize on load
initialize();