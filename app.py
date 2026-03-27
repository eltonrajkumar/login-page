from flask import Flask, request, jsonify, session, render_template, redirect, url_for
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import os

app = Flask(__name__)
# Secure secret key for session management
app.secret_key = os.urandom(24) 
DB_PATH = os.path.join(os.path.dirname(__file__), 'database.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

@app.route('/')
def index():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    if 'user_id' not in session:
        return redirect(url_for('index'))
    return render_template('dashboard.html', username=session.get('username'))

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({'error': 'Username and password are required'}), 400
        
    hash_pw = generate_password_hash(password)
    
    conn = get_db_connection()
    c = conn.cursor()
    try:
        c.execute('INSERT INTO users (username, password_hash) VALUES (?, ?)', (username, hash_pw))
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'error': 'Username already exists'}), 409
        
    conn.close()
    return jsonify({'message': 'Registration successful'}), 201

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    conn = get_db_connection()
    user = conn.execute('SELECT * FROM users WHERE username = ?', (username,)).fetchone()
    conn.close()
    
    if user and check_password_hash(user['password_hash'], password):
        session['user_id'] = user['id']
        session['username'] = user['username']
        return jsonify({'message': 'Login successful'}), 200
    
    return jsonify({'error': 'Invalid username or password'}), 401

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({'message': 'Logged out successfully'}), 200

@app.route('/api/products', methods=['GET'])
def get_products():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
    conn = get_db_connection()
    products = conn.execute('SELECT * FROM products').fetchall()
    conn.close()
    return jsonify([dict(p) for p in products]), 200

@app.route('/api/cart', methods=['GET', 'POST', 'DELETE'])
def handle_cart():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
        
    user_id = session['user_id']
    conn = get_db_connection()
    
    if request.method == 'GET':
        query = '''
            SELECT c.id as cart_item_id, c.quantity, p.id as product_id, p.name, p.price, p.image_url 
            FROM cart_items c
            JOIN products p ON c.product_id = p.id
            WHERE c.user_id = ?
        '''
        items = conn.execute(query, (user_id,)).fetchall()
        conn.close()
        return jsonify([dict(i) for i in items]), 200
        
    elif request.method == 'POST':
        data = request.json
        product_id = data.get('product_id')
        
        existing = conn.execute('SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?', (user_id, product_id)).fetchone()
        if existing:
            conn.execute('UPDATE cart_items SET quantity = quantity + 1 WHERE id = ?', (existing['id'],))
        else:
            conn.execute('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, 1)', (user_id, product_id))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Added to cart'}), 200
        
    elif request.method == 'DELETE':
        item_id = request.json.get('item_id')
        if item_id:
            conn.execute('DELETE FROM cart_items WHERE id = ? AND user_id = ?', (item_id, user_id))
        else:
            conn.execute('DELETE FROM cart_items WHERE user_id = ?', (user_id,))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Cart updated'}), 200

@app.route('/api/checkout', methods=['POST'])
def checkout():
    if 'user_id' not in session:
        return jsonify({'error': 'Unauthorized'}), 401
        
    user_id = session['user_id']
    conn = get_db_connection()
    items = conn.execute('SELECT * FROM cart_items WHERE user_id = ?', (user_id,)).fetchall()
    if not items:
        conn.close()
        return jsonify({'error': 'Cart is empty'}), 400
        
    conn.execute('DELETE FROM cart_items WHERE user_id = ?', (user_id,))
    conn.commit()
    conn.close()
    
    import uuid
    order_id = str(uuid.uuid4()).split('-')[0].upper()
    return jsonify({'message': 'Checkout successful!', 'order_id': order_id}), 200

if __name__ == '__main__':
    app.run(debug=True, port=5000)
