document.addEventListener('DOMContentLoaded', () => {

    /* ==========================================================
       Authentication Logic (Login & Register)
       ========================================================== */
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    
    if (document.getElementById('show-register')) {
        document.getElementById('show-register').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('login-container').classList.add('hidden');
            const regContainer = document.getElementById('register-container');
            regContainer.classList.remove('hidden');
            regContainer.classList.add('fade-in-up');
        });
    }

    if (document.getElementById('show-login')) {
        document.getElementById('show-login').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('register-container').classList.add('hidden');
            const loginContainer = document.getElementById('login-container');
            loginContainer.classList.remove('hidden');
            loginContainer.classList.add('fade-in-up');
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('login-username').value;
            const password = document.getElementById('login-password').value;
            const errorDiv = document.getElementById('login-error');
            
            try {
                const res = await fetch('/api/login', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({username, password})
                });
                const data = await res.json();
                if(res.ok) window.location.href = '/dashboard';
                else errorDiv.textContent = data.error || 'Login failed';
            } catch (err) { errorDiv.textContent = 'Network error occurred'; }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById('reg-username').value;
            const password = document.getElementById('reg-password').value;
            const msgDiv = document.getElementById('register-message');
            msgDiv.className = 'error-msg'; 
            
            try {
                const res = await fetch('/api/register', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({username, password})
                });
                const data = await res.json();
                if(res.ok) {
                    msgDiv.textContent = 'Account created successfully! Please sign in.';
                    msgDiv.className = 'error-msg success-msg';
                    registerForm.reset();
                    setTimeout(() => document.getElementById('show-login').click(), 2000);
                } else msgDiv.textContent = data.error || 'Registration failed';
            } catch (err) { msgDiv.textContent = 'Network error occurred'; }
        });
    }

    if (document.getElementById('logout-btn')) {
        document.getElementById('logout-btn').addEventListener('click', async () => {
            await fetch('/api/logout', { method: 'POST' });
            window.location.href = '/';
        });
    }

    /* ==========================================================
       E-Commerce Logic (Store, Cart, Checkout)
       ========================================================== */
    const productGrid = document.getElementById('product-grid');
    if (productGrid) {
        let cartItems = [];

        // Toast utility
        const showToast = (message, isError = false) => {
            const toast = document.getElementById('toast');
            toast.textContent = message;
            toast.style.background = isError ? 'var(--error)' : 'var(--success)';
            toast.classList.remove('hidden');
            setTimeout(() => toast.classList.add('hidden'), 3000);
        };

        // Fetch and render products
        const loadProducts = async () => {
            try {
                const res = await fetch('/api/products');
                if(!res.ok) return;
                const products = await res.json();
                
                let html = '';
                products.forEach((p, idx) => {
                    html += `
                        <div class="product-card" style="animation: fadeInUp 0.6s ease ${idx * 0.1}s backwards;">
                            <img src="${p.image_url}" alt="${p.name}" class="product-img">
                            <div class="product-info">
                                <h3 class="product-name">${p.name}</h3>
                                <p class="product-desc">${p.description}</p>
                                <div class="product-footer">
                                    <span class="product-price">$${p.price.toFixed(2)}</span>
                                    <button class="btn primary-btn add-to-cart-btn" data-id="${p.id}">Add to Cart</button>
                                </div>
                            </div>
                        </div>
                    `;
                });
                productGrid.innerHTML = html;

                // Add event listeners for Add to Cart
                document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        const productId = e.target.getAttribute('data-id');
                        await addToCart(productId);
                    });
                });
            } catch (err) { console.error('Failed to load products'); }
        };

        // Fetch and render cart
        const loadCart = async () => {
            try {
                const res = await fetch('/api/cart');
                if(!res.ok) return;
                cartItems = await res.json();
                
                // Update badge
                const count = cartItems.reduce((acc, item) => acc + item.quantity, 0);
                document.getElementById('cart-badge').textContent = count;
                
                // Render cart modal
                const container = document.getElementById('cart-items');
                if(cartItems.length === 0) {
                    container.innerHTML = '<div class="empty-cart-msg text-center">Your cart is empty</div>';
                    document.getElementById('cart-total').textContent = '$0.00';
                    return;
                }
                
                let html = '';
                let total = 0;
                cartItems.forEach(item => {
                    const lineTotal = item.price * item.quantity;
                    total += lineTotal;
                    html += `
                        <div class="cart-item">
                            <img src="${item.image_url}" class="cart-item-img">
                            <div class="cart-item-info">
                                <div class="cart-item-name">${item.name}</div>
                                <div class="cart-item-qty">Qty: ${item.quantity} x $${item.price.toFixed(2)}</div>
                            </div>
                            <button class="remove-btn" data-id="${item.cart_item_id}">Remove</button>
                        </div>
                    `;
                });
                container.innerHTML = html;
                document.getElementById('cart-total').textContent = `$${total.toFixed(2)}`;

                // Remove listeners
                document.querySelectorAll('.remove-btn').forEach(btn => {
                    btn.addEventListener('click', async (e) => {
                        const id = e.target.getAttribute('data-id');
                        await removeFromCart(id);
                    });
                });

            } catch (err) { console.error('Failed to load cart'); }
        };

        // Cart Actions
        const addToCart = async (productId) => {
            try {
                const res = await fetch('/api/cart', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({product_id: parseInt(productId)})
                });
                if(res.ok) {
                    showToast('Added to cart!');
                    await loadCart();
                }
            } catch (err) { console.error('Add to cart failed'); }
        };

        const removeFromCart = async (cartItemId) => {
            try {
                const res = await fetch('/api/cart', {
                    method: 'DELETE',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({item_id: parseInt(cartItemId)})
                });
                if(res.ok) await loadCart();
            } catch (err) { console.error('Remove from cart failed'); }
        };

        // Checkout Action
        document.getElementById('checkout-btn').addEventListener('click', async () => {
            if(cartItems.length === 0) {
                showToast('Cart is empty!', true);
                return;
            }
            try {
                const res = await fetch('/api/checkout', { method: 'POST' });
                const data = await res.json();
                if(res.ok) {
                    showToast(`Order Confirmed! ID: ${data.order_id}`);
                    document.getElementById('cart-overlay').classList.add('hidden');
                    await loadCart();
                } else {
                    showToast(data.error || 'Checkout failed', true);
                }
            } catch (err) { console.error('Checkout failed'); }
        });

        // Cart Modal Toggles
        document.getElementById('cart-btn').addEventListener('click', () => {
            document.getElementById('cart-overlay').classList.remove('hidden');
        });
        document.getElementById('close-cart').addEventListener('click', () => {
            document.getElementById('cart-overlay').classList.add('hidden');
        });
        document.getElementById('cart-overlay').addEventListener('click', (e) => {
            if(e.target === document.getElementById('cart-overlay')) {
                document.getElementById('cart-overlay').classList.add('hidden');
            }
        });

        // Init Storefront
        loadProducts();
        loadCart();
    }
});
