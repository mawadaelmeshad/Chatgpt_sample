// Load environment variables from .env.example
async function loadEnvVariables() {
    try {
        const response = await fetch('.env.example');
        const text = await response.text();
        const lines = text.split('\n');
        
        const envVars = {};
        lines.forEach(line => {
            const trimmed = line.trim();
            if (trimmed && !trimmed.startsWith('#')) {
                const [key, ...valueParts] = trimmed.split('=');
                if (key && valueParts.length > 0) {
                    envVars[key.trim()] = valueParts.join('=').trim();
                }
            }
        });
        
        return envVars;
    } catch (error) {
        console.error('Error loading .env.example:', error);
        // Fallback values
        return {
            HUGGINGFACE_API_KEY: 'hf_your_huggingface_api_key_here',
            GROQ_API_KEY: 'gsk_your_groq_api_key_here',
            HUGGINGFACE_API_URL: 'https://router.huggingface.co/v1/chat/completions',
            GROQ_API_URL: 'https://api.groq.com/openai/v1/chat/completions',
            IMAGE_GENERATION_URL: 'https://router.huggingface.co/v1/models/inference'
        };
    }
}

// Make environment variables globally available
window.env = await loadEnvVariables();
