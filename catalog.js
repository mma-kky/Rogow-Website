/* ============================================================
   DATA PRODUK & ULASAN ROGOW
   Edit file ini saja untuk menambah varian, paket bundling,
   promo, atau ulasan. Desain halaman tidak perlu diubah.
   ============================================================

   Contoh menambah produk (salin satu blok, ubah isinya):
   {
     id: "paket-5",                       // unik, tanpa spasi
     name: "Paket Bundling 5 Roti",
     desc: "Lima Roti Kopi Rogow sekaligus.",
     price: 28000,                         // harga per item/paket
     originalPrice: 30000,                 // opsional: harga coret untuk promo
     badge: "Promo",                       // opsional: label kecil di kartu
     photo: "foto/paket-5.jpg",            // opsional: path foto
     unit: "paket"                         // opsional: default "roti"
   }
*/
window.ROGOW = {
  whatsapp: "6285121567434",
  products: [
    {
      id: "roti-kopi",
      name: "Roti Kopi Rogow",
      desc: "Butter Coffee: roti kopi yang gurih dan wangi, teman ngopi paling pas.",
      price: 6000,
      photo: "",            // isi dengan path foto asli, misalnya "foto/roti-kopi.jpg"
      unit: "roti",
      defaultQty: 1
    }
  ],
  /* Ulasan ASLI saja. Contoh:
     { name: "Nama Pelanggan", rating: 5, text: "Isi ulasan dari pelanggan." } */
  reviews: []
};
