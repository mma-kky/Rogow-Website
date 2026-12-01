(function () {
  const D = window.ROGOW || { whatsapp: "6285121567434", products: [], reviews: [] };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ---------- WhatsApp ----------
  const waLink = (product, qty) => {
    const msg =
      "Halo Rogow Indonesia! Saya ingin memesan:\n" +
      "Nama produk: " + product.name + "\n" +
      "Jumlah: " + qty + "\n" +
      "Total harga: " + rupiah(product.price * qty) + "\n" +
      "Apakah produknya masih tersedia? Terima kasih!";
    return "https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(msg);
  };

  // ---------- Katalog ----------
  const grid = document.getElementById("catalog");
  const state = {};
  if (grid && D.products.length) {
    grid.innerHTML = D.products.map((p, i) => {
      const q = p.defaultQty || 1;
      state[p.id] = q;
      const unit = p.unit || "roti";
      const photo = p.photo
        ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy">`
        : `<p class="slot-note">Foto ${esc(p.name)}<br>1000 × 1000 px</p>`;
      return `
      <article class="product diecut reveal${D.products.length === 1 ? " product--solo" : ""}" data-id="${esc(p.id)}" style="--tilt:${i % 2 ? 1 : -1}deg">
        <figure class="product__photo" data-slot="produk-${esc(p.id)}">${photo}${p.badge ? `<span class="product__badge tag">${esc(p.badge)}</span>` : ""}</figure>
        <div class="product__body">
          <h3 class="product__name">${esc(p.name)}</h3>
          <p class="product__desc">${esc(p.desc)}</p>
          <p class="product__price num">${p.originalPrice ? `<s>${rupiah(p.originalPrice)}</s> ` : ""}${rupiah(p.price)} <small>per ${esc(unit)}</small></p>
          <div class="product__order">
            <label class="product__label" for="qty-${esc(p.id)}">Jumlah</label>
            <div class="stepper">
              <button type="button" class="stepper__btn" data-step="-1" aria-label="Kurangi ${esc(p.name)}">−</button>
              <input id="qty-${esc(p.id)}" type="number" inputmode="numeric" min="1" max="500" value="${q}">
              <button type="button" class="stepper__btn" data-step="1" aria-label="Tambah ${esc(p.name)}">+</button>
            </div>
            <p class="product__sub" aria-live="polite">Subtotal <b class="num">${rupiah(p.price * q)}</b></p>
          </div>
          <a class="btn btn--primary product__cta" href="${waLink(p, q)}" target="_blank" rel="noopener"><svg class="ico" aria-hidden="true"><use href="#i-wa"/></svg>Pesan via WhatsApp</a>
        </div>
      </article>`;
    }).join("");

    grid.querySelectorAll(".product").forEach((card) => {
      const p = D.products.find((x) => x.id === card.dataset.id);
      const input = card.querySelector("input");
      const sub = card.querySelector(".product__sub b");
      const cta = card.querySelector(".product__cta");
      const update = () => {
        let n = parseInt(input.value, 10);
        if (!Number.isFinite(n) || n < 1) n = 1;
        if (n > 500) n = 500;
        input.value = n;
        state[p.id] = n;
        sub.textContent = rupiah(p.price * n);
        cta.href = waLink(p, n);
        syncWa();
        sub.parentElement.classList.remove("bump");
        void sub.parentElement.offsetWidth;
        sub.parentElement.classList.add("bump");
      };
      card.querySelectorAll("[data-step]").forEach((b) =>
        b.addEventListener("click", () => { input.value = (parseInt(input.value, 10) || 0) + Number(b.dataset.step); update(); })
      );
      input.addEventListener("input", () => { if (input.value !== "") update(); });
      input.addEventListener("blur", update);
    });
  }

  // semua tombol "Pesan" umum memakai produk utama dan jumlah yang sedang dipilih
  function syncWa() {
    const main = D.products[0];
    if (!main) return;
    const href = waLink(main, state[main.id] || 1);
    document.querySelectorAll("[data-wa]").forEach((a) => {
      a.href = href; a.target = "_blank"; a.rel = "noopener";
    });
  }
  syncWa();

  // ---------- Ulasan ----------
  const track = document.getElementById("reviews");
  const nav = document.getElementById("reviews-nav");
  if (track && D.reviews && D.reviews.length) {
    track.innerHTML = D.reviews.map((r) => {
      const stars = Math.max(0, Math.min(5, Math.round(r.rating || 0)));
      return `<article class="review diecut">
        <p class="review__stars" aria-label="Nilai ${stars} dari 5">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</p>
        <p class="review__text">${esc(r.text)}</p>
        <p class="review__name">${esc(r.name)}</p>
      </article>`;
    }).join("");
    if (D.reviews.length > 1) {
      nav.hidden = false;
      nav.querySelectorAll("[data-dir]").forEach((b) =>
        b.addEventListener("click", () => {
          const card = track.querySelector(".review");
          track.scrollBy({ left: Number(b.dataset.dir) * (card.offsetWidth + 24), behavior: reduce ? "auto" : "smooth" });
        })
      );
    }
  }

  // ---------- Navigasi ----------
  const navEl = document.getElementById("nav");
  const toggle = navEl.querySelector(".nav__toggle");
  const menu = document.getElementById("menu");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    navEl.classList.toggle("is-open", !open);
  });
  menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
    toggle.setAttribute("aria-expanded", "false");
    navEl.classList.remove("is-open");
  }));

  // ---------- Scroll: nav, parallax ----------
  const para = [...document.querySelectorAll("[data-parallax]")];
  let ticking = false;
  function onScroll() {
    navEl.classList.toggle("is-scrolled", window.scrollY > 8);
    if (!reduce) {
      const vh = window.innerHeight;
      para.forEach((el) => {
        const r = el.getBoundingClientRect();
        const off = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax);
        el.style.translate = `0 ${off.toFixed(1)}px`;
      });
    }
    ticking = false;
  }
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // ---------- Reveal ----------
  const items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver((en) => en.forEach((e) => {
      // muncul saat masuk layar; hilang lagi saat elemen keluar lewat bawah (scroll ke atas)
      if (e.isIntersecting) e.target.classList.add("is-in");
      else if (e.boundingClientRect.top > 0) e.target.classList.remove("is-in");
    }), { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 70 + "ms"; io.observe(el); });
  }
})();
