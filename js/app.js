/* Kirazu Apparel — storefront behaviour */
(function () {
  "use strict";

  var PRODUCTS = [
    {
      id: "ninja-white",
      name: "Ninja — White",
      price: 99,
      colour: "White",
      tone: "white",
      tag: "Drop 001",
      img: "assets/Ninja White Back (1).jpeg",     
      alt: "Oversized white tee with a red and black ninja illustration on the chest"
    },
    {
      id: "ninja-black",
      name: "Ninja — Black",
      price: 99,
      colour: "Black",
      tone: "black",
      tag: "Drop 001",
      img: "assets/Ninja Black Back (1).jpeg",
      alt: "Oversized black tee with a red and black ninja illustration on the chest"
    },
    {
      id: "katana-white",
      name: "Katana — White",
      price: 99,
      colour: "White",
      tone: "white",
      tag: "New in",
      img: "assets/Kirazu White & Black (2).jpeg",
      alt: "Oversized white tee with a black and grey katana illustration on the back"
    },
    {
      id: "katana-black",
      name: "Katana — Black",
      price: 99,
      colour: "Black",
      tone: "black",
      tag: "New in",
      img: "assets/Katana Black Back (1).jpeg",
      alt: "Oversized black tee with a deep indigo katana print"
    }
  ];

let slideIndex = 0;
showSlides();

function showSlides() {
  let i;
  let slides = document.getElementsByClassName("mySlides");
  for (i = 0; i < slides.length; i++) {
    slides[i].style.display = "none";
  }
  slideIndex++;
  if (slideIndex > slides.length) {slideIndex = 1}
  slides[slideIndex-1].style.display = "block";
  setTimeout(showSlides, 7000); // Change image every 2 seconds
}

  var SIZES = ["S", "M", "L", "XL", "XXL"];
  var STORAGE_KEY = "kirazu.bag.v1";

  var grid = document.getElementById("productGrid");
  var count = document.getElementById("shopCount");
  var filters = document.querySelectorAll(".chip");
  var bagCount = document.getElementById("bagCount");
  var drawerCount = document.getElementById("drawerCount");
  var drawer = document.getElementById("cartDrawer");
  var overlay = document.getElementById("drawerOverlay");
  var cartItems = document.getElementById("cartItems");
  var cartTotal = document.getElementById("cartTotal");
  var toast = document.getElementById("toast");
  var openBtn = document.getElementById("bagOpen");
  var closeBtn = document.getElementById("bagClose");
  var checkoutBtn = document.getElementById("checkoutBtn");
  var checkoutNote = document.getElementById("checkoutNote");
  var form = document.getElementById("signupForm");
  var formNote = document.getElementById("formNote");
  var toastTimer;

  var bag = loadBag();

  /* ---------- helpers ---------- */

  function money(value) {
    return "RM " + Number(value).toLocaleString("en-MY");
  }

  function productById(id) {
    return PRODUCTS.filter(function (p) { return p.id === id; })[0];
  }

  function loadBag() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter(function (line) { return productById(line.id); }) : [];
    } catch (err) {
      return [];
    }
  }

  function saveBag() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bag));
    } catch (err) {
      /* storage unavailable — the bag still works for this visit */
    }
  }

  function bagTotalQty() {
    return bag.reduce(function (sum, line) { return sum + line.qty; }, 0);
  }

  function bagSubtotal() {
    return bag.reduce(function (sum, line) {
      var product = productById(line.id);
      return sum + (product ? product.price * line.qty : 0);
    }, 0);
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  /* ---------- product grid ---------- */

  function cardMarkup(product) {
    return (
      '<article class="product" data-id="' + product.id + '" data-tone="' + product.tone + '">' +
        '<div class="product-media">' +
          '<img src="' + product.img + '" alt="' + product.alt + '" loading="lazy" width="1024" height="1024" />' +
          '<span class="product-tag' + (product.tag === "New in" ? " is-red" : "") + '">' + product.tag + "</span>" +
        "</div>" +
        '<div class="product-body">' +
          '<div class="product-row">' +
            "<h3>" + product.name + "</h3>" +
            '<p class="price">' + money(product.price) + "</p>" +
          "</div>" +
          '<p class="product-colour">' + product.colour + " · 240 GSM · Oversized</p>" +
          '<div class="sizes" role="group" aria-label="Size for ' + product.name + '">' +
            SIZES.map(function (size) {
              return '<button type="button" class="size" data-size="' + size + '" aria-pressed="false">' + size + "</button>";
            }).join("") +
          "</div>" +
          '<button type="button" class="add" disabled>Select a size</button>' +
        "</div>" +
      "</article>"
    );
  }

  function renderGrid(tone) {
    var list = PRODUCTS.filter(function (p) {
      return tone === "all" || p.tone === tone;
    });
    grid.innerHTML = list.map(cardMarkup).join("");
    count.textContent = list.length + (list.length === 1 ? " piece" : " pieces");
  }

  grid.addEventListener("click", function (event) {
    var card = event.target.closest(".product");
    if (!card) return;

    var sizeBtn = event.target.closest(".size");
    if (sizeBtn) {
      card.querySelectorAll(".size").forEach(function (btn) {
        var active = btn === sizeBtn;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      card.dataset.size = sizeBtn.dataset.size;
      var addBtn = card.querySelector(".add");
      addBtn.disabled = false;
      addBtn.textContent = "Add to bag — " + sizeBtn.dataset.size;
      return;
    }

    var add = event.target.closest(".add");
    if (add && !add.disabled && card.dataset.size) {
      addToBag(card.dataset.id, card.dataset.size);
    }
  });

  filters.forEach(function (chip) {
    chip.addEventListener("click", function () {
      filters.forEach(function (other) {
        var active = other === chip;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", String(active));
      });
      renderGrid(chip.dataset.filter);
    });
  });

  /* ---------- bag ---------- */

  function addToBag(id, size) {
    var existing = bag.filter(function (line) {
      return line.id === id && line.size === size;
    })[0];

    if (existing) {
      existing.qty += 1;
    } else {
      bag.push({ id: id, size: size, qty: 1 });
    }

    saveBag();
    renderBag();
    var product = productById(id);
    showToast(product.name + " · " + size + " added");
  }

  function changeQty(index, delta) {
    var line = bag[index];
    if (!line) return;
    line.qty += delta;
    if (line.qty < 1) bag.splice(index, 1);
    saveBag();
    renderBag();
  }

  function removeLine(index) {
    bag.splice(index, 1);
    saveBag();
    renderBag();
  }

  function renderBag() {
    var qty = bagTotalQty();
    bagCount.textContent = qty;
    drawerCount.textContent = qty;
    cartTotal.textContent = money(bagSubtotal());

    if (!bag.length) {
      cartItems.innerHTML = '<p class="cart-empty">Nothing in the bag yet.<br />Drop 001 is waiting.</p>';
      return;
    }

    cartItems.innerHTML = bag.map(function (line, index) {
      var product = productById(line.id);
      return (
        '<div class="cart-item">' +
          '<img src="' + product.img + '" alt="' + product.alt + '" loading="lazy" />' +
          "<div>" +
            "<h3>" + product.name + "</h3>" +
            '<p class="meta">Size ' + line.size + " · " + product.colour + "</p>" +
            '<div class="cart-line">' +
              '<div class="qty">' +
                '<button type="button" data-action="dec" data-index="' + index + '" aria-label="Decrease quantity">−</button>' +
                "<span>" + line.qty + "</span>" +
                '<button type="button" data-action="inc" data-index="' + index + '" aria-label="Increase quantity">+</button>' +
              "</div>" +
              '<span class="line-price">' + money(product.price * line.qty) + "</span>" +
            "</div>" +
            '<button type="button" class="remove" data-action="remove" data-index="' + index + '">Remove</button>' +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  cartItems.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-action]");
    if (!btn) return;
    var index = Number(btn.dataset.index);
    if (btn.dataset.action === "inc") changeQty(index, 1);
    if (btn.dataset.action === "dec") changeQty(index, -1);
    if (btn.dataset.action === "remove") removeLine(index);
  });

  /* ---------- drawer ---------- */

  function openBag() {
    drawer.classList.add("is-open");
    overlay.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-locked");
    closeBtn.focus();
  }

  function closeBag() {
    drawer.classList.remove("is-open");
    overlay.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
    openBtn.focus();
  }

  openBtn.addEventListener("click", openBag);
  closeBtn.addEventListener("click", closeBag);
  overlay.addEventListener("click", closeBag);

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && drawer.classList.contains("is-open")) closeBag();
  });

  checkoutBtn.addEventListener("click", function () {
    if (!bag.length) {
      checkoutNote.textContent = "Add a piece to the bag first.";
      return;
    }
    checkoutNote.innerHTML =
      'Checkout is not connected in this preview. ' +
      '<a href="https://www.tiktok.com/@kirazuapparel" target="_blank" rel="noopener">Order through TikTok Shop ↗</a>';
  });

  /* ---------- signup ---------- */

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var input = document.getElementById("email");
      var value = input.value.trim();
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

      if (!valid) {
        formNote.textContent = "Enter a valid email address.";
        input.focus();
        return;
      }

      formNote.textContent = "You're on the list — Drop 002 lands soon.";
      form.reset();
    });
  }

  /* ---------- reveal + misc ---------- */

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealItems = document.querySelectorAll("[data-reveal]");

  if (reduced || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealItems.forEach(function (el) { observer.observe(el); });
  }

  renderGrid("all");
  renderBag();
})();
