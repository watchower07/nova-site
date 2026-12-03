// Fiyatlar sayfası: aylık/yıllık geçişi, paket adetleri, özet ve satın alma talebi.
// Talep Supabase'teki nova-satis-talebi fonksiyonuna gider; o, tutarı kendisi hesaplar ve info@novaart3d.com'a e-posta atar.
(function () {
  "use strict";
  var ADRES = "https://lwjgyuhbxeufwhmjarng.supabase.co/functions/v1/nova-satis-talebi";
  // Yeni yıl kampanyası: FIYAT kampanya (satış) fiyatı, LISTE normal fiyat (üstü çizili gösterilir). Sunucu FIYAT ile hesaplar.
  // Kampanya 31.12.2026'da biter; sonra LISTE ile FIYAT ve sunucudaki nova-satis-talebi fiyatları birlikte güncellenmeli.
  var FIYAT = { tekli: 75, ekip: 200, ek: 100 };
  var LISTE = { tekli: 150, ekip: 400, ek: 200 };
  var AD = { tekli: "Tekli", ekip: "Ekip", ek: "Ek paket" };
  var ALT = { tekli: "1 lisans · 1 kullanıcı", ekip: "4 lisans · 4 kullanıcı", ek: "+2 lisans · +2 kullanıcı" };
  var LISANS = { tekli: 1, ekip: 4, ek: 2 };
  var durum = { yillik: false, adet: { tekli: 0, ekip: 1, ek: 0 } };

  var para = function (n) { return n.toLocaleString("tr-TR"); };
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };

  function ciz() {
    var c = durum.yillik ? 12 : 1;
    $$(".donem-secici button").forEach(function (b) {
      b.setAttribute("aria-pressed", String((b.dataset.donem === "yillik") === durum.yillik));
    });
    $$('input[name="donem"]').forEach(function (r) { r.checked = (r.value === "yillik") === durum.yillik; });
    $$("[data-birim]").forEach(function (e) { e.textContent = durum.yillik ? "/ yıl + KDV" : "/ ay + KDV"; });
    Object.keys(FIYAT).forEach(function (k) {
      var f = $('[data-fiyat="' + k + '"]'); if (f) f.textContent = para(FIYAT[k] * c);
      var n = $('[data-not="' + k + '"]');
      if (n) n.textContent = durum.yillik ? "Aylık " + FIYAT[k] + " $ × 12 ay" : "Yıllık ödemede " + para(FIYAT[k] * 12) + " $ (normalde " + para(LISTE[k] * 12) + " $)";
      var l = $('[data-liste="' + k + '"]'); if (l) l.textContent = para(LISTE[k] * c);
      var a = $('[data-alt="' + k + '"]'); if (a) a.textContent = ALT[k] + " · " + para(FIYAT[k] * c) + " $";
      var o = $('[data-paket="' + k + '"] [data-adet]'); if (o) o.textContent = durum.adet[k];
    });

    var kutu = $("#ozet-satirlar");
    kutu.textContent = "";
    var toplam = 0, liste = 0, lisans = 0;
    Object.keys(FIYAT).forEach(function (k) {
      var n = durum.adet[k];
      if (!n) return;
      var tutar = n * FIYAT[k] * c;
      toplam += tutar;
      liste += n * LISTE[k] * c;
      lisans += n * LISANS[k];
      var s = document.createElement("div");
      s.className = "ozet-satir";
      var a = document.createElement("span"); a.textContent = n + " × " + AD[k];
      var b = document.createElement("span"); b.textContent = para(tutar) + " $";
      s.appendChild(a); s.appendChild(b); kutu.appendChild(s);
    });
    $("#ozet-bos").hidden = toplam > 0;
    $("#toplam").textContent = para(toplam);
    $("#ozet-indirim").hidden = toplam === 0;
    $("#liste-toplam").textContent = para(liste);
    $("#indirim").textContent = para(liste - toplam);
    $("#toplam-etiket").textContent = durum.yillik ? "Yıllık toplam" : "Aylık toplam";
    $("#kapasite").textContent = lisans + " lisans · " + lisans + " kullanıcı";
    $("#ek-uyari").hidden = !(durum.adet.ek > 0 && durum.adet.ekip === 0);
  }

  function donem(yillik) { durum.yillik = yillik; ciz(); }

  $$(".donem-secici button").forEach(function (b) {
    b.addEventListener("click", function () { donem(b.dataset.donem === "yillik"); });
  });
  $$('input[name="donem"]').forEach(function (r) {
    r.addEventListener("change", function () { if (r.checked) donem(r.value === "yillik"); });
  });
  $$(".adet-satir").forEach(function (satir) {
    var k = satir.dataset.paket;
    $$("[data-degis]", satir).forEach(function (b) {
      b.addEventListener("click", function () {
        durum.adet[k] = Math.max(0, Math.min(99, durum.adet[k] + Number(b.dataset.degis)));
        hataGoster(null);
        ciz();
      });
    });
  });
  // Karttaki "Satın alma talebi": o paketi en az 1 yapar (ek paket için Ekip de)
  $$("[data-sec]").forEach(function (a) {
    a.addEventListener("click", function () {
      var k = a.dataset.sec;
      durum.adet[k] = Math.max(1, durum.adet[k]);
      if (k === "ek") durum.adet.ekip = Math.max(1, durum.adet.ekip);
      ciz();
    });
  });

  var form = $("#talep-formu");
  var dugme = $("#gonder");

  function hataGoster(m) {
    var e = $("#form-hata");
    e.hidden = !m;
    e.textContent = m || "";
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    hataGoster(null);
    var a = durum.adet;
    if (a.tekli + a.ekip + a.ek === 0) { hataGoster("En az bir paket seçin."); return; }
    if (a.ek > 0 && a.ekip === 0) { hataGoster("Ek paket için en az 1 Ekip paketi gerekir."); return; }
    if (!form.checkValidity()) {
      form.reportValidity();
      var ilk = form.querySelector(":invalid");
      if (ilk && ilk.name === "vergiNo") hataGoster("Vergi numarası 10, TC kimlik numarası 11 haneli olmalı.");
      return;
    }
    var v = function (ad) { var e = form.elements[ad]; return e ? e.value.trim() : ""; };
    var govde = {
      unvan: v("unvan"), vergiDairesi: v("vergiDairesi"), vergiNo: v("vergiNo"), adres: v("adres"), il: v("il"), ilce: v("ilce"),
      adSoyad: v("adSoyad"), eposta: v("eposta"), telefon: v("telefon"), not: v("not"), web: v("web"),
      tekli: a.tekli, ekip: a.ekip, ek: a.ek, donem: durum.yillik ? "yillik" : "aylik", kvkk: form.elements.kvkk.checked,
    };
    dugme.disabled = true;
    dugme.textContent = "Gönderiliyor…";
    fetch(ADRES, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (s) {
        if (!s.ok || !s.j.tamam) { hataGoster(s.j.hata || "Talep gönderilemedi. Lütfen info@novaart3d.com adresine yazın."); return; }
        form.hidden = true;
        $("#basari").hidden = false;
        $("#basari").scrollIntoView({ behavior: "smooth", block: "center" });
      })
      .catch(function () { hataGoster("Bağlantı kurulamadı. İnternet bağlantınızı kontrol edin ya da info@novaart3d.com adresine yazın."); })
      .then(function () { dugme.disabled = false; dugme.textContent = "Talebi gönder"; });
  });

  $("#yeni-talep").addEventListener("click", function () {
    form.reset();
    durum.adet = { tekli: 0, ekip: 1, ek: 0 };
    form.hidden = false;
    $("#basari").hidden = true;
    ciz();
  });

  // Bağlantıyla yıllık açma: fiyatlar.html?donem=yillik
  if (/[?&]donem=yillik\b/.test(location.search)) durum.yillik = true;
  ciz();
})();
