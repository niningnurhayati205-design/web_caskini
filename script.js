
const defaultProducts = [
    {
        id: 1,
        name: "Mesin Pencacah Rumput",
        category: "Mesin",
        price: 2500000,
        emoji: "⚙️",
        description: "Mesin pencacah rumput untuk kebutuhan pertanian."
    },
    {
        id: 2,
        name: "Hiasan Dinding Besi",
        category: "Dekorasi",
        price: 150000,
        emoji: "🖼️",
        description: "Hiasan dinding besi dengan desain menarik."
    },
    {
        id: 3,
        name: "Sablon Kaos DTF",
        category: "Fashion",
        price: 85000,
        emoji: "👕",
        description: "Kaos custom dengan sablon DTF berkualitas."
    }
];

function loadData(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

let products = loadData("tk_products", defaultProducts);
let cart = loadData("tk_cart", []);
let orders = loadData("tk_orders", []);
let activeCategory = "Semua";

function saveData() {
    localStorage.setItem("tk_products", JSON.stringify(products));
    localStorage.setItem("tk_cart", JSON.stringify(cart));
    localStorage.setItem("tk_orders", JSON.stringify(orders));
}

function rupiah(value) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(value);
}

function safe(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function renderCategories() {
    const categories = [
        "Semua",
        ...new Set(products.map(p => p.category))
    ];

    document.getElementById("categories").innerHTML =
        categories.map(c => `
            <button class="${activeCategory === c ? "active" : ""}"
            onclick="setCategory('${safe(c)}')">
                ${safe(c)}
            </button>
        `).join("");
}

function setCategory(c) {
    activeCategory = c;
    renderCategories();
    renderProducts();
}

function renderProducts() {
    const search = document.getElementById("search")
        .value.toLowerCase();

    const filtered = products.filter(p =>
        (activeCategory === "Semua" ||
        p.category === activeCategory) &&
        p.name.toLowerCase().includes(search)
    );

    document.getElementById("products").innerHTML =
        filtered.length
        ? filtered.map(p => `
            <div class="product">
                <div class="product-image">
                    ${safe(p.emoji || "📦")}
                </div>
                <div class="product-info">
                    <small>${safe(p.category)}</small>
                    <h3>${safe(p.name)}</h3>
                    <p>${safe(p.description || "")}</p>
                    <div class="price">${rupiah(p.price)}</div>
                    <button onclick="addCart(${p.id})">
                        + Tambah Keranjang
                    </button>
                </div>
            </div>
        `).join("")
        : "<p>Produk tidak ditemukan.</p>";
}

function addCart(id) {
    const item = cart.find(i => i.id === id);

    if (item) {
        item.qty++;
    } else {
        cart.push({ id, qty: 1 });
    }

    saveData();
    updateCart();
    alert("Produk berhasil ditambahkan!");
}

function updateCart() {
    document.getElementById("count").textContent =
        cart.reduce((sum, item) => sum + item.qty, 0);

    let total = 0;

    document.getElementById("cartItems").innerHTML =
        cart.map(item => {
            const p = products.find(p => p.id === item.id);

            if (!p) return "";

            total += p.price * item.qty;

            return `
                <div class="cart-item">
                    <div>
                        <b>${safe(p.name)}</b>
                        <p>${rupiah(p.price)} x ${item.qty}</p>
                    </div>
                    <div>
                        <button onclick="changeQty(${p.id}, -1)">-</button>
                        ${item.qty}
                        <button onclick="changeQty(${p.id}, 1)">+</button>
                    </div>
                </div>
            `;
        }).join("") || "<p>Keranjang masih kosong.</p>";

    document.getElementById("total").textContent = rupiah(total);
}

function changeQty(id, amount) {
    const item = cart.find(i => i.id === id);

    if (!item) return;

    item.qty += amount;

    if (item.qty <= 0) {
        cart = cart.filter(i => i.id !== id);
    }

    saveData();
    updateCart();
}

function showCart() {
    updateCart();
    openModal("cartModal");
}

function checkout() {
    if (!cart.length) {
        alert("Keranjang masih kosong!");
        return;
    }

    closeModal("cartModal");
    openModal("checkoutModal");
}

document.getElementById("checkoutForm")
.addEventListener("submit", function(e) {
    e.preventDefault();

    if (!cart.length) return;

    const customer = Object.fromEntries(new FormData(this));

    const items = cart.map(item => {
        const p = products.find(p => p.id === item.id);

        return {
            nama: p.name,
            harga: p.price,
            qty: item.qty
        };
    });

    const total = items.reduce(
        (sum, item) => sum + item.harga * item.qty, 0
    );

    orders.push({
        id: "TK" + Date.now(),
        customer,
        items,
        total,
        status: "Menunggu konfirmasi",
        tanggal: new Date().toLocaleString("id-ID")
    });

    cart = [];
    saveData();
    updateCart();

    closeModal("checkoutModal");
    this.reset();

    alert("Pesanan berhasil dibuat!\nTotal: " + rupiah(total));
});

function showLogin() {
    openModal("loginModal");
}

document.getElementById("loginForm")
.addEventListener("submit", function(e) {
    e.preventDefault();

    const data = Object.fromEntries(new FormData(this));

    if (data.username === "admin" &&
        data.password === "admin123") {

        closeModal("loginModal");

        document.getElementById("admin").classList.add("show");

        updateAdmin();

        document.getElementById("admin")
            .scrollIntoView({ behavior: "smooth" });

        this.reset();
    } else {
        alert("Username atau password salah!");
    }
});

function updateAdmin() {
    document.getElementById("stats").textContent =
        "Jumlah produk: " + products.length +
        " | Jumlah pesanan: " + orders.length;

    document.getElementById("orders").innerHTML =
        orders.length
        ? orders.map(o => `
            <div class="order">
                <b>ID Pesanan: ${safe(o.id)}</b>
                <p>Nama: ${safe(o.customer.nama)}</p>
                <p>Telepon: ${safe(o.customer.telepon)}</p>
                <p>Alamat: ${safe(o.customer.alamat)}</p>
                <p>Total: ${rupiah(o.total)}</p>
                <p>Status: ${safe(o.status)}</p>
            </div>
        `).join("")
        : "<p>Belum ada pesanan.</p>";
}

function addProduct() {
    const name = prompt("Nama produk:");
    if (!name) return;

    const category = prompt("Kategori:");
    if (!category) return;

    const price = Number(prompt("Harga produk:"));

    if (!Number.isFinite(price) || price <= 0) {
        alert("Harga tidak valid!");
        return;
    }

    const description = prompt("Deskripsi produk:") || "";

    products.push({
        id: Date.now(),
        name,
        category,
        price,
        description,
        emoji: "📦"
    });

    saveData();
    renderCategories();
    renderProducts();
    updateAdmin();

    alert("Produk berhasil ditambahkan!");
}

function openModal(id) {
    document.getElementById(id).classList.add("show");
}

function closeModal(id) {
    document.getElementById(id).classList.remove("show");
}

document.getElementById("search")
    .addEventListener("input", renderProducts);

renderCategories();
renderProducts();
updateCart();
