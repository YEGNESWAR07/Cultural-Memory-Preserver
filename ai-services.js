const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

class AIServices {
    constructor() {
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    }

    /**
     * Generate a new story in the style of provided cultural traditions
     * @param {Object} params - Generation parameters
     * @param {string} params.style - The cultural style to emulate
     * @param {string} params.context - Context from existing traditions
     * @param {string} params.theme - Theme for the new story
     * @param {string} params.region - Cultural region
     * @param {string} params.category - Type (folk_song, temple_chant, village_story)
     * @returns {Promise<string>} Generated story
     */
    async generateStory({ style, context, theme, region, category }) {
        try {
            const prompt = this.buildStoryPrompt({ style, context, theme, region, category });

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            return text;
        } catch (error) {
            console.error('Error generating story:', error);
            throw new Error('Failed to generate story: ' + error.message);
        }
    }

    /**
     * Build a culturally-aware prompt for story generation
     */
    buildStoryPrompt({ style, context, theme, region, category }) {
        let prompt = `You are a cultural storyteller preserving and continuing oral traditions. `;

        if (category === 'folk_song') {
            prompt += `Generate a new folk song in the traditional style. `;
        } else if (category === 'temple_chant') {
            prompt += `Generate a new temple chant or devotional verse. `;
        } else if (category === 'village_story') {
            prompt += `Generate a new village story or folk tale. `;
        } else {
            prompt += `Generate a new cultural narrative. `;
        }

        if (region) {
            prompt += `This should reflect the cultural traditions of ${region}. `;
        }

        if (style) {
            prompt += `\n\nStyle Reference:\n${style}\n\n`;
            prompt += `Please emulate this narrative style, rhythm, and cultural elements. `;
        }

        if (context) {
            prompt += `\n\nCultural Context:\n${context}\n\n`;
            prompt += `Use this context to understand the cultural background and themes. `;
        }

        if (theme) {
            prompt += `\n\nTheme: ${theme}\n\n`;
        }

        prompt += `\n\nIMPORTANT GUIDELINES:
- Maintain cultural authenticity and respect
- Use appropriate language style and rhythm
- Include traditional motifs and symbols
- Preserve the oral tradition's essence
- Keep the narrative engaging and meaningful
- If it's a song, include verse structure
- If it's a chant, maintain rhythmic patterns
- If it's a story, follow traditional narrative arcs

Generate the new ${category.replace('_', ' ')} now:`;

        return prompt;
    }

    /**
     * Analyze and extract style from existing cultural content
     * @param {string} text - The cultural text to analyze
     * @returns {Promise<Object>} Style analysis
     */
    async analyzeStyle(text) {
        try {
            const prompt = `Analyze this cultural text and extract its key stylistic elements:

${text}

Provide a detailed analysis including:
1. Narrative style and tone
2. Rhythmic patterns (if any)
3. Common themes and motifs
4. Cultural symbols used
5. Language characteristics
6. Structural patterns

Format your response as JSON with these keys: style, rhythm, themes, symbols, language, structure`;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text_response = response.text();

            // Try to parse as JSON, fallback to text
            try {
                const jsonMatch = text_response.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    return JSON.parse(jsonMatch[0]);
                }
            } catch (e) {
                // Return as plain text if JSON parsing fails
            }

            return { analysis: text_response };
        } catch (error) {
            console.error('Error analyzing style:', error);
            throw new Error('Failed to analyze style: ' + error.message);
        }
    }

    /**
     * Generate metadata suggestions for a cultural item
     * @param {string} text - The cultural text
     * @returns {Promise<Object>} Suggested metadata
     */
    async suggestMetadata(text) {
        try {
            const prompt = `Analyze this cultural text and suggest appropriate metadata:

${text}

Suggest:
1. Likely region/origin
2. Language/dialect
3. Category (folk_song, temple_chant, village_story, or other)
4. Main themes
5. Cultural period (if identifiable)
6. Key cultural elements

Format as JSON with keys: region, language, category, themes, period, elements`;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const text_response = response.text();

            try {
                const jsonMatch = text_response.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    return JSON.parse(jsonMatch[0]);
                }
            } catch (e) {
                // Fallback
            }

            return { suggestions: text_response };
        } catch (error) {
            console.error('Error suggesting metadata:', error);
            throw new Error('Failed to suggest metadata: ' + error.message);
        }
    }

    /**
     * Enhance transcription with cultural context
     * @param {string} transcription - Raw transcription
     * @param {string} category - Cultural category
     * @returns {Promise<string>} Enhanced transcription
     */
    async enhanceTranscription(transcription, category) {
        try {
            const prompt = `This is a transcription of a ${category.replace('_', ' ')}:

${transcription}

Please:
1. Correct any obvious transcription errors
2. Add appropriate punctuation
3. Format it properly for a ${category.replace('_', ' ')}
4. Preserve the original meaning and cultural elements

Return only the enhanced transcription, no explanations.`;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            return response.text();
        } catch (error) {
            console.error('Error enhancing transcription:', error);
            // Return original if enhancement fails
            return transcription;
        }
    }
}

module.exports = new AIServices();
