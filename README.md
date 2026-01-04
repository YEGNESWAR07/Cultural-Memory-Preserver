# Cultural Memory Preserver

A GenAI-powered web application that digitizes local oral traditions (folk songs, temple chants, village stories) and generates new narratives in the same authentic cultural style.

## 🎭 Features

- **Audio Recording & Upload**: Record directly in browser or upload existing audio files
- **AI Transcription**: Automatic speech-to-text with cultural context enhancement
- **Living Archive**: Searchable database of cultural items with rich metadata
- **Story Generation**: AI-powered creation of new narratives in traditional styles
- **Style Transfer**: Learn and replicate unique patterns of oral traditions
- **Smart Search**: Filter by category, region, language, or keywords

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone or navigate to the project directory**
   ```bash
   cd "Cultural Memory Preserver"
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   
   The `.env` file is already configured with your Gemini API key. If you need to change it:
   ```
   GEMINI_API_KEY=your_api_key_here
   PORT=3000
   UPLOAD_DIR=./uploads
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open your browser**
   
   Navigate to: `http://localhost:3000`

## 📁 Project Structure

```
Cultural Memory Preserver/
├── server.js              # Express server & API endpoints
├── database.js            # SQLite database management
├── ai-services.js         # Gemini AI integration
├── package.json           # Dependencies
├── .env                   # Environment configuration
├── public/                # Frontend files
│   ├── index.html        # Main HTML
│   ├── styles.css        # Design system & styles
│   └── app.js            # Frontend JavaScript
└── uploads/              # Audio file storage (auto-created)
```

## 🎨 Technology Stack

### Backend
- **Node.js + Express**: RESTful API server
- **SQLite3**: Lightweight database for cultural archive
- **Multer**: File upload handling
- **Google Generative AI**: Gemini API for story generation

### Frontend
- **HTML5**: Semantic structure with audio capabilities
- **Vanilla CSS**: Custom glassmorphic design system
- **JavaScript ES6+**: Interactive functionality
- **Web Speech API**: Browser-based speech recognition

## 🔌 API Endpoints

### Archive Management
- `GET /api/archive` - Get all cultural items
- `GET /api/archive/:id` - Get specific item
- `POST /api/archive` - Create new item
- `PUT /api/archive/:id` - Update item
- `DELETE /api/archive/:id` - Delete item

### File Upload
- `POST /api/upload` - Upload audio file

### Search
- `GET /api/search?q=query&category=&region=` - Search items
- `GET /api/category/:category` - Get items by category

### AI Services
- `POST /api/generate-story` - Generate new story
- `POST /api/analyze-style` - Analyze cultural text style
- `POST /api/suggest-metadata` - Get metadata suggestions
- `POST /api/enhance-transcription` - Enhance transcription with AI

## 📝 Usage Guide

### 1. Upload & Preserve

**Option A: Upload Audio File**
- Navigate to the "Upload & Transcribe" section
- Drag & drop an audio file or click to browse
- Supported formats: MP3, WAV, OGG, WebM

**Option B: Record Audio**
- Click "Start Recording"
- Speak or play the oral tradition
- Click "Stop Recording" when done

### 2. Add Cultural Details

After upload/recording:
- Enter title, category, region, language
- Add or edit the transcription
- Use "Enhance with AI" to improve transcription
- Click "Save to Archive"

### 3. Explore Archive

- Browse all preserved traditions
- Use search and filters to find specific items
- Click on any item to view full details and play audio

### 4. Generate New Stories

- Select category (folk song, temple chant, village story)
- Provide theme and cultural context
- Optionally add style reference from existing traditions
- Click "Generate Story"
- Save generated content to archive or copy to clipboard

## 🎯 Categories

- **Folk Song**: Traditional songs passed through generations
- **Temple Chant**: Devotional verses and religious chants
- **Village Story**: Folk tales and oral narratives
- **Other**: Other forms of oral traditions

## 🔒 Data Storage

- **Audio Files**: Stored in `./uploads` directory
- **Metadata**: Stored in SQLite database (`cultural_archive.db`)
- **Database Schema**: Includes title, category, region, language, dialect, transcription, audio path, and metadata

## 🌟 Why This Matters

Most AI projects focus on mainstream content, ignoring regional oral traditions that form the backbone of cultural identity. This project:

- **Preserves** endangered cultural memory
- **Digitizes** oral traditions for future generations
- **Enables** continuation through AI-generated content
- **Respects** cultural authenticity and context

## 🛠️ Development

### Adding Sample Data

You can manually add items through the UI or use the API:

```javascript
fetch('http://localhost:3000/api/archive', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
        title: "Sample Folk Song",
        category: "folk_song",
        region: "Tamil Nadu",
        language: "Tamil",
        transcription: "Your text here...",
        metadata: {}
    })
});
```

### Customization

- **Colors**: Edit CSS variables in `public/styles.css`
- **AI Prompts**: Modify prompts in `ai-services.js`
- **Categories**: Add new categories in both frontend and backend

## 📄 License

MIT License - Feel free to use for cultural preservation projects

## 🙏 Acknowledgments

Built with ❤️ for preserving cultural heritage and oral traditions worldwide.

---

**Note**: This application uses the Gemini API for AI features. Ensure you have a valid API key configured in the `.env` file.
