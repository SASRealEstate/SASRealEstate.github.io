/* Admin-only manual cover selection. The Apps Script endpoint independently verifies every operation. */
(function(){
  const model = window.RentalThumbnail;
  const el = id => document.getElementById(id);
  let listings = [], reviews = new Map(), running = false, stopRequested = false, epoch = 0;
  let modal = null, coverCategory = "rent", readyCategory = null;
  const user = () => auth.currentUser && userRole === "admin" ? auth.currentUser.uid : null;
  const message = text => { el("thumbnailProgress").textContent = text; };
  function guard(uid, version){
    if (!uid || user() !== uid || version !== epoch) throw new Error("انتهت جلسة المراجعة.");
  }
  async function call(action, id, extra = {}){
    const uid = user(), version = epoch, category = coverCategory;
    guard(uid, version);
    if (category !== "rent" && action !== "thumbnailCapabilities" && readyCategory !== category) throw new Error("حدّث AppsScriptComplete.gs وانشر إصدارًا جديدًا لتفعيل أغلفة هذا القسم.");
    const response = await fetch(PHOTO_UPLOAD_URL, {
      method:"POST", headers:{"Content-Type":"text/plain;charset=utf-8"},
      body:JSON.stringify({...extra, action, category, listingDocId:id, idToken:await auth.currentUser.getIdToken()})
    });
    const result = await response.json();
    guard(uid, version);
    if (!result.success){
      const error = new Error(result.error || "تعذر تنفيذ العملية.");
      error.code = result.code;
      throw error;
    }
    if (result.review) reviews.set(model.key({docId:id}, category), result.review);
    return result;
  }
  function currentReview(item){
    const review = reviews.get(model.key(item, coverCategory));
    return model.matches(review, item, coverCategory) ? review : null;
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
        await call("thumbnailRemove", item.docId); reviews.delete(model.key(item, coverCategory)); render();
      }, running));
      details.append(title, status, actions); card.appendChild(details); grid.appendChild(card);
    }
    if (!grid.children.length) grid.textContent = "لا توجد عروض مطابقة.";
  }
  function closeModal(){ if (modal) { modal.release?.(); modal.remove(); } modal = null; }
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
    hint.textContent = "اختر أي صورة من المجلد، أو ارفع لقطة شاشة من جهازك. جميع الصور تظهر هنا؛ الفيديوهات لا تُعرض كأغلفة.";
    const uploadLabel = document.createElement("label"); uploadLabel.textContent = "رفع غلاف من الجهاز ";
    const upload = document.createElement("input"); upload.type = "file"; upload.accept = "image/jpeg,image/png,image/webp";
    uploadLabel.appendChild(upload);
    const progress = document.createElement("p"); progress.setAttribute("role", "status");
    const gallery = document.createElement("div"); gallery.className = "thumbnail-candidates";
    let offset = 0, busy = false, previewing = 0;
    const waiting = [];
    const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting){ observer.unobserve(entry.target); waiting.push(entry.target.loadPreview); pump(); }
      });
    }, {root:panel, rootMargin:"150px"}) : null;
    overlay.release = () => { observer?.disconnect(); waiting.length = 0; };
    async function pump(){
      while (previewing < 2 && waiting.length && modal === overlay){
        const job = waiting.shift(); previewing++;
        job().finally(() => { previewing--; pump(); });
      }
    }
    function addCandidate(candidate){
      const card = document.createElement("div"); card.className = "thumbnail-candidate";
      let coverImage = "";
      const pick = button("جارٍ تحميل المعاينة...", async () => {
        await call("thumbnailSave", item.docId, {sourceFileId:candidate.id, image:coverImage});
        dismiss(); render(); message("تم حفظ الصورة. اضغط اعتماد لإظهارها للزبائن.");
      }, true);
      const name = document.createElement("span"); name.textContent = candidate.name;
      const original = document.createElement("a");
      original.href = "https://drive.google.com/file/d/" + encodeURIComponent(candidate.id) + "/view";
      original.target = "_blank"; original.rel = "noopener noreferrer"; original.textContent = "فتح الصورة في Drive";
      card.append(pick, name, original); gallery.appendChild(card);
      pick.loadPreview = async () => {
        try {
          const result = await call("thumbnailPreview", item.docId, {sourceFileId:candidate.id});
          guard(uid, version); if (modal !== overlay) return;
          try {
            coverImage = await window.prepareRentalCoverData(result.image);
          } catch (decodeError) {
            const original = await call("thumbnailPreview", item.docId, {sourceFileId:candidate.id, original:true});
            guard(uid, version); if (modal !== overlay) return;
            coverImage = await window.prepareRentalCoverData(original.image);
          }
          if (modal !== overlay) return;
          const image = document.createElement("img"); image.alt = candidate.name;
          await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = () => reject(new Error("تعذر عرض المعاينة."));
            image.src = coverImage;
          });
          if (modal !== overlay) return;
          pick.replaceChildren(image); pick.disabled = false;
        } catch (error) {
          if (modal === overlay) pick.textContent = "تعذرت المعاينة. افتح الصورة في Drive أو ارفع لقطة الشاشة.";
        }
      };
      if (observer) observer.observe(pick);
      else { waiting.push(pick.loadPreview); pump(); }
    }
    const more = button("عرض جميع صور المجلد", async () => {
      if (busy) return;
      busy = true;
      try {
        do {
          progress.textContent = "جارٍ عرض جميع الصور... " + gallery.children.length;
          const data = await call("thumbnailCandidates", item.docId, {offset});
          guard(uid, version); if (modal !== overlay) return;
          data.candidates.forEach(addCandidate);
          offset = data.nextOffset;
        } while (offset !== null);
        more.hidden = true;
        progress.textContent = gallery.children.length ? "عدد الصور: " + gallery.children.length
          : "لا توجد ملفات صور مباشرة في هذا المجلد. للفيديو، التقط لقطة شاشة وارفعها من جهازك.";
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
    coverCategory = currentCategory === "rent" && currentRentalSection === "workers" ? "workers" : currentCategory;
    readyCategory = null;
    listings = []; reviews.clear(); el("thumbnailGrid").replaceChildren();
    const collection = ["rent","workers"].includes(coverCategory) ? "listings" : coverCategory;
    el("thumbnailHeading").textContent = "أغلفة " + cat().label;
    message("جارٍ تحميل العروض والأغلفة...");
    try {
      if (coverCategory !== "rent") {
        try {
          const support = await call("thumbnailCapabilities", "");
          if (!Array.isArray(support.categories) || !support.categories.includes(coverCategory)) throw new Error("Unsupported cover category");
          readyCategory = coverCategory;
        } catch (error) { throw new Error("حدّث AppsScriptComplete.gs وانشر إصدارًا جديدًا لتفعيل أغلفة هذا القسم."); }
      }
      const [offers, proposals] = await Promise.all([db.collection(collection).get(), db.collection("rentalThumbnailReviews").get()]);
      guard(uid, version);
      listings = offers.docs.map(doc => ({...doc.data(), docId:doc.id})).filter(item => model.inCategory(item, coverCategory))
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
  if (!file || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw new Error("اختر صورة JPG أو PNG أو WebP بحجم لا يتجاوز 20 ميجا.");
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


// Validate by actually decoding the photograph, not just checking its data-URL prefix.
window.prepareRentalCoverData = async function(value){
  const match = String(value || "").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if (!match || match[2].length > 28 * 1024 * 1024) throw new Error("بيانات معاينة غير صالحة.");
  const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0));
  return window.prepareRentalCover(new Blob([bytes], {type:match[1]}));
};
