'use strict';

// AURA STORE — DummyJSON API, filters, cart and contact form
const API_URL = 'https://dummyjson.com/products?limit=0&select=id,title,category,price,rating,thumbnail,images,discountPercentage';
let products = [];
let activeCategory = '';
let visibleLimit = 8;

const grid = document.getElementById('product-grid');
const searchInput = document.getElementById('search');
const sortSelect = document.getElementById('sort');
const countLabel = document.getElementById('product-count');
const loadMoreButton = document.getElementById('load-more');
const toast = document.getElementById('toast');

document.addEventListener('DOMContentLoaded', () => {
  if (window.AOS) AOS.init({ duration: 750, once: true, offset: 65 });
  setupNavigation();
  setupFilters();
  setupContactForm();
  updateCartCount();
  loadProducts();
});

function setupNavigation() {
  const button = document.getElementById('menu-btn');
  const nav = document.getElementById('nav-links');
  button.addEventListener('click', () => {
    const opened = nav.classList.toggle('open');
    button.setAttribute('aria-expanded', String(opened));
    button.textContent = opened ? '×' : '☰';
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    button.setAttribute('aria-expanded', 'false');
    button.textContent = '☰';
  }));
}

function setupFilters() {
  document.getElementById('filter-tabs').addEventListener('click', event => {
    const chip = event.target.closest('[data-category]');
    if (!chip) return;
    activeCategory = chip.dataset.category;
    document.querySelectorAll('.filter-chip').forEach(item => item.classList.toggle('selected', item === chip));
    visibleLimit = 8;
    renderProducts();
  });
  searchInput.addEventListener('input', () => { visibleLimit = 8; renderProducts(); });
  sortSelect.addEventListener('change', renderProducts);
  loadMoreButton.addEventListener('click', () => { visibleLimit += 8; renderProducts(); });
}

async function loadProducts() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error(`API error: ${response.status}`);
    const data = await response.json();
    products = Array.isArray(data.products) ? data.products : [];
    renderProducts();
  } catch (error) {
    console.error('Mahsulotlarni yuklashda xatolik:', error);
    grid.innerHTML = '<p class="loading">Mahsulotlarni yuklab bo‘lmadi. Internet aloqasini tekshirib, sahifani yangilang.</p>';
    countLabel.textContent = 'API BILAN ULANISHDA XATOLIK';
    loadMoreButton.hidden = true;
  }
}

function getFilteredProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const result = products.filter(product => {
    const matchesText = product.title.toLocaleLowerCase().includes(query);
    const matchesCategory = !activeCategory || product.category.toLowerCase().includes(activeCategory);
    return matchesText && matchesCategory;
  });
  if (sortSelect.value === 'low') result.sort((a, b) => a.price - b.price);
  if (sortSelect.value === 'high') result.sort((a, b) => b.price - a.price);
  if (sortSelect.value === 'rating') result.sort((a, b) => b.rating - a.rating);
  return result;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function renderProducts() {
  const filtered = getFilteredProducts();
  const visible = filtered.slice(0, visibleLimit);
  countLabel.textContent = `${filtered.length} TA MAHSULOT TOPILDI`;
  loadMoreButton.hidden = visibleLimit >= filtered.length;
  if (!visible.length) {
    grid.innerHTML = '<p class="loading">Mos mahsulot topilmadi. Boshqa so‘z bilan qidirib ko‘ring.</p>';
    if (window.AOS) AOS.refresh();
    return;
  }
  grid.innerHTML = visible.map(product => {
    const title = escapeHTML(product.title);
    const category = escapeHTML(product.category.replaceAll('-', ' '));
    const image = escapeHTML(product.thumbnail || product.images?.[0] || '');
    const rating = Number(product.rating || 0).toFixed(1);
    const price = Number(product.price || 0).toFixed(2);
    return `<article class="product-card" data-aos="fade-up">
      <div class="product-image"><span class="product-tag">AURA SELECT</span>
        <img src="${image}" alt="${title}" loading="lazy" onerror="this.src='https://placehold.co/400x400/e4e2d9/777?text=AURA'">
        <button class="add-btn" type="button" data-add="${product.id}" aria-label="${title} savatga qo'shish">+</button>
      </div>
      <div class="product-info"><div class="product-top"><span class="product-name" title="${title}">${title}</span><span class="product-rating">★ ${rating}</span></div>
      <div class="product-category">${category}</div><div class="product-price">$${price}</div></div></article>`;
  }).join('');
  if (window.AOS) AOS.refresh();
}

function getCart() {
  try { return JSON.parse(localStorage.getItem('aura-cart') || '[]'); }
  catch { return []; }
}
function updateCartCount() {
  const total = getCart().reduce((sum, item) => sum + item.quantity, 0);
  document.getElementById('cart-count').textContent = total;
}
function addToCart(productId) {
  const product = products.find(item => item.id === productId);
  if (!product) return;
  const cart = getCart();
  const existing = cart.find(item => item.id === productId);
  if (existing) existing.quantity += 1;
  else cart.push({ id: product.id, title: product.title, price: product.price, quantity: 1 });
  localStorage.setItem('aura-cart', JSON.stringify(cart));
  updateCartCount();
  showToast('Mahsulot savatga qo‘shildi!');
}
grid.addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (button) addToCart(Number(button.dataset.add));
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('show'), 2200);
}

function setupContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const name = form.elements.name.value.trim();
    status.textContent = `Rahmat, ${name}! Xabaringiz demo rejimida qabul qilindi.`;
    status.classList.add('success');
    form.reset();
  });
}
