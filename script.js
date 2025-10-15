// ===================================
// CONFIGURATION
// ===================================
const CONFIG = {
  whatsappNumber: '923237112303',
  productsPath: 'data/products.json'
};

// ===================================
// STATE
// ===================================
let products = [];
let filteredProducts = [];
let currentFilter = 'all';

// ===================================
// INITIALIZE
// ===================================
document.addEventListener('DOMContentLoaded', init);

async function init() {
  try {
    await loadProducts();
    setupEventListeners();
    renderProducts();
  } catch (error) {
    console.error('Initialization error:', error);
    showError('Failed to load products. Please refresh the page.');
  }
}

// ===================================
// LOAD PRODUCTS
// ===================================
async function loadProducts() {
  try {
    const response = await fetch(CONFIG.productsPath);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    products = await response.json();
    filteredProducts = [...products];
    console.log('✅ Loaded', products.length, 'products');
    
  } catch (error) {
    console.error('Error loading products:', error);
    throw new Error('Could not load products');
  }
}

// ===================================
// EVENT LISTENERS
// ===================================
function setupEventListeners() {
  // Filter tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', handleFilterClick);
  });
  
  // Sort select
  const sortSelect = document.getElementById('sortSelect');
  if (sortSelect) {
    sortSelect.addEventListener('change', handleSortChange);
  }
  
  // Modal overlay close
  const modalOverlay = document.querySelector('.modal-overlay');
  if (modalOverlay) {
    modalOverlay.addEventListener('click', closeModal);
  }
}

// ===================================
// FILTER PRODUCTS
// ===================================
function handleFilterClick(e) {
  const filter = e.target.dataset.filter;
  if (!filter) return;
  
  // Update active tab
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  e.target.classList.add('active');
  
  // Filter products
  currentFilter = filter;
  
  if (filter === 'all') {
    filteredProducts = [...products];
  } else {
    filteredProducts = products.filter(p => 
      p.title.toLowerCase().includes(filter.toLowerCase()) ||
      p.short_desc.toLowerCase().includes(filter.toLowerCase())
    );
  }
  
  renderProducts();
}

// ===================================
// SORT PRODUCTS
// ===================================
function handleSortChange(e) {
  const sortBy = e.target.value;
  
  switch(sortBy) {
    case 'price-low':
      filteredProducts.sort((a, b) => a.price_cents - b.price_cents);
      break;
    case 'price-high':
      filteredProducts.sort((a, b) => b.price_cents - a.price_cents);
      break;
    case 'free':
      filteredProducts.sort((a, b) => a.price_cents - b.price_cents);
      break;
    default:
      filteredProducts = [...products];
  }
  
  renderProducts();
}

// ===================================
// RENDER PRODUCTS
// ===================================
function renderProducts() {
  const grid = document.getElementById('productsGrid');
  
  if (!grid) {
    console.error('Products grid not found');
    return;
  }
  
  if (filteredProducts.length === 0) {
    grid.innerHTML = `
      <div class="loading">
        <p>No products found</p>
      </div>
    `;
    return;
  }
  
  grid.innerHTML = filteredProducts.map(product => createProductCard(product)).join('');
  
  // Add click listeners
  document.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', () => {
      const productId = card.dataset.productId;
      const product = products.find(p => p.id === productId);
      if (product) {
        openProductModal(product);
      }
    });
  });
}

// ===================================
// CREATE PRODUCT CARD
// ===================================
function createProductCard(product) {
  const price = product.price_cents === 0 
    ? 'FREE' 
    : `₹${(product.price_cents / 100).toFixed(0)}`;
  
  const isFree = product.price_cents === 0;
  
  return `
    <div class="product-card" data-product-id="${product.id}">
      <img 
        src="${product.thumb}" 
        alt="${product.title}" 
        class="product-thumb"
        onerror="this.style.background='linear-gradient(135deg, #667eea 0%, #764ba2 100%)'; this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22400%22%3E%3C/svg%3E';"
      >
      <div class="product-info">
        ${isFree ? '<span class="product-badge">FREE</span>' : ''}
        <h3 class="product-title">${product.title}</h3>
        <div class="product-price ${isFree ? 'free' : ''}">${price}</div>
      </div>
    </div>
  `;
}

// ===================================
// OPEN PRODUCT MODAL
// ===================================
function openProductModal(product) {
  const modal = document.getElementById('productModal');
  const modalContent = document.getElementById('modalContent');
  
  if (!modal || !modalContent) return;
  
  const price = product.price_cents === 0 
    ? 'FREE' 
    : `₹${(product.price_cents / 100).toFixed(0)}`;
  
  const isFree = product.price_cents === 0;
  
  // Generate unique code
  const uniqueCode = generateUniqueCode(product.id);
  
  // WhatsApp messages
  const buyMessage = createBuyMessage(product, uniqueCode);
  const referralMessage = createReferralMessage(product, uniqueCode);
  
  const buyWhatsAppUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(buyMessage)}`;
  const referralWhatsAppUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(referralMessage)}`;
  
  modalContent.innerHTML = `
    <button class="modal-close" onclick="closeModal()">×</button>
    
    <img 
      src="${product.thumb}" 
      alt="${product.title}" 
      class="modal-product-img"
      onerror="this.style.background='linear-gradient(135deg, #667eea 0%, #764ba2 100%)';"
    >
    
    <h2 class="modal-product-title">${product.title}</h2>
    <p class="modal-product-desc">${product.short_desc}</p>
    <p style="color: var(--text-light); margin-bottom: 20px;">${product.description}</p>
    
    <div class="modal-product-price">${price}</div>
    
    <div class="modal-actions">
      ${isFree ? `
        <a href="${buyWhatsAppUrl}" target="_blank" class="btn-large btn-primary">
          📥 Download FREE Now
        </a>
        <p class="action-note">Click to get instant download link via WhatsApp</p>
      ` : `
        <a href="${buyWhatsAppUrl}" target="_blank" class="btn-large btn-primary">
          💳 Buy Now via WhatsApp
        </a>
        <a href="${referralWhatsAppUrl}" target="_blank" class="btn-large btn-outline">
          🎁 Unlock FREE by Sharing
        </a>
        
        <div style="background: var(--bg-light); padding: 16px; border-radius: 12px; margin-top: 16px; font-size: 13px;">
          <strong>📋 Your Unique Code:</strong>
          <div style="background: white; padding: 8px; border-radius: 6px; font-family: monospace; font-weight: 700; margin-top: 8px; font-size: 14px; color: var(--primary);">
            ${uniqueCode}
          </div>
          <p style="margin-top: 8px; color: var(--text-light);">
            Copy this code and send via WhatsApp after payment or completing referrals
          </p>
        </div>
      `}
    </div>
  `;
  
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
}

// ===================================
// CLOSE MODAL
// ===================================
function closeModal() {
  const modal = document.getElementById('productModal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

window.closeModal = closeModal;

// ===================================
// GENERATE UNIQUE CODE
// ===================================
function generateUniqueCode(productId) {
  const timestamp = Date.now().toString(36).toUpperCase();
  const productCode = productId.replace('prod_', 'P');
  return `${productCode}-${timestamp}`;
}

// ===================================
// CREATE WHATSAPP MESSAGES
// ===================================
function createBuyMessage(product, code) {
  const price = product.price_cents === 0 
    ? 'FREE' 
    : `₹${(product.price_cents / 100).toFixed(0)}`;
  
  if (product.price_cents === 0) {
    return `Hi! I want to DOWNLOAD this FREE product:

📦 *${product.title}*
💰 Price: FREE

🔐 *Code:* ${code}

Please send me the download link. Thank you!`;
  }
  
  return `Hi! I want to BUY this product:

📦 *${product.title}*
💰 Price: ${price}

🔐 *Unique Code:* ${code}

I will send the payment screenshot in the next message.`;
}

function createReferralMessage(product, code) {
  return `Hi! I want to UNLOCK this product by sharing:

📦 *${product.title}*
🎁 I want to unlock this FREE by referring friends

🔐 *Code:* ${code}

Please tell me how many referrals I need and give me my unique referral link. Thank you!`;
}

// ===================================
// ERROR HANDLING
// ===================================
function showError(message) {
  const grid = document.getElementById('productsGrid');
  if (grid) {
    grid.innerHTML = `
      <div class="loading">
        <div style="font-size: 48px; margin-bottom: 16px;">⚠️</div>
        <p>${message}</p>
        <button class="btn-primary" onclick="location.reload()" style="margin-top: 16px;">
          Retry
        </button>
      </div>
    `;
  }
}

// ===================================
// CONSOLE INFO
// ===================================
console.log('%c🎬 CreatorHub', 'font-size: 20px; font-weight: bold; color: #6366f1;');
console.log('Simple product store initialized');
console.log('WhatsApp:', CONFIG.whatsappNumber);