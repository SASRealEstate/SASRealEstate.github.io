/* Admin-only manual cover selection. The Apps Script endpoint independently verifies every operation. */
(function(){
  const model = window.RentalThumbnail;
  const el = id => document.getElementById(id);
  let listings = [], reviews = new Map(), running = false, stopRequested = false, epoch = 0;
  let modal = null;
  const user = () => auth.currentUser && userRole === "admin" ? auth.currentUser.uid : null;
  const message = text => { el("thumbnailProgress").textContent = text; };
  function guard(uid, version){
    if (!uid || user() !== uid || version !== epoch) throw new Error("انتهت جلسة المراجعة.");
  }
  async function call(action, id, extra = {}){
    const uid = user(), version = epoch;
    guard(uid, version);
    const response = await fetch(PHOTO_UPLOAD_URL, {
      method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify({...extra, action, listingDocId:id, idToken:await auth.currentUser.getIdToken()})
    });
    const result = await response.json();
    guard(uid, version);
    if (!result.success){
      const error = new Error(result.error || "تعذر تنفيذ العملية.");
      error.code = result.code;
      throw error;
    }
    if (result.review) reviews.set(id, result.review);
    return result;
  }
  function currentReview(item){
    const review = reviews.get(item.docId);
    return model.matches(review, item) ? review : null;
  }
  function visibleListings(){
    const status = el("thumbnailListingStatus").value;
    const reviewStatus = el("thumbnailReviewStatus").value;
    const number = el("thumbnailOfferSearch").value.trim().replace(/[٠-٩۰-۹]/g, d => String(d.charCodeAt(0) - (d <= "٩" ? 1632 : 1776)));
    return listings.filter(item => {
      const review = currentReview(item);
      const state = review?.status || "missing";
      return (status === "all" || (status === "active" ? model.active(item) : item.status === "مؤرشف")) &&
        (reviewStatus === "all" || state === reviewStatus) && (!number || String(item.id || item.docId) === number);
    });
  }
  function button(text, fn, disabled = false){
    const b = document.createElement("button");
    b.type = "button"; b.textContent = text; b.disabled = disabled;
    b.addEventListener("click", async () => {
      if (!user()) return;
      b.disabled = true;
      try { await fn(); } catch (error) { if (user()) message(error.message); }
      finally { b.disabled = false; }
    });
    return b;
  }
  function preview(image){
    const box = document.createElement("div"); box.className = "rental-cover";
    const src = model.image(image);
    if (src){
      const img = document.createElement("img"); img.src = src; img.alt = "صورة الغلاف";
      img.loading = "lazy"; box.appendChild(img);
    } else {
      const text = document.createElement("span"); text.className = "rental-cover-placeholder";
      text.textContent = "بدون غلاف"; box.appendChild(text);
    }
    return box;
  }
  function render(){
    const grid = el("thumbnailGrid"); grid.replaceChildren();
    const labels = {pending:"بانتظار الاعتماد", approved:"معتمد", needs_attention:"يحتاج مراجعة"};
    for (const item of visibleListings()){
      const review = currentReview(item);
      const card = document.createElement("article"); card.className = "thumbnail-review-card";
      card.dataset.reviewStatus = review?.status || "missing";
      card.appendChild(preview(review?.image));
      const details = document.createElement("div"); details.className = "thumbnail-review-details";
      const title = document.createElement("strong");
      title.textContent = "عرض " + (item.id || item.docId) + " — " + (model.active(item) ? "نشط" : "مؤرشف");
      const status = document.createElement("p");
      status.textContent = [item.city, item.neighborhood, labels[review?.status] || "بدون غلاف", review?.reason,
        review?.moreMedia ? "يوجد المزيد من الوسائط في قائمة التغيير." : ""].filter(Boolean).join(" — ");
      const actions = document.createElement("div"); actions.className = "thumbnail-actions";
      actions.appendChild(button("تغيير / اختيار", () => choose(item), running));
      if (model.image(review?.image) && review.status !== "approved") actions.appendChild(button("اعتماد", async () => {
        await call("thumbnailApprove", item.docId); render();
      }, running));
      if (review) actions.appendChild(button("إزالة الغلاف", async () => {
        await call("thumbnailRemove", item.docId); reviews.delete(item.docId); render();
      }, running));
      details.append(title, status, actions); card.appendChild(details); grid.appendChild(card);
    }
    if (!grid.children.length) grid.textContent = "لا توجد عروض مطابقة.";
  }
  function closeModal(){ if (modal) modal.remove(); modal = null; }
  async function choose(item){
    closeModal();
    const uid = user(), version = epoch;
    const overlay = document.createElement("div"); overlay.className = "thumbnail-modal";
    const panel = document.createElement("div"); panel.className = "thumbnail-modal-panel";
    panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "اختيار غلاف العرض " + (item.id || item.docId));
    const header = document.createElement("div"); header.className = "thumbnail-modal-header";
    const title = document.createElement("h3"); title.textContent = "غلاف العرض " + (item.id || item.docId);
    const previousFocus = document.activeElement;
    const dismiss = () => { closeModal(); previousFocus?.focus(); };
    const close = button("إغلاق", dismiss); header.append(title, close);
    const hint = document.createElement("p");
    hint.textContent = "اختر صورة أو لقطة فيديو من المجلد، أو ارفع صورة غلاف منفصلة. ثم اعتمدها لتظهر للزبائن.";
    const uploadLabel = document.createElement("label"); uploadLabel.textContent = "رفع غلاف من الجهاز ";
    const upload = document.createElement("input"); upload.type = "file"; upload.accept = "image/jpeg,image/png,image/webp";
    uploadLabel.appendChild(upload);
    const progress = document.createElement("p"); progress.setAttribute("role", "status");
    const gallery = document.createElement("div"); gallery.className = "thumbnail-candidates";
    let offset = 0, busy = false;
    const more = button("تحميل صور المجلد", async () => {
      if (busy) return;
      busy = true; progress.textContent = "جارٍ قراءة الصور ولقطات الفيديو...";
      try {
        const data = await call("thumbnailCandidates", item.docId, {offset});
        guard(uid, version); if (modal !== overlay) return;
        for (const candidate of data.candidates){
          const pick = button("", async () => {
            await call("thumbnailSave", item.docId, {sourceFileId:candidate.id});
            dismiss(); render(); message("تم حفظ المقترح. اضغط اعتماد لإظهاره للزبائن.");
          });
          pick.className = "thumbnail-candidate";
          const image = document.createElement("img"); image.src = model.image(candidate.image); image.alt = candidate.name; image.loading = "lazy";
          const name = document.createElement("span"); name.textContent = candidate.name + (candidate.kind === "video-frame" ? " — لقطة فيديو" : "");
          pick.append(image, name); gallery.appendChild(pick);
        }
        offset = data.nextOffset;
        more.hidden = offset === null;
        more.textContent = "تحميل المزيد";
        progress.textContent = data.unavailable ? "بعض الملفات ليس لها معاينة جاهزة في Drive. جرّب لاحقًا أو ارفع غلافًا منفصلًا." : "";
        if (!gallery.children.length && offset === null) progress.textContent = "لا توجد صور أو لقطات جاهزة. ارفع غلافًا من الجهاز أو جرّب بعد تجهيز Drive للفيديو.";
      } finally { busy = false; }
    });
    upload.addEventListener("change", async () => {
      if (!upload.files[0]) return;
      upload.disabled = true;
      try {
        const image = await window.prepareRentalCover(upload.files[0]);
        guard(uid, version); if (modal !== overlay) return;
        await call("thumbnailSave", item.docId, {image});
        dismiss(); render(); message("تم حفظ الغلاف. اضغط اعتماد لإظهاره للزبائن.");
      } catch (error) { progress.textContent = error.message; }
      finally { upload.disabled = false; }
    });
    panel.append(header, hint, uploadLabel, progress, gallery, more); overlay.appendChild(panel);
    overlay.addEventListener("click", e => { if (e.target === overlay) dismiss(); });
    overlay.addEventListener("keydown", e => {
      if (e.key === "Escape") dismiss();
      if (e.key === "Tab"){
        const focusable = [...panel.querySelectorAll("button:not(:disabled),input:not(:disabled)")].filter(n => !n.hidden);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first){ e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last){ e.preventDefault(); first?.focus(); }
      }
    });
    modal = overlay; document.body.appendChild(overlay); close.focus(); more.click();
  }
  function setRunning(value){
    running = value;
    el("thumbnailApproveVisible").disabled = value; el("thumbnailReload").disabled = value;
    el("thumbnailStop").disabled = !value; render();
  }
  async function open(){
    if (!user() || running) return;
    const uid = user(), version = ++epoch;
    message("جارٍ تحميل العروض والأغلفة...");
    try {
      const [offers, proposals] = await Promise.all([db.collection("listings").get(), db.collection("rentalThumbnailReviews").get()]);
      guard(uid, version);
      listings = offers.docs.map(doc => ({...doc.data(), docId:doc.id})).filter(model.apartment)
        .sort((a,b) => Number(a.id || a.docId) - Number(b.id || b.docId));
      reviews = new Map(proposals.docs.map(doc => [doc.id, doc.data()]));
      render(); message("تم تحميل " + listings.length + " عرض. اختر الغلاف يدويًا ثم اعتمده لإظهاره للزبائن.");
    } catch (error) { if (epoch === version && user()) message("تعذر التحميل. تأكد من نشر قواعد الأغلفة الجديدة. " + error.message); }
  }
  for (const id of ["thumbnailListingStatus", "thumbnailReviewStatus", "thumbnailOfferSearch"]) el(id).addEventListener("input", render);
  el("thumbnailStop").addEventListener("click", () => { stopRequested = true; message("سيتم الإيقاف بعد انتهاء العرض الحالي."); });
  el("thumbnailReload").addEventListener("click", open);
  el("thumbnailApproveVisible").addEventListener("click", async () => {
    if (running || !user()) return;
    const uid = user(), version = epoch;
    const queue = visibleListings().filter(item => currentReview(item)?.status === "pending" && model.image(currentReview(item)?.image));
    if (!queue.length) return message("لا توجد مقترحات ظاهرة تنتظر الاعتماد.");
    stopRequested = false; setRunning(true);
    let approved = 0;
    try {
      for (const item of queue){
        guard(uid, version); if (stopRequested) break;
        await call("thumbnailApprove", item.docId); approved++;
        message("تم اعتماد " + approved + " من " + queue.length);
        if (approved < queue.length) await new Promise(resolve => setTimeout(resolve, 1100));
      }
    } catch (error) { if (epoch === version && user()) message(error.message); }
    finally { if (epoch === version) setRunning(false); }
  });
  window.RentalThumbnailAdmin = {
    open,
    stop(){ stopRequested = true; closeModal(); },
    clear(){ epoch++; stopRequested = true; listings = []; reviews.clear(); closeModal(); setRunning(false); el("thumbnailGrid").replaceChildren(); message(""); }
  };
})();

// Reused both during normal uploads and in the review screen. Output is a compact actual photograph.
window.prepareRentalCover = async function(file){
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error("اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 8 ميجا.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve,reject) => { image.onload = resolve; image.onerror = () => reject(new Error("تعذر قراءة الصورة.")); image.src = url; });
    const canvas = document.createElement("canvas");
    for (const width of [640,480,320]){
      const scale = Math.min(1, width / image.naturalWidth);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff"; context.fillRect(0,0,canvas.width,canvas.height); context.drawImage(image,0,0,canvas.width,canvas.height);
      const data = canvas.toDataURL("image/jpeg", .75);
      if (window.RentalThumbnail.image(data)) return data;
    }
    throw new Error("الصورة كبيرة جدًا، اختر لقطة أخرى.");
  } finally { URL.revokeObjectURL(url); }
};
