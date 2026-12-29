function escapeHtml(str){
  if (str === null || str === undefined) return "";
  return String(str).replace(/[&<>"']/g, ch => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function safeUrl(url){
  const trimmed = String(url || "").trim();
  if (/^https?:\/\//i.test(trimmed)) return escapeHtml(trimmed);
  return "#";
}

function fallbackCopy(text, onSuccess){
  try{
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    if(onSuccess) onSuccess();
  }catch(e){
    alert('تعذر النسخ التلقائي، يرجى النسخ يدويًا');
  }
}

function copyTextToClipboard(text, btnEl){
  const showSuccess = () => {
    if(!btnEl) return;
    const original = btnEl.innerHTML;
    btnEl.innerHTML = '<i class="fa-solid fa-check"></i> تم النسخ';
    setTimeout(() => { btnEl.innerHTML = original; }, 1500);
  };
  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(showSuccess).catch(() => fallbackCopy(text, showSuccess));
  } else {
    fallbackCopy(text, showSuccess);
  }
}

async function getListings(){
  if (!window.db) return null;
  try{
    const snap = await window.db.collection("buildings").get();
    return snap.docs.map(doc => ({docId: doc.id, ...doc.data(), id: doc.data().id || doc.id})).filter(item => item.status !== "مؤرشف");
  }catch(e){
    console.warn("تعذر تحميل العروض من قاعدة البيانات", e);
    return null;
  }
}

document.getElementById("filtersToggleBtn").addEventListener("click", function(){
  const open = document.getElementById("filtersPanel").classList.toggle("filters-open");
  this.setAttribute("aria-expanded", String(open));
  document.getElementById("filtersToggleChevron").className = open ? "fa-solid fa-chevron-up" : "fa-solid fa-chevron-down";
});

let addressFilterListings = [];
function cityMatches(value, query){
  return addressSearchKey(value).includes(addressSearchKey(query));
}
makeAddressSearch(document.getElementById("filterCity"), () => addressFilterListings.map(d => String(d.city || "").trim()).filter(Boolean));
makeAddressSearch(document.getElementById("filterNeighborhood"), () => {
  const city = document.getElementById("filterCity").value;
  return addressFilterListings.filter(d => cityMatches(d.city, city)).map(d => String(d.neighborhood || "").trim()).filter(Boolean);
});
document.getElementById("filterCity").addEventListener("input", () => {
  document.getElementById("filterNeighborhood").value = "";
});

function renderCardHTML(item){
  const {id, type, offerType, rentPrice, floor, location, landArea, buildArea, facades, asking, price, photos, notes} = item;

  const copyText = `رقم: ${id}
نوع العقار: ${type}
نوع العرض: ${offerType || "بيع"}
الدور: ${floor}
مساحة الأرض: ${landArea}
مسطح البناء: ${buildArea}
الواجهات: ${facades}
السوم: ${asking}
السعر: ${price} ريال
${rentPrice ? "سعر الإيجار: " + rentPrice + " ريال\n" : ""}ملاحظات: ${notes}
الموقع: ${location}
الصور: ${photos}`;

  return `
<div class="card"
  data-offer-number="${escapeHtml(id)}"
  data-id="${escapeHtml(id)}"
  data-city="${escapeHtml(item.city || "")}"
  data-neighborhood="${escapeHtml(item.neighborhood || "")}"
  data-type="${escapeHtml(type)}"
  data-offer-type="${escapeHtml(offerType || "بيع")}"
  data-price="${escapeHtml(price)}"
  data-land-area="${escapeHtml(landArea)}"
  data-build-area="${escapeHtml(buildArea)}">

  ${rentalCoverHTML(item)}
  <div class="card-header">${escapeHtml(type)} – رقم ${escapeHtml(id)}</div>

  <div class="card-body">

    <span class="rent-type-badge">${escapeHtml(offerType || "بيع")}</span>
    <div class="price-row">
      <span class="price">${price ? Number(price).toLocaleString() : "-"} ريال</span>
    </div>
    ${rentPrice ? `<div class="asking-line">سعر الإيجار: ${escapeHtml(rentPrice)} ريال</div>` : ``}
    ${asking ? `<span class="rent-type-badge">السوم: ${escapeHtml(asking)}</span>` : ``}

    <div class="features">
      <div><i class="fa-solid fa-layer-group"></i> الدور: ${escapeHtml(floor) || "-"}</div>
      <div><i class="fa-solid fa-vector-square"></i> مساحة الأرض: ${escapeHtml(landArea) || "-"}</div>
      <div><i class="fa-solid fa-ruler-combined"></i> مسطح البناء: ${escapeHtml(buildArea) || "-"}</div>
      <div><i class="fa-solid fa-border-all"></i> الواجهات: ${escapeHtml(facades) || "-"}</div>
    </div>

    ${notes ? `<div class="notes">📝 ${escapeHtml(notes)}</div>` : ``}
  </div>

  <div class="card-actions">
    <a class="btn-location" href="${safeUrl(location)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-location-dot"></i> الموقع</a>
    <a class="btn-photos" href="${safeUrl(photos)}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-images"></i> الصور</a>
    <a class="btn-whatsapp" href="https://wa.me/966534108666?text=السلام عليكم , انا مهتم%20بالعقار%20رقم%20${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-whatsapp"></i> واتساب</a>
    <button type="button" class="btn-copy" data-copy-text="${escapeHtml(copyText)}"><i class="fa-solid fa-copy"></i> نسخ</button>
  </div>
</div>
`;
}

document.addEventListener("click", function(e){
  const btn = e.target.closest(".btn-copy[data-copy-text]");
  if (!btn) return;
  copyTextToClipboard(btn.dataset.copyText, btn);
});

async function buildCards(){
  const cards = document.getElementById("cards");
  cards.innerHTML = "";
  const listings = await getListings();
  if (listings === null){
    cards.innerHTML = `<div class="load-error">⚠️ حدث خطأ أثناء تحميل العروض. يرجى إعادة تحميل الصفحة أو التواصل معنا مباشرة عبر واتساب.</div>`;
    return;
  }
  listings.sort((a,b) => (parseInt(a.id)||0) - (parseInt(b.id)||0));
  addressFilterListings = listings;
  cards.innerHTML = listings.map(renderCardHTML).join("");
  loadRentalCovers(listings);
  addAutoMapMarkers(listings);
  applyFilters();
  applyPreviewParam();
}

function goToCard(id){
  const card = document.querySelector(`.card[data-id="${CSS.escape(String(id))}"]`);
  if (!card) return;
  document.querySelectorAll(".card.card-highlight").forEach(c => c.classList.remove("card-highlight"));
  card.scrollIntoView({behavior:"smooth", block:"center"});
  void card.offsetWidth;
  card.classList.add("card-highlight");
  setTimeout(() => card.classList.remove("card-highlight"), 3000);
}

function applyPreviewParam(){
  const params = new URLSearchParams(location.search);
  const id = params.get("preview");
  if (!id) return;
  if (params.get("embed") === "1"){
    document.querySelectorAll(".card").forEach(c => {
      if (c.dataset.id !== String(id)) c.remove();
    });
  } else {
    goToCard(id);
  }
}

const mapMarkersById = {};

function addAutoMapMarkers(listings){
  if (typeof BuildingsMap === "undefined" || !BuildingsMap) return;
  Object.values(mapMarkersById).forEach(marker => BuildingsMap.removeLayer(marker));
  Object.keys(mapMarkersById).forEach(key => delete mapMarkersById[key]);

  listings.forEach(item => {
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lng);
    if (!isFinite(lat) || !isFinite(lng)) return;
    const popup = item.location
      ? `<a href="${safeUrl(item.location)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.id)}</a>`
      : `${escapeHtml(item.id)}`;
    const marker = L.marker([lat, lng]).addTo(BuildingsMap).bindPopup(popup);
    mapMarkersById[String(item.id)] = marker;
  });
}

function syncMapMarkersWithFilters(){
  if (typeof BuildingsMap === "undefined" || !BuildingsMap) return;
  document.querySelectorAll(".card").forEach(card => {
    const marker = mapMarkersById[card.dataset.id];
    if (!marker) return;
    const visible = card.style.display !== "none";
    if (visible && !BuildingsMap.hasLayer(marker)) marker.addTo(BuildingsMap);
    if (!visible && BuildingsMap.hasLayer(marker)) BuildingsMap.removeLayer(marker);
  });
}

let propertyOfferMode = "all";
function setPropertyOfferMode(mode){
  propertyOfferMode = mode;
  document.querySelectorAll("[data-property-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.propertyMode === mode)));
  applyFilters();
}
document.querySelectorAll("[data-property-mode]").forEach(b => b.addEventListener("click", () => setPropertyOfferMode(b.dataset.propertyMode)));

function resetFilters(){
  setPropertyOfferMode("all");
  ["filterOfferNumber","filterCity","filterNeighborhood","filterType","minPriceInput","maxPriceInput","minLandAreaInput","maxLandAreaInput","minBuildAreaInput","maxBuildAreaInput"].forEach(id=>{
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  applyFilters();
}

function applyFilters(){
  const normalizeOfferNumber = value => String(value || "").trim()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776));
  const offerNumber = normalizeOfferNumber(document.getElementById("filterOfferNumber").value);
  const city = document.getElementById("filterCity").value;
  const neighborhood = document.getElementById("filterNeighborhood").value;
  const type = document.getElementById("filterType")?.value || "";
  const minPrice = parseInt(document.getElementById("minPriceInput")?.value || 0);
  const maxPrice = parseInt(document.getElementById("maxPriceInput")?.value || 9999999999);
  const minLandArea = parseInt(document.getElementById("minLandAreaInput")?.value || 0);
  const maxLandArea = parseInt(document.getElementById("maxLandAreaInput")?.value || 9999999999);
  const minBuildArea = parseInt(document.getElementById("minBuildAreaInput")?.value || 0);
  const maxBuildArea = parseInt(document.getElementById("maxBuildAreaInput")?.value || 9999999999);

  document.querySelectorAll(".card").forEach(card=>{
    let show = !offerNumber || normalizeOfferNumber(card.dataset.offerNumber) === offerNumber;
    const cardType = card.dataset.type;
    const cardPrice = parseInt((card.dataset.price || "0").replace(/[^0-9]/g,"")) || 0;
    const cardLandArea = parseInt((card.dataset.landArea || "0").replace(/[^0-9]/g,"")) || 0;
    const cardBuildArea = parseInt((card.dataset.buildArea || "0").replace(/[^0-9]/g,"")) || 0;

    if(propertyOfferMode !== "all" && card.dataset.offerType !== propertyOfferMode && card.dataset.offerType !== "بيع وإيجار") show = false;
    if(city && !cityMatches(card.dataset.city, city)) show = false;
    if(neighborhood && !cityMatches(card.dataset.neighborhood, neighborhood)) show = false;
    if(type && cardType !== type) show = false;
    if(cardPrice < minPrice || cardPrice > maxPrice) show = false;
    if(cardLandArea < minLandArea || cardLandArea > maxLandArea) show = false;
    if(cardBuildArea < minBuildArea || cardBuildArea > maxBuildArea) show = false;

    card.style.display = show ? "" : "none";
  });

  syncMapMarkersWithFilters();
}

["filterOfferNumber","filterCity","filterNeighborhood","filterType","minPriceInput","maxPriceInput","minLandAreaInput","maxLandAreaInput","minBuildAreaInput","maxBuildAreaInput"]
  .forEach(id => {
    document.getElementById(id)?.addEventListener("change", applyFilters);
    document.getElementById(id)?.addEventListener("input", applyFilters);
  });

document.getElementById("sortSelect")?.addEventListener("change", function(){
  const container = document.querySelector(".cards");
  const cards = Array.from(container.children);
  const value = this.value;
  if(!value) return;
  let key = "", dir = 1;
  if(value.includes("price")) key = "price";
  if(value.includes("landArea")) key = "landArea";
  if(value.endsWith("desc")) dir = -1;
  const dataKey = key === "landArea" ? "landArea" : key;
  cards.sort((a,b)=>{
    const aVal = parseInt((a.dataset[dataKey]||"0").replace(/[^0-9]/g,"")) || 0;
    const bVal = parseInt((b.dataset[dataKey]||"0").replace(/[^0-9]/g,"")) || 0;
    return (aVal - bVal) * dir;
  });
  cards.forEach(card => container.appendChild(card));
});

window.addEventListener("load", buildCards);
