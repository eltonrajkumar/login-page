import sqlite3
import os

def init_db():
    db_path = os.path.join(os.path.dirname(__file__), 'database.db')
    conn = sqlite3.connect(db_path)
    c = conn.cursor()
    c.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL
        )
    ''')
    c.execute('''
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            price REAL NOT NULL,
            image_url TEXT
        )
    ''')
    c.execute('''
        CREATE TABLE IF NOT EXISTS cart_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            product_id INTEGER,
            quantity INTEGER DEFAULT 1,
            FOREIGN KEY(user_id) REFERENCES users(id),
            FOREIGN KEY(product_id) REFERENCES products(id)
        )
    ''')
    
    # Pre-populate products if empty
    c.execute('SELECT COUNT(*) FROM products')
    if c.fetchone()[0] == 0:
        dummy_products = [
            ("Nexus Pro Laptop", "A high-performance machine for professionals. 16GB RAM, 1TB SSD.", 1299.99, "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=500&q=80"),
            ("Nexus Noise-Cancelling Headphones", "Industry leading noise cancellation. 30 hours of battery life.", 299.99, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80"),
            ("Nexus 4K Monitor", "Stunning 27-inch 4K UHD display with 144Hz refresh rate.", 499.50, "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=500&q=80"),
            ("Nexus Mechanical Keyboard", "Tactile switches, RGB backlight, and aircraft-grade aluminum frame.", 149.00, "https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=500&q=80"),
            ("Nexus Smartwatch", "Track your health, receive notifications, and look stylish.", 199.99, "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80"),
            ("Nexus Wireless Mouse", "Ergonomic design with ultra-fast lightspeed wireless technology.", 79.99, "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=500&q=80")
        ]
        c.executemany('INSERT INTO products (name, description, price, image_url) VALUES (?, ?, ?, ?)', dummy_products)
        
    conn.commit()
    conn.close()
    print("Database expanded and populated successfully at", db_path)

if __name__ == '__main__':
    init_db()
