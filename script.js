const STAFF_PASSWORD = "cobbleverse2000brasil";
const PIX_KEY = "71991040271";

const STORAGE = {
  users: "cv_users_v1",
  skins: "cv_skins_v1",
  orders: "cv_orders_v1",
  session: "cv_session_v1"
};

const GEMS_PACKS = [
  { gems: 500,   price: "R$ 4,90",  bonus: null },
  { gems: 1200,  price: "R$ 9,90",  bonus: "+20%" },
  { gems: 2500,  price: "R$ 19,90", bonus: "+25%" },
  { gems: 5500,  price: "R$ 39,90", bonus: "+37%" },
  { gems: 12000, price: "R$ 79,90", bonus: "+50%", best: true },
  { gems: 50000, price: "R$ 249,90", bonus: "+100%" }
];

let users = [];
let skins = [];
let orders = [];
let currentUser = null;
let isStaff = false;
let currentCategory = "all";
let searchTerm = "";
let editingId = null;
let selectedPack = null;
let currentImageData = ""; // guarda a imagem (base64 ou url)

function init() {
  loadAll();
  setupEvents();
  checkSession();
}

function loadAll() {
  users = JSON.parse(localStorage.getItem(STORAGE.users) || "[]");
  skins = JSON.parse(localStorage.getItem(STORAGE.skins) || "[]");
  orders = JSON.parse(localStorage.getItem(STORAGE.orders) || "[]");

  if (skins.length === 0) {
    skins = [
      { id: 1, name: "Cajado do Necromante", category: "armas", image: "https://via.placeholder.com/300/1a1a24/c084fc?text=Cajado", price: 500, desc: "Serve em: Cajado e cajado de cura" },
      { id: 2, name: "Armadura Mimikyu", category: "armaduras", image: "https://via.placeholder.com/300/1a1a24/a78bfa?text=Mimikyu", price: 2000, desc: "Skin de armadura pro /armario" }
    ];
    saveSkins();
  }
}

function saveUsers() { localStorage.setItem(STORAGE.users, JSON.stringify(users)); }
function saveSkins() { localStorage.setItem(STORAGE.skins, JSON.stringify(skins)); }
function saveOrders() { localStorage.setItem(STORAGE.orders, JSON.stringify(orders)); }

function checkSession() {
  const session = localStorage.getItem(STORAGE.session);
  if (session) {
    const data = JSON.parse(session);
    const user = users.find(u => u.id === data.userId);
    if (user) {
      currentUser = user;
      enterSite();
      return;
    }
  }
  document.getElementById("authOverlay").classList.remove("hidden");
}

function enterSite() {
  document.getElementById("authOverlay").classList.add("hidden");
  document.getElementById("currentUserName").textContent = currentUser.name;
  document.getElementById("userGems").textContent = currentUser.gems.toLocaleString("pt-BR");
  document.getElementById("staffBtn").style.display = "inline-flex";
  render();
}

function doRegister() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const pass = document.getElementById("regPassword").value;
  const err = document.getElementById("regError");

  if (!name || !email || !pass) { err.textContent = "Preencha todos os campos"; return; }
  if (pass.length < 6) { err.textContent = "Senha mínimo 6 caracteres"; return; }
  if (users.some(u => u.email === email)) { err.textContent = "Email já cadastrado"; return; }
  if (users.some(u => u.name.toLowerCase() === name.toLowerCase())) { err.textContent = "Nome já existe"; return; }

  const user = { id: Date.now(), name, email, password: pass, gems: 0, createdAt: new Date().toISOString() };
  users.push(user);
  saveUsers();
  currentUser = user;
  localStorage.setItem(STORAGE.session, JSON.stringify({ userId: user.id }));
  err.textContent = "";
  showToast("Conta criada!", "success");
  enterSite();
}

function doLogin() {
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const pass = document.getElementById("loginPassword").value;
  const err = document.getElementById("loginError");

  const user = users.find(u => u.email === email && u.password === pass);
  if (!user) { err.textContent = "Email ou senha incorretos"; return; }

  currentUser = user;
  localStorage.setItem(STORAGE.session, JSON.stringify({ userId: user.id }));
  err.textContent = "";
  showToast(`Bem-vindo, ${user.name}!`, "success");
  enterSite();
}

function logoutUser() {
  localStorage.removeItem(STORAGE.session);
  location.reload();
}

function render() {
  let filtered = skins;
  if (currentCategory !== "all") filtered = filtered.filter(s => s.category === currentCategory);
  if (searchTerm) {
    const t = searchTerm.toLowerCase();
    filtered = filtered.filter(s => s.name.toLowerCase().includes(t) || (s.desc && s.desc.toLowerCase().includes(t)));
  }

  updateCounts();
  const titles = { all: "Todas as Skins", armaduras: "Armaduras", armas: "Armas", asas: "Asas", cosmeticos: "Cosméticos", pokemon: "Pokémon", especiais: "Especiais" };
  document.getElementById("sectionTitle").textContent = titles[currentCategory] || "Skins";
  document.getElementById("totalCount").textContent = `${filtered.length} item${filtered.length !== 1 ? "s" : ""}`;

  const grid = document.getElementById("skinsGrid");
  const empty = document.getElementById("emptyState");

  if (filtered.length === 0) {
    grid.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";

  grid.innerHTML = filtered.map(skin => `
    <div class="skin-card" onclick="openDetail(${skin.id})">
      ${isStaff ? `
        <div class="skin-actions">
          <button class="action-btn edit" onclick="event.stopPropagation(); editSkin(${skin.id})">✎</button>
          <button class="action-btn delete" onclick="event.stopPropagation(); deleteSkin(${skin.id})">✕</button>
        </div>` : ""}
      <div class="skin-image">
        <img src="${skin.image}" alt="${skin.name}" onerror="this.src='https://via.placeholder.com/300/1a1a24/8b5cf6?text=✦'">
        <span class="skin-badge">3D</span>
      </div>
      <div class="skin-info">
        <div class="skin-name">${skin.name}</div>
        <div class="skin-desc">${skin.desc || "Sem descrição"}</div>
        <div class="skin-price"><span class="gem-icon">💎</span> ${Number(skin.price).toLocaleString("pt-BR")}</div>
      </div>
    </div>
  `).join("");
}

function updateCounts() {
  const counts = { all: skins.length, armaduras: 0, armas: 0, asas: 0, cosmeticos: 0, pokemon: 0, especiais: 0 };
  skins.forEach(s => { if (counts[s.category] !== undefined) counts[s.category]++; });
  Object.keys(counts).forEach(c => {
    const el = document.getElementById(`count-${c}`);
    if (el) el.textContent = counts[c];
  });
}

function renderGemsPacks() {
  document.getElementById("gemsPacks").innerHTML = GEMS_PACKS.map((p, i) => `
    <div class="gem-pack ${p.best ? "best" : ""}">
      <div class="amount">${p.gems.toLocaleString("pt-BR")}</div>
      <div class="bonus">${p.bonus || ""}</div>
      <div class="price">${p.price}</div>
      <button class="btn-pay" onclick="startPayment(${i})">Pagar</button>
    </div>
  `).join("");
}

function startPayment(index) {
  selectedPack = GEMS_PACKS[index];
  document.getElementById("payGemsAmount").textContent = selectedPack.gems.toLocaleString("pt-BR");
  document.getElementById("payPrice").textContent = selectedPack.price;

  const qrContainer = document.getElementById("qrcode");
  qrContainer.innerHTML = "";
  new QRCode(qrContainer, {
    text: PIX_KEY,
    width: 140,
    height: 140,
    colorDark: "#000",
    colorLight: "#fff"
  });

  closeModal("gemsModal");
  openModal("paymentModal");

  document.querySelectorAll(".pay-method").forEach(b => b.classList.remove("active"));
  document.querySelector('.pay-method[data-method="pix"]').classList.add("active");
  document.querySelectorAll(".pay-content").forEach(c => c.classList.remove("active"));
  document.getElementById("pixContent").classList.add("active");
}

function confirmPayment(method) {
  if (!selectedPack || !currentUser) return;

  const order = {
    id: Date.now(),
    userId: currentUser.id,
    userName: currentUser.name,
    userEmail: currentUser.email,
    gems: selectedPack.gems,
    price: selectedPack.price,
    method,
    status: "pending",
    createdAt: new Date().toISOString()
  };
  orders.unshift(order);
  saveOrders();

  closeModal("paymentModal");
  showToast("Pedido enviado! Aguarde o staff liberar as gemas.", "success");
  selectedPack = null;
}

function openStaffPanel() {
  renderOrders();
  renderAccounts();
  openModal("staffPanelModal");
}

function renderOrders() {
  const list = document.getElementById("ordersList");
  const pending = orders.filter(o => o.status === "pending");

  if (pending.length === 0) {
    list.innerHTML = `
      <div style="text-align:center;padding:40px 20px;color:var(--text-muted);">
        <div style="font-size:2.2rem;margin-bottom:12px;">✓</div>
        <p style="font-size:1rem;font-weight:600;">Nenhum pedido pendente</p>
        <p style="font-size:0.85rem;margin-top:6px;">Quando alguém clicar em "Já paguei", aparece aqui.</p>
      </div>`;
    return;
  }

  list.innerHTML = pending.map(o => `
    <div class="order-card">
      <div class="order-info">
        <h4>${o.userName} — ${o.gems.toLocaleString("pt-BR")} gemas</h4>
        <p>${o.price} via ${o.method.toUpperCase()}</p>
        <p style="font-size:0.78rem;color:var(--text-dim)">${o.userEmail} • ${new Date(o.createdAt).toLocaleString("pt-BR")}</p>
      </div>
      <div class="order-actions">
        <button class="btn-approve" onclick="approveOrder(${o.id})">Aprovar</button>
        <button class="btn-reject" onclick="rejectOrder(${o.id})">Recusar</button>
      </div>
    </div>
  `).join("");
}

function approveOrder(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  order.status = "approved";

  const user = users.find(u => u.id === order.userId);
  if (user) {
    user.gems += order.gems;
    saveUsers();
    if (currentUser && currentUser.id === user.id) {
      currentUser.gems = user.gems;
      document.getElementById("userGems").textContent = currentUser.gems.toLocaleString("pt-BR");
    }
  }
  saveOrders();
  renderOrders();
  renderAccounts(document.getElementById("accountSearch").value);
  showToast(`Aprovado! ${order.gems.toLocaleString("pt-BR")} gemas liberadas para ${order.userName}`, "success");
}

function rejectOrder(orderId) {
  const order = orders.find(o => o.id === orderId);
  if (!order) return;
  order.status = "rejected";
  saveOrders();
  renderOrders();
  showToast("Pedido recusado.", "error");
}

function renderAccounts(filter = "") {
  const list = document.getElementById("accountsList");
  let filtered = users;
  if (filter) {
    const t = filter.toLowerCase();
    filtered = users.filter(u => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t));
  }

  if (filtered.length === 0) {
    list.innerHTML = `<p style="color:var(--text-muted);text-align:center;padding:20px;">Nenhuma conta encontrada</p>`;
    return;
  }

  list.innerHTML = filtered.map(u => `
    <div class="account-card">
      <div class="account-info">
        <h4>${u.name}</h4>
        <p>${u.email}</p>
      </div>
      <div class="account-gems">💎 ${u.gems.toLocaleString("pt-BR")}</div>
      <div class="add-gems-row">
        <input type="number" id="addGems_${u.id}" placeholder="Qtd" min="1">
        <button onclick="staffAddGems(${u.id})">Adicionar</button>
      </div>
    </div>
  `).join("");
}

function staffAddGems(userId) {
  const input = document.getElementById(`addGems_${userId}`);
  const amount = Number(input.value);
  if (!amount || amount <= 0) {
    showToast("Digite uma quantidade válida", "error");
    return;
  }

  const user = users.find(u => u.id === userId);
  if (!user) return;
  user.gems += amount;
  saveUsers();

  if (currentUser && currentUser.id === userId) {
    currentUser.gems = user.gems;
    document.getElementById("userGems").textContent = currentUser.gems.toLocaleString("pt-BR");
  }

  input.value = "";
  renderAccounts(document.getElementById("accountSearch").value);
  showToast(`+${amount.toLocaleString("pt-BR")} gemas para ${user.name}`, "success");
}

function openDetail(id) {
  const skin = skins.find(s => s.id === id);
  if (!skin) return;

  document.getElementById("detailImg").src = skin.image;
  document.getElementById("detailName").textContent = skin.name;
  document.getElementById("detailDesc").textContent = skin.desc || "Sem descrição.";
  document.getElementById("detailPrice").textContent = Number(skin.price).toLocaleString("pt-BR");

  const cats = { armaduras: "Armadura", armas: "Arma", asas: "Asas", cosmeticos: "Cosmético", pokemon: "Pokémon", especiais: "Especial" };
  document.getElementById("detailCategory").textContent = cats[skin.category] || skin.category;

  const actions = document.getElementById("detailActions");
  if (isStaff) {
    actions.innerHTML = `
      <button class="btn-secondary" onclick="editSkin(${skin.id}); closeModal('detailModal')">Editar</button>
      <button class="btn-primary" style="background:linear-gradient(135deg,#f87171,#dc2626)" onclick="deleteSkin(${skin.id}); closeModal('detailModal')">Excluir</button>
    `;
  } else {
    actions.innerHTML = `
      <button class="btn-primary full" onclick="tryBuySkin(${skin.id})">
        Comprar por ${Number(skin.price).toLocaleString("pt-BR")} 💎
      </button>
    `;
  }
  openModal("detailModal");
}

function tryBuySkin(id) {
  const skin = skins.find(s => s.id === id);
  if (!skin || !currentUser) return;

  if (currentUser.gems >= skin.price) {
    currentUser.gems -= skin.price;
    const u = users.find(x => x.id === currentUser.id);
    if (u) u.gems = currentUser.gems;
    saveUsers();
    document.getElementById("userGems").textContent = currentUser.gems.toLocaleString("pt-BR");
    showToast(`Você comprou "${skin.name}"!`, "success");
    closeModal("detailModal");
  } else {
    showToast("Gemas insuficientes!", "error");
  }
}

function openAddModal(editId = null) {
  editingId = editId;
  const title = document.getElementById("addModalTitle");
  const preview = document.getElementById("imagePreview");
  currentImageData = "";

  document.getElementById("skinImageFile").value = "";

  if (editId) {
    const skin = skins.find(s => s.id === editId);
    title.textContent = "Editar Skin";
    document.getElementById("skinName").value = skin.name;
    document.getElementById("skinCategory").value = skin.category;
    document.getElementById("skinImage").value = skin.image.startsWith("data:") ? "" : skin.image;
    document.getElementById("skinPrice").value = skin.price;
    document.getElementById("skinDesc").value = skin.desc || "";
    
    currentImageData = skin.image;
    preview.innerHTML = `<img src="${skin.image}" alt="preview">`;
  } else {
    title.textContent = "Adicionar Nova Skin";
    document.getElementById("skinName").value = "";
    document.getElementById("skinCategory").value = "armaduras";
    document.getElementById("skinImage").value = "";
    document.getElementById("skinPrice").value = "";
    document.getElementById("skinDesc").value = "";
    preview.innerHTML = "<span>Nenhuma imagem selecionada</span>";
  }
  
  openModal("addModal");
}

function saveSkin() {
  const name = document.getElementById("skinName").value.trim();
  const price = document.getElementById("skinPrice").value;
  const category = document.getElementById("skinCategory").value;
  const desc = document.getElementById("skinDesc").value.trim();
  const urlInput = document.getElementById("skinImage").value.trim();

  let finalImage = currentImageData;
  
  if (!finalImage && urlInput) {
    finalImage = urlInput;
  }

  if (!name || !finalImage || price === "") {
    showToast("Preencha nome, imagem e preço", "error");
    return;
  }

  if (editingId) {
    const idx = skins.findIndex(s => s.id === editingId);
    if (idx !== -1) {
      skins[idx] = { 
        ...skins[idx], 
        name, 
        image: finalImage, 
        price: Number(price), 
        category, 
        desc 
      };
    }
    showToast("Skin atualizada!", "success");
  } else {
    skins.unshift({
      id: Date.now(),
      name,
      image: finalImage,
      price: Number(price),
      category,
      desc
    });
    showToast("Skin adicionada!", "success");
  }

  saveSkins();
  closeModal("addModal");
  editingId = null;
  currentImageData = "";
  render();
}

function editSkin(id) { openAddModal(id); }
function deleteSkin(id) {
  if (!confirm("Excluir esta skin?")) return;
  skins = skins.filter(s => s.id !== id);
  saveSkins();
  render();
  showToast("Skin excluída", "success");
}

function openModal(id) { document.getElementById(id).classList.add("active"); }
function closeModal(id) { document.getElementById(id).classList.remove("active"); }

function showToast(msg, type = "") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast show " + type;
  setTimeout(() => t.classList.remove("show"), 3000);
}

function setupEvents() {
  document.querySelectorAll(".auth-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".auth-form").forEach(f => f.classList.remove("active"));
      document.getElementById(tab.dataset.tab === "login" ? "loginForm" : "registerForm").classList.add("active");
    });
  });

  document.getElementById("doRegister").addEventListener("click", doRegister);
  document.getElementById("doLogin").addEventListener("click", doLogin);
  document.getElementById("logoutUserBtn").addEventListener("click", logoutUser);

  document.querySelectorAll(".cat-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentCategory = btn.dataset.category;
      render();
    });
  });

  document.getElementById("searchInput").addEventListener("input", e => {
    searchTerm = e.target.value;
    render();
  });

  document.getElementById("buyGemsBtn").addEventListener("click", () => {
    renderGemsPacks();
    openModal("gemsModal");
  });

  document.getElementById("staffBtn").addEventListener("click", () => openModal("staffLoginModal"));

  document.getElementById("staffLoginSubmit").addEventListener("click", () => {
    if (document.getElementById("staffPassword").value === STAFF_PASSWORD) {
      isStaff = true;
      closeModal("staffLoginModal");
      document.getElementById("staffPassword").value = "";
      document.getElementById("staffLoginError").textContent = "";

      const pendingCount = orders.filter(o => o.status === "pending").length;
      if (pendingCount > 0) {
        showToast(`Você tem ${pendingCount} pedido(s) pendente(s)!`, "success");
      }

      openStaffPanel();
      render();
    } else {
      document.getElementById("staffLoginError").textContent = "Senha incorreta";
    }
  });

  document.querySelectorAll(".pay-method").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".pay-method").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      document.querySelectorAll(".pay-content").forEach(c => c.classList.remove("active"));
      document.getElementById(btn.dataset.method + "Content").classList.add("active");
    });
  });

  document.getElementById("copyPixBtn").addEventListener("click", () => {
    navigator.clipboard.writeText(PIX_KEY).then(() => showToast("Chave PIX copiada!", "success"));
  });

  document.getElementById("confirmPixBtn").addEventListener("click", () => confirmPayment("pix"));
  document.getElementById("confirmCardBtn").addEventListener("click", () => confirmPayment("card"));
  document.getElementById("confirmPaypalBtn").addEventListener("click", () => confirmPayment("paypal"));

  document.querySelectorAll(".staff-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".staff-tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      document.querySelectorAll(".staff-content").forEach(c => c.classList.remove("active"));
      document.getElementById(tab.dataset.stab + "Tab").classList.add("active");
    });
  });

  document.getElementById("accountSearch").addEventListener("input", e => {
    renderAccounts(e.target.value);
  });

  document.getElementById("openAddFromStaff").addEventListener("click", () => {
    closeModal("staffPanelModal");
    openAddModal();
  });

  document.getElementById("saveSkin").addEventListener("click", saveSkin);

  // ===== UPLOAD DE IMAGEM =====
  document.getElementById("uploadBtn").addEventListener("click", () => {
    document.getElementById("skinImageFile").click();
  });

  document.getElementById("skinImageFile").addEventListener("change", function(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      showToast("Por favor selecione uma imagem", "error");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast("Imagem muito grande! Máximo 2MB", "error");
      return;
    }

    const reader = new FileReader();
    reader.onload = function(event) {
      currentImageData = event.target.result;
      document.getElementById("imagePreview").innerHTML = `<img src="${currentImageData}" alt="preview">`;
      document.getElementById("skinImage").value = "";
      showToast("Imagem carregada!", "success");
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("skinImage").addEventListener("input", function(e) {
    const url = e.target.value.trim();
    if (!url) {
      if (!currentImageData) {
        document.getElementById("imagePreview").innerHTML = "<span>Nenhuma imagem selecionada</span>";
      }
      return;
    }

    const img = new Image();
    img.onload = function() {
      currentImageData = url;
      document.getElementById("imagePreview").innerHTML = `<img src="${url}" alt="preview">`;
    };
    img.onerror = function() {
      document.getElementById("imagePreview").innerHTML = "<span style='color:#f87171'>Não foi possível carregar este link</span>";
    };
    img.src = url;
  });

  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll(".modal-overlay").forEach(m => {
    m.addEventListener("click", e => { if (e.target === m) m.classList.remove("active"); });
  });
}

window.openDetail = openDetail;
window.editSkin = editSkin;
window.deleteSkin = deleteSkin;
window.startPayment = startPayment;
window.staffAddGems = staffAddGems;
window.approveOrder = approveOrder;
window.rejectOrder = rejectOrder;
window.closeModal = closeModal;
window.tryBuySkin = tryBuySkin;

init();