const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
    constructor() {
        this.db = null;
    }

    initialize() {
        return new Promise((resolve, reject) => {
            const dbPath = path.join(__dirname, 'cultural_archive.db');
            this.db = new sqlite3.Database(dbPath, (err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log('Connected to SQLite database');
                    this.createTables().then(resolve).catch(reject);
                }
            });
        });
    }

    createTables() {
        return new Promise((resolve, reject) => {
            const createTableSQL = `
                CREATE TABLE IF NOT EXISTS cultural_items (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    category TEXT NOT NULL,
                    region TEXT,
                    language TEXT,
                    dialect TEXT,
                    original_text TEXT,
                    transcription TEXT,
                    audio_path TEXT,
                    metadata TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            this.db.run(createTableSQL, (err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log('Cultural items table ready');
                    resolve();
                }
            });
        });
    }

    // Create new cultural item
    createItem(item) {
        return new Promise((resolve, reject) => {
            const sql = `
                INSERT INTO cultural_items 
                (title, category, region, language, dialect, original_text, transcription, audio_path, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;

            const params = [
                item.title,
                item.category,
                item.region || null,
                item.language || null,
                item.dialect || null,
                item.original_text || null,
                item.transcription || null,
                item.audio_path || null,
                JSON.stringify(item.metadata || {})
            ];

            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id: this.lastID, ...item });
                }
            });
        });
    }

    // Get all items
    getAllItems() {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM cultural_items ORDER BY created_at DESC';
            
            this.db.all(sql, [], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const items = rows.map(row => ({
                        ...row,
                        metadata: JSON.parse(row.metadata || '{}')
                    }));
                    resolve(items);
                }
            });
        });
    }

    // Get item by ID
    getItemById(id) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM cultural_items WHERE id = ?';
            
            this.db.get(sql, [id], (err, row) => {
                if (err) {
                    reject(err);
                } else if (!row) {
                    resolve(null);
                } else {
                    resolve({
                        ...row,
                        metadata: JSON.parse(row.metadata || '{}')
                    });
                }
            });
        });
    }

    // Search items
    searchItems(query, category = null, region = null) {
        return new Promise((resolve, reject) => {
            let sql = `
                SELECT * FROM cultural_items 
                WHERE (title LIKE ? OR original_text LIKE ? OR transcription LIKE ?)
            `;
            const params = [`%${query}%`, `%${query}%`, `%${query}%`];

            if (category) {
                sql += ' AND category = ?';
                params.push(category);
            }

            if (region) {
                sql += ' AND region = ?';
                params.push(region);
            }

            sql += ' ORDER BY created_at DESC';

            this.db.all(sql, params, (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const items = rows.map(row => ({
                        ...row,
                        metadata: JSON.parse(row.metadata || '{}')
                    }));
                    resolve(items);
                }
            });
        });
    }

    // Update item
    updateItem(id, updates) {
        return new Promise((resolve, reject) => {
            const fields = [];
            const params = [];

            Object.keys(updates).forEach(key => {
                if (key !== 'id' && key !== 'created_at') {
                    fields.push(`${key} = ?`);
                    params.push(key === 'metadata' ? JSON.stringify(updates[key]) : updates[key]);
                }
            });

            fields.push('updated_at = CURRENT_TIMESTAMP');
            params.push(id);

            const sql = `UPDATE cultural_items SET ${fields.join(', ')} WHERE id = ?`;

            this.db.run(sql, params, function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id, changes: this.changes });
                }
            });
        });
    }

    // Delete item
    deleteItem(id) {
        return new Promise((resolve, reject) => {
            const sql = 'DELETE FROM cultural_items WHERE id = ?';
            
            this.db.run(sql, [id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve({ id, changes: this.changes });
                }
            });
        });
    }

    // Get items by category
    getItemsByCategory(category) {
        return new Promise((resolve, reject) => {
            const sql = 'SELECT * FROM cultural_items WHERE category = ? ORDER BY created_at DESC';
            
            this.db.all(sql, [category], (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    const items = rows.map(row => ({
                        ...row,
                        metadata: JSON.parse(row.metadata || '{}')
                    }));
                    resolve(items);
                }
            });
        });
    }

    close() {
        return new Promise((resolve, reject) => {
            this.db.close((err) => {
                if (err) {
                    reject(err);
                } else {
                    console.log('Database connection closed');
                    resolve();
                }
            });
        });
    }
}

module.exports = new Database();
