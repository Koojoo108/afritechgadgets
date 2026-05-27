/* ============================================
   AfriTech Gadgets — Vanilla JS App
   ============================================ */

// --- Paystack test public key (replace with your own) ---
const PAYSTACK_PUBLIC_KEY = "pk_test_30b47428d0aa798a952edb4c0c8523640f330e2e";

// --- OpenAI API integration ---
const AI_SYSTEM_PROMPT = "You are AfriTech AI, a brilliant technical advisor for the AfriTech Gadgets storefront. You must answer everything authoritatively regarding: 1) Store operations (Free shipping on orders over ₦50,000, continental delivery). 2) Production and content creator equipment (mics, audio interfaces, cameras, lighting). 3) Reliable power setups (solar generators, continuous inverters for erratic local power grids). 4) High-fidelity computing hardware specs. Keep answers punchy, realistic, helpful, and technically accurate.";
let conversationHistory = [];
conversationHistory.push({ role: "system", content: AI_SYSTEM_PROMPT });

// --- Product catalogue ---
const PRODUCTS = [
  { id: 1, name: "SAMSUNG TV", price: 450000, image: "/Images/product1.png", quantity: 1 },
  { id: 2, name: "PIXEL 4a",          price: 120000, image: "/Images/product2.png", quantity: 1 },
  { id: 3, name: "PS 5",                price: 650000, image: "/Images/product3.png", quantity: 1 },
  { id: 4, name: "MACBOOK AIR",         price: 950000, image: "/Images/product4.png", quantity: 1 },
  { id: 5, name: "APPLE WATCH",       price: 450000, image: "/Images/product5.png", quantity: 1 },
  { id: 6, name: "AIRPODS",             price: 150000, image: "/Images/product6.png", quantity: 1 },
  { id: 7, name: "Iphone 17",           price: 17000,  image: "/Images/Iphone 17.jpg", quantity: 1 },
  { id: 8, name: "PHONE STAND",         price: 200,    image: "/Images/PHONE STAND.jpg", quantity: 1 },
];

// --- State ---
let cart = [];
let customer = { fullName: "", email: "", phone: "" };

// --- DOM refs ---
const $ = (id) => document.getElementById(id);
const productsGrid = $("productsGrid");
const cartCountEl  = $("cartCount");
const cartModal    = $("cartModal");
const careersModal = $("careersModal");
const pressModal   = $("pressModal");
const summaryModal = $("summaryModal");
const blogModal    = $("blogModal");

// --- Helpers ---
const formatCedi = (n) => "¢" + n.toLocaleString("en-GH");
const findProduct = (id) => PRODUCTS.find((p) => p.id === id);
const findInCart = (id) => cart.find((i) => i.id === id);

/* ----------------------------------------
   BLOG & REAL-TIME INTEGRATION
---------------------------------------- */
async function fetchRealTimeBlog(query = "African tech") {
  const contentEl = $("blogContent");
  contentEl.innerHTML = `
    <div class="loading-state">
      <div class="emoji" style="font-size: 2rem; animation: rotate 2s linear infinite;">⏳</div>
      <p>Fetching real-time updates from ${query} ecosystems...</p>
    </div>`;

  // We use multiple sources for resilience
  const feeds = [
    "https://www.itnewsafrica.com/feed/",
    "https://disrupt-africa.com/feed/"
  ];
  
  // Try each feed until one works
  for (const rssUrl of feeds) {
    try {
      // Try Feed2JSON first (Standards-based)
      const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
      const response = await fetch(proxyUrl);
      const data = await response.json();

      if (data.status === "ok" && data.items.length > 0) {
        contentEl.innerHTML = data.items.slice(0, 5).map(item => `
          <article class="blog-article">
            <h4>${item.title}</h4>
            <div class="meta">${new Date(item.pubDate).toLocaleDateString()} · ${item.author || 'AfriTech Pulse'}</div>
            <p>${item.description.replace(/<[^>]*>/g, '').substring(0, 160)}...</p>
            <a href="${item.link}" target="_blank" class="read-more-link">Read full story on ${new URL(item.link).hostname.replace('www.', '')} →</a>
          </article>
        `).join("");
        return; // Success!
      }
    } catch (e) {
      console.warn(`Failed to fetch ${rssUrl}, trying next...`, e);
    }
  }

  // Final fallback: Curated Local Stories if network fails
  contentEl.innerHTML = `
    <div class="fallback-notice" style="padding: 1rem; background: var(--cream); border-radius: 12px; margin-bottom: 1.5rem; font-size: 0.9rem; color: var(--orange-deep);">
      <strong>Notice:</strong> Showing curated highlights while we refresh our live connection.
    </div>
    <article class="blog-article">
      <h4>How Smart Devices are Shaping African Cities</h4>
      <div class="meta">Featured Story · AfriTech Editorial</div>
      <p>From Lagos to Nairobi, IoT devices are streamlining traffic, improving safety, and enabling the next generation of urban innovators...</p>
      <a href="#" class="read-more-link">Stay tuned for the full report →</a>
    </article>
    <article class="blog-article">
      <h4>The Rise of Portable Solar Solutions</h4>
      <div class="meta">Tech Trends · Energy Focus</div>
      <p>As remote work grows, the demand for high-capacity portable power stations is surging across West Africa...</p>
      <a href="#" class="read-more-link">Coming soon →</a>
    </article>
  `;
}

function openBlog(title) {
  $("blogModalTitle").textContent = title;
  openModal(blogModal);
  fetchRealTimeBlog();
}

/* ----------------------------------------
   PRODUCT RENDERING
---------------------------------------- */
function renderProducts() {
  productsGrid.innerHTML = PRODUCTS.map((p) => `
    <article class="product-card" data-id="${p.id}">
      <div class="product-image">
        <img src="${p.image}" alt="${p.name}" />
      </div>
      <div class="product-info">
        <h3 class="product-name">${p.name}</h3>
        <div class="product-price">${formatCedi(p.price)}</div>
        <button class="btn btn-primary add-btn" data-id="${p.id}">Add to Cart</button>
      </div>
    </article>
  `).join("");

  productsGrid.querySelectorAll(".add-btn").forEach((btn) => {
    btn.addEventListener("click", () => toggleCart(Number(btn.dataset.id)));
  });
}

function refreshProductButtons() {
  productsGrid.querySelectorAll(".add-btn").forEach((btn) => {
    const id = Number(btn.dataset.id);
    const inCart = !!findInCart(id);
    btn.textContent = inCart ? "Remove from Cart" : "Add to Cart";
    btn.classList.toggle("btn-added", inCart);
  });
}

/* ----------------------------------------
   CART OPERATIONS
---------------------------------------- */
function toggleCart(id) {
  findInCart(id) ? removeFromCart(id) : addToCart(id);
}

function addToCart(id) {
  const product = findProduct(id);
  if (!product) return;
  cart.push({ ...product, quantity: 1 });
  updateUI();
}

function removeFromCart(id) {
  cart = cart.filter((i) => i.id !== id);
  updateUI();
}

function changeQty(id, delta) {
  const item = findInCart(id);
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  updateUI();
}

function updateCartCount() {
  const total = cart.reduce((sum, i) => sum + i.quantity, 0);
  cartCountEl.textContent = total;
}

function calculateTotal() {
  return cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
}

function renderCartItems() {
  const container = $("cartItems");
  if (cart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="emoji">🛒</div>
        <p>Your cart is empty.<br/>Browse our gadgets and add some!</p>
      </div>`;
  } else {
    container.innerHTML = cart.map((i) => `
      <div class="cart-item" data-id="${i.id}">
        <div class="cart-item-img">
          <img src="${i.image}" alt="${i.name}" />
        </div>
        <div class="cart-item-info">
          <h5>${i.name}</h5>
          <div class="price">${formatCedi(i.price * i.quantity)}</div>
        </div>
        <div class="cart-item-actions">
          <button class="qty-btn" data-action="dec" data-id="${i.id}">−</button>
          <span class="qty-val">${i.quantity}</span>
          <button class="qty-btn" data-action="inc" data-id="${i.id}">+</button>
          <button class="remove-btn" data-action="rm" data-id="${i.id}" title="Remove">×</button>
        </div>
      </div>
    `).join("");

    container.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        if (btn.dataset.action === "inc") changeQty(id, +1);
        if (btn.dataset.action === "dec") changeQty(id, -1);
        if (btn.dataset.action === "rm")  removeFromCart(id);
      });
    });
  }

  const total = calculateTotal();
  $("cartSubtotal").textContent = formatCedi(total);
  $("cartTotal").textContent    = formatCedi(total);
}

function updateUI() {
  updateCartCount();
  renderCartItems();
  refreshProductButtons();
}

/* ----------------------------------------
   MODAL CONTROLS
---------------------------------------- */
function openModal(el)  { el.classList.add("active"); el.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
function closeModal(el) { el.classList.remove("active"); el.setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }

$("cartBtn").addEventListener("click", () => { renderCartItems(); openModal(cartModal); });
$("closeCart").addEventListener("click", () => closeModal(cartModal));
$("continueShopping").addEventListener("click", () => closeModal(cartModal));
$("careersLink").addEventListener("click", (e) => { e.preventDefault(); openModal(careersModal); });
$("pressLink").addEventListener("click", (e) => { e.preventDefault(); openModal(pressModal); });
$("blogBtn1").addEventListener("click", () => openBlog("African Smart Cities"));
$("blogBtn2").addEventListener("click", () => openBlog("Creator Tech Trends"));
$("closeCareers").addEventListener("click", () => closeModal(careersModal));
$("closeCareersTop").addEventListener("click", () => closeModal(careersModal));
$("closePress").addEventListener("click", () => closeModal(pressModal));
$("closePressTop").addEventListener("click", () => closeModal(pressModal));
$("closeBlog").addEventListener("click", () => closeModal(blogModal));
$("closeBlogTop").addEventListener("click", () => closeModal(blogModal));
careersModal.addEventListener("click", (e) => { if (e.target === careersModal) closeModal(careersModal); });
pressModal.addEventListener("click", (e) => { if (e.target === pressModal) closeModal(pressModal); });
cartModal.addEventListener("click", (e) => { if (e.target === cartModal) closeModal(cartModal); });
blogModal.addEventListener("click", (e) => { if (e.target === blogModal) closeModal(blogModal); });
summaryModal.addEventListener("click", (e) => { if (e.target === summaryModal) closeModal(summaryModal); });

// Mobile nav toggle
$("menuToggle").addEventListener("click", () => $("navLinks").classList.toggle("open"));
document.querySelectorAll(".nav-links a").forEach((a) =>
  a.addEventListener("click", () => $("navLinks").classList.remove("open"))
);

/* ----------------------------------------
   FORM VALIDATION
---------------------------------------- */
const FIELDS = ["fullName", "email", "phone"];

function validateField(name) {
  const input = $(name);
  const err   = $("err-" + name);
  const value = input.value.trim();
  let message = "";

  if (!value) {
    message = "This field is required.";
  } else if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    message = "Please enter a valid email address.";
  } else if (name === "phone" && !/^\+?[0-9\s\-()]{10,15}$/.test(value)) {
    message = "Enter a valid phone number (10–15 digits).";
  }

  input.classList.toggle("invalid", !!message);
  err.textContent = message;
  return !message;
}

function validateForm() {
  return FIELDS.map(validateField).every(Boolean);
}

FIELDS.forEach((name) => {
  $(name).addEventListener("blur", () => validateField(name));
  $(name).addEventListener("input", () => {
    if ($(name).classList.contains("invalid")) validateField(name);
  });
});

/* ----------------------------------------
   CHECKOUT + PAYSTACK
---------------------------------------- */
$("checkoutBtn").addEventListener("click", () => {
  if (cart.length === 0) {
    alert("Your cart is empty. Add some gadgets first!");
    return;
  }
  if (!validateForm()) return;

  customer = {
    fullName: $("fullName").value.trim(),
    email:    $("email").value.trim(),
    phone:    $("phone").value.trim(),
  };

  closeModal(cartModal);
  initializePaystack();
});

function initializePaystack() {
  const total = calculateTotal();

  // Guard: if Paystack script failed to load or key not set, fall back to mock success
  if (typeof PaystackPop === "undefined" || PAYSTACK_PUBLIC_KEY.includes("YOUR_TEST")) {
    console.warn("Paystack not configured — simulating successful payment.");
    setTimeout(() => showSummaryModal(total), 1500); // Simulate network delay
    return;
  }

  const handler = PaystackPop.setup({
    key: PAYSTACK_PUBLIC_KEY,
    email: customer.email,
    amount: Math.round(total * 100), // amount in pesewas
    currency: "GHS",
    metadata: {
      custom_fields: [
        { display_name: "Full Name",    variable_name: "full_name",    value: customer.fullName },
        { display_name: "Phone Number", variable_name: "phone_number", value: customer.phone },
      ],
    },
    callback: (response) => {
      console.log("Payment success:", response.reference);
      showSummaryModal(total);
    },
    onClose: () => {
      alert("Transaction was not completed.");
    },
  });
  handler.openIframe();
}

/* ----------------------------------------
   SUMMARY MODAL
---------------------------------------- */
function showSummaryModal(total) {
  $("summaryGreeting").textContent =
    `Thank you, ${customer.fullName.split(" ")[0]}! Your order has been confirmed.`;

  $("summaryList").innerHTML = cart.map((i) => `
    <div class="row">
      <span style="display: flex; align-items: center; gap: 0.5rem;">
        <img src="${i.image}" alt="${i.name}" style="width: 24px; height: 24px; object-fit: contain;" />
        ${i.name} × ${i.quantity}
      </span>
      <strong>${formatCedi(i.price * i.quantity)}</strong>
    </div>
  `).join("");

  $("summaryTotal").textContent = formatCedi(total);
  openModal(summaryModal);
}

$("summaryOk").addEventListener("click", () => {
  closeModal(summaryModal);
  cart = [];
  customer = { fullName: "", email: "", phone: "" };
  $("checkoutForm").reset();
  updateUI();
  window.scrollTo({ top: 0, behavior: "smooth" });
  setTimeout(() => window.location.reload(), 300);
});

/* ----------------------------------------
   BOOT
---------------------------------------- */
renderProducts();
updateUI();

/* ----------------------------------------
   AFRITECH AI LIVE CHAT ASSISTANT
---------------------------------------- */
let aiChatFab, aiChatPanel, aiCloseBtn, aiChatForm, aiChatInput, aiChatMessages, aiChatSuggestions;
let aiWelcomeSent = false;

function initAiChat() {
  // 1. Dynamic DOM Check & Creation
  if (!$("aiChatPanel")) {
    const widget = document.createElement("div");
    widget.className = "ai-chat-widget";
    widget.setAttribute("aria-live", "polite");
    widget.innerHTML = `
      <button id="aiChatFab" class="ai-chat-fab" aria-label="Open AfriTech AI Advisor">
        <span class="ai-chat-icon">🤖</span>
        <span class="ai-chat-fab-label">AfriTech AI</span>
      </button>

      <section class="ai-chat-panel" id="aiChatPanel" aria-label="AfriTech AI Advisor chat panel" aria-hidden="true">
        <header class="ai-chat-header">
          <div>
            <p class="ai-chat-name">AfriTech AI Advisor</p>
            <p class="ai-chat-subtitle">Ask about shipping, audio gear, solar power, or creator tech.</p>
          </div>
          <button class="ai-chat-close" id="aiCloseBtn" aria-label="Close assistant">×</button>
        </header>

        <div class="ai-chat-body">
          <div class="ai-chat-messages" id="aiChatMessages"></div>
          <div class="ai-quick-suggestions" id="aiChatSuggestions">
            <button type="button" class="ai-chip">Shipping info</button>
            <button type="button" class="ai-chip">Audio setup help</button>
            <button type="button" class="ai-chip">Solar/Power options</button>
          </div>
        </div>

        <form class="ai-chat-input-bar" id="aiChatForm">
          <input type="text" id="aiChatInput" placeholder="Start typing your question..." autocomplete="off" aria-label="Chat input" />
          <button type="submit" class="btn btn-primary">Send</button>
        </form>
      </section>
    `;
    document.body.appendChild(widget);
  }

  // Assign DOM refs
  aiChatFab         = $("aiChatFab");
  aiChatPanel       = $("aiChatPanel");
  aiCloseBtn        = $("aiCloseBtn");
  aiChatForm        = $("aiChatForm");
  aiChatInput       = $("aiChatInput");
  aiChatMessages    = $("aiChatMessages");
  aiChatSuggestions = $("aiChatSuggestions");

  // Event Listeners
  aiChatFab.addEventListener("click", () => {
    aiChatPanel.classList.contains("active") ? closeAiChat() : openAiChat();
  });

  aiCloseBtn.addEventListener("click", closeAiChat);

  aiChatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendAiMessage(aiChatInput.value);
  });

  aiChatSuggestions.querySelectorAll(".ai-chip").forEach((chip) => {
    chip.addEventListener("click", () => handleAiQuery(chip.textContent));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && aiChatPanel.classList.contains("active")) closeAiChat();
  });

  aiChatInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && !aiChatInput.value) {
      e.preventDefault();
      openAiChat();
    }
  });
}

function appendAiMessage(text, sender = "ai") {
  const messageEl = document.createElement("div");
  messageEl.className = `ai-chat-message ${sender}`;
  messageEl.innerHTML = sender === "user"
    ? `<strong>You:</strong> ${text}`
    : `<strong>AfriTech AI:</strong> ${text}`;
  aiChatMessages.appendChild(messageEl);
  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}

function appendLoadingBubble() {
  const loadingEl = document.createElement("div");
  loadingEl.id = "aiLoadingBubble";
  loadingEl.className = "ai-chat-message ai";
  loadingEl.innerHTML = `<strong>AfriTech AI:</strong> <span class="ai-loading-text">Thinking...</span>`;
  aiChatMessages.appendChild(loadingEl);
  aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
}

function removeLoadingBubble() {
  const loadingEl = $("aiLoadingBubble");
  if (loadingEl) loadingEl.remove();
}

async function fetchAIResponse(userText) {
  conversationHistory.push({ role: "user", content: userText });
  appendLoadingBubble();

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: conversationHistory,
      }),
    });

    const contentType = response.headers.get("content-type") || "";
    let data;

    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      throw new Error(`Unexpected server response (${response.status}): ${text.slice(0, 200)}`);
    }

    if (!response.ok) {
      throw new Error(data?.error || `Server error ${response.status}`);
    }

    const aiText = data?.choices?.[0]?.message?.content;
    removeLoadingBubble();

    if (!aiText) {
      appendAiMessage("AfriTech AI could not retrieve a response. Please try again.", "ai");
      return;
    }

    conversationHistory.push({ role: "assistant", content: aiText });
    appendAiMessage(aiText, "ai");
  } catch (error) {
    removeLoadingBubble();
    appendAiMessage("There was a problem connecting to the AI service. Please try again.", "ai");
    console.error("AI fetch error:", error);
  }
}

function openAiChat() {
  aiChatPanel.classList.add("active");
  aiChatPanel.setAttribute("aria-hidden", "false");
  if (!aiWelcomeSent) {
    appendAiMessage("Hello! I’m AfriTech AI Advisor. Ask me about shipping, creator gear, solar backup, or hardware recommendations.", "ai");
    aiWelcomeSent = true;
  }
  setTimeout(() => aiChatInput.focus(), 200);
}

function closeAiChat() {
  aiChatPanel.classList.remove("active");
  aiChatPanel.setAttribute("aria-hidden", "true");
}

function handleAiQuery(query) {
  aiChatInput.value = query;
  aiChatInput.focus();
  sendAiMessage(query);
}

function sendAiMessage(rawText) {
  const text = rawText.trim();
  if (!text) return;
  appendAiMessage(text, "user");
  aiChatInput.value = "";
  fetchAIResponse(text);
}

// Initialize on load
initAiChat();
