const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const database = require('./database');
const aiServices = require('./ai-services');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/uploads', express.static(UPLOAD_DIR));

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOAD_DIR);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
    fileFilter: (req, file, cb) => {
        const allowedTypes = /audio\/(mpeg|wav|ogg|mp3|webm)/;
        if (allowedTypes.test(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only audio files are allowed.'));
        }
    }
});

// Initialize database
database.initialize()
    .then(() => {
        console.log('Database initialized successfully');
    })
    .catch(err => {
        console.error('Database initialization failed:', err);
    });

// ============ API ROUTES ============

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'Cultural Memory Preserver API is running' });
});

// Upload audio file
app.post('/api/upload', upload.single('audio'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        res.json({
            success: true,
            filename: req.file.filename,
            path: `/uploads/${req.file.filename}`,
            size: req.file.size
        });
    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to upload file' });
    }
});

// Create new cultural item
app.post('/api/archive', async (req, res) => {
    try {
        const item = await database.createItem(req.body);
        res.json({ success: true, item });
    } catch (error) {
        console.error('Create item error:', error);
        res.status(500).json({ error: 'Failed to create item' });
    }
});

// Get all cultural items
app.get('/api/archive', async (req, res) => {
    try {
        const items = await database.getAllItems();
        res.json({ success: true, items });
    } catch (error) {
        console.error('Get items error:', error);
        res.status(500).json({ error: 'Failed to retrieve items' });
    }
});

// Get single item by ID
app.get('/api/archive/:id', async (req, res) => {
    try {
        const item = await database.getItemById(req.params.id);
        if (!item) {
            return res.status(404).json({ error: 'Item not found' });
        }
        res.json({ success: true, item });
    } catch (error) {
        console.error('Get item error:', error);
        res.status(500).json({ error: 'Failed to retrieve item' });
    }
});

// Update item
app.put('/api/archive/:id', async (req, res) => {
    try {
        const result = await database.updateItem(req.params.id, req.body);
        res.json({ success: true, result });
    } catch (error) {
        console.error('Update item error:', error);
        res.status(500).json({ error: 'Failed to update item' });
    }
});

// Delete item
app.delete('/api/archive/:id', async (req, res) => {
    try {
        const result = await database.deleteItem(req.params.id);
        res.json({ success: true, result });
    } catch (error) {
        console.error('Delete item error:', error);
        res.status(500).json({ error: 'Failed to delete item' });
    }
});

// Search items
app.get('/api/search', async (req, res) => {
    try {
        const { q, category, region } = req.query;

        if (!q) {
            return res.status(400).json({ error: 'Search query is required' });
        }

        const items = await database.searchItems(q, category, region);
        res.json({ success: true, items, count: items.length });
    } catch (error) {
        console.error('Search error:', error);
        res.status(500).json({ error: 'Failed to search items' });
    }
});

// Get items by category
app.get('/api/category/:category', async (req, res) => {
    try {
        const items = await database.getItemsByCategory(req.params.category);
        res.json({ success: true, items, count: items.length });
    } catch (error) {
        console.error('Get category error:', error);
        res.status(500).json({ error: 'Failed to retrieve items by category' });
    }
});

// Check for duplicate title
app.get('/api/check-duplicate/:title', async (req, res) => {
    try {
        const title = decodeURIComponent(req.params.title);
        const items = await database.getAllItems();
        const exists = items.some(item => item.title.toLowerCase() === title.toLowerCase());
        res.json({ exists });
    } catch (error) {
        console.error('Check duplicate error:', error);
        res.status(500).json({ error: 'Failed to check duplicate' });
    }
});


// Generate new story
app.post('/api/generate-story', async (req, res) => {
    try {
        const { style, context, theme, region, category } = req.body;

        if (!category) {
            return res.status(400).json({ error: 'Category is required' });
        }

        const story = await aiServices.generateStory({
            style,
            context,
            theme,
            region,
            category
        });

        res.json({ success: true, story });
    } catch (error) {
        console.error('Generate story error:', error);
        res.status(500).json({ error: 'Failed to generate story: ' + error.message });
    }
});

// Analyze style of cultural text
app.post('/api/analyze-style', async (req, res) => {
    try {
        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const analysis = await aiServices.analyzeStyle(text);
        res.json({ success: true, analysis });
    } catch (error) {
        console.error('Analyze style error:', error);
        res.status(500).json({ error: 'Failed to analyze style: ' + error.message });
    }
});

// Suggest metadata for cultural text
app.post('/api/suggest-metadata', async (req, res) => {
    try {
        const { text } = req.body;

        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const metadata = await aiServices.suggestMetadata(text);
        res.json({ success: true, metadata });
    } catch (error) {
        console.error('Suggest metadata error:', error);
        res.status(500).json({ error: 'Failed to suggest metadata: ' + error.message });
    }
});

// Enhance transcription
app.post('/api/enhance-transcription', async (req, res) => {
    try {
        const { transcription, category } = req.body;

        if (!transcription) {
            return res.status(400).json({ error: 'Transcription is required' });
        }

        const enhanced = await aiServices.enhanceTranscription(
            transcription,
            category || 'village_story'
        );

        res.json({ success: true, enhanced });
    } catch (error) {
        console.error('Enhance transcription error:', error);
        res.status(500).json({ error: 'Failed to enhance transcription: ' + error.message });
    }
});

// Serve index.html for root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`\n🎭 Cultural Memory Preserver Server Running`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`📁 Upload Directory: ${UPLOAD_DIR}`);
    console.log(`🤖 AI Services: Enabled (Gemini)`);
    console.log(`\nPress Ctrl+C to stop\n`);
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\nShutting down gracefully...');
    await database.close();
    process.exit(0);
});
