/* Public pages only download approved covers for the displayed offers. */
(function(){
  const covers = new Map(), requested = new Set();
  const model = window.RentalThumbnail;
  const category = item => document.body.dataset.coverCategory || (model.apartment(item) ? "rent" : "workers");
  const key = item => model.key(item, category(item));
  const label = name => typeof t === "function" ? t(name) : ({coverPhoto:"صورة العرض",coverUnavailable:"صورة الغلاف غير متوفرة"}[name]);
  window.rentalCoverHTML = function(item){
    return `<div class="rental-cover" data-cover-listing="${escapeHtml(key(item))}"><div class="rental-cover-placeholder"><img src="Logo.png" alt="" width="64" height="64"><span>${escapeHtml(label("coverUnavailable"))}</span></div></div>`;
  };
  function paint(listings){
    const byId = new Map(listings.map(item => [key(item), item]));
    document.querySelectorAll("[data-cover-listing]").forEach(box => {
      const id = box.dataset.coverListing, listing = byId.get(id), cover = covers.get(id);
      if (!listing || !model.matches(cover, listing, category(listing)) || !model.image(cover.image)) return;
      const image = document.createElement("img"); image.src = cover.image;
      const placeholder = box.firstElementChild?.cloneNode(true);
      image.alt = label("coverPhoto") + " " + String(listing.id || id);
      image.loading = "lazy"; image.decoding = "async"; image.width = 640; image.height = 360;
      image.addEventListener("error", () => {
        if (image.parentElement === box && placeholder) box.replaceChildren(placeholder);
      }, {once:true});
      box.replaceChildren(image);
    });
  }
  window.loadRentalCovers = async function(listings){
    const apartments = listings.filter(item => model.active(item));
    const ids = apartments.map(key).filter(id => !requested.has(id));
    ids.forEach(id => requested.add(id));
    paint(apartments);
    try {
      // Query only these active offers; archived covers and proposals are never fetched.
      for (let start = 0; start < ids.length; start += 30){
        const snap = await db.collection("rentalThumbnails").where(firebase.firestore.FieldPath.documentId(), "in", ids.slice(start,start+30)).get();
        snap.docs.forEach(doc => covers.set(doc.id, doc.data()));
      }
      paint(apartments);
    } catch (error) {
      // Missing deployment/rules or network failure must not prevent viewing the offers.
      console.warn("تعذر تحميل صور الأغلفة؛ العروض متاحة بدونها.");
    }
  };
})();
