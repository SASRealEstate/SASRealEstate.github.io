(() => {
  const section = document.getElementById("requestsSection");
  const panel = section.querySelector(".panel");
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  tabs.setAttribute("aria-label", "أقسام طلبات العقار");
  section.insertBefore(tabs, panel);
  const addPanel = document.createElement("div");
  addPanel.className = "panel";
  section.insertBefore(addPanel, panel);
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.style.cursor = "pointer";
  summary.style.fontWeight = "700";
  summary.style.color = "var(--olive-dark)";
  details.appendChild(summary);
  const formArea = document.createElement("div");
  details.appendChild(formArea);
  addPanel.appendChild(details);
  let selected = "شراء";
  const kinds = [["شراء", "طلبات الشراء"], ["إيجار", "طلبات الإيجار"], ["تمويل", "طلبات التمويل"]];

  function category(d){
    if (["شراء", "إيجار", "تمويل"].includes(d.requestCategory)) return d.requestCategory;
    const old = d.requestType || d.request_type || "";
    if (["إيجار", "تأجير"].includes(old)) return "إيجار";
    if (old === "شراء") return "شراء";
    if (d.financing) return "تمويل";
    return "شراء";
  }
  function renderTabs(){
    tabs.replaceChildren();
    for (const [key, label] of kinds){
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tab-btn" + (key === selected ? " active" : "");
      button.textContent = label;
      button.setAttribute("aria-pressed", String(key === selected));
      button.addEventListener("click", () => {
        if (selected === key) return;
        selected = key;
        requestTypeFilter = "all";
        requestStatusFilter = "all";
        renderRequestStatusFilter();
        renderTabs();
        renderRequestsList(lastRequestDocs);
      });
      tabs.appendChild(button);
    }
    addPanel.hidden = selected === "تمويل";
    addPanel.style.display = selected === "تمويل" ? "none" : "";
    details.hidden = selected === "تمويل";
    details.style.display = selected === "تمويل" ? "none" : "";
    details.open = false;
    summary.textContent = "إضافة طلب";
    formArea.replaceChildren();
    if (selected !== "تمويل") formArea.appendChild(makeForm(selected));
  }
  function locationRow(value = ""){
    const row = document.createElement("div");
    row.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:8px 0;align-items:end";
    const parts = String(value).split(" - ");
    function cell(label, input){
      const wrap = document.createElement("div"); wrap.className = "req-edit-field";
      const title = document.createElement("label"); title.textContent = label;
      wrap.append(title, input); row.appendChild(wrap);
    }
    const region = document.createElement("select");
    const city = document.createElement("select");
    const neighborhood = document.createElement("input");
    neighborhood.type = "text"; neighborhood.placeholder = "اسم الحي";
    function options(select, values, placeholder, selected){
      select.replaceChildren(new Option(placeholder, ""));
      for (const v of values) select.add(new Option(v, v));
      if (selected && !values.includes(selected)) select.add(new Option(selected, selected));
      select.value = selected || "";
    }
    let initialRegion = parts[0] && Object.prototype.hasOwnProperty.call(REGIONS_CITIES, parts[0]) ? parts[0] : "";
    let initialCity = initialRegion ? (parts[1] || "") : (parts[0] || "");
    neighborhood.value = (initialRegion ? parts.slice(2) : parts.slice(1)).join(" - ");
    options(region, Object.keys(REGIONS_CITIES), "المنطقة", initialRegion);
    options(city, REGIONS_CITIES[initialRegion] || [], "المدينة", initialCity);
    region.addEventListener("change", () => options(city, REGIONS_CITIES[region.value] || [], "المدينة", ""));
    cell("المنطقة", region); cell("المدينة", city); cell("الحي", neighborhood);
    const remove = document.createElement("button"); remove.type = "button";
    remove.className = "btn-cancel"; remove.textContent = "حذف الموقع";
    remove.addEventListener("click", () => row.remove()); row.appendChild(remove);
    row.readLocation = () => [region.value, city.value, neighborhood.value.trim()].filter(Boolean).join(" - ");
    return row;
  }
  function makeForm(kind, existing = null){
    const form = document.createElement("form");
    const grid = document.createElement("div"); grid.className = "req-edit-grid";
    const addField = (field, value) => {
      const el = buildEditField(field, value);
      grid.appendChild(el);
      return el;
    };
    const kindField = addField({key:"requestCategory", label:"نوع الطلب", type:"select", options:["شراء","إيجار"]}, kind);
    const kindInput = kindField.querySelector("select"); kindInput.required = true;
    Array.from(kindInput.options).find(option => option.value === "شراء").textContent = "بيع";
    const capacityField = addField({key:"capacity", label:"صفة العميل", type:"select", options:[]}, "");
    const capacity = capacityField.querySelector("select");
    addField({key:"name", label:"اسم العميل", type:"text"}, existing?.name);
    const phoneField = addField({key:"phone", label:"رقم العميل *", type:"tel"}, existing?.phone);
    phoneField.querySelector("input").required = true;
    addField({key:"type", label:"نوع العقار", type:"select", options:REQUEST_TYPE_OPTIONS}, existing?.type);
    const rooms = addField({key:"rooms", label:"عدد الغرف", type:"number"}, existing?.rooms);
    addField({key:"budgetMax", label:"الحد الأقصى للسعر (ريال)", type:"number"}, existing?.budgetMax || existing?.budget);
    const payment = addField({key:"paymentMethod", label:"طريقة الدفع", type:"select", options:["تمويل","كاش"]}, existing?.paymentMethod === "بنك" ? "تمويل" : existing?.paymentMethod);
    const locationField = document.createElement("div"); locationField.className = "req-edit-field wide";
    const locLabel = document.createElement("label"); locLabel.textContent = "موقع العقار";
    const locations = document.createElement("div");
    const initial = Array.isArray(existing?.locations) && existing.locations.length ? existing.locations : [existing?.location || ""];
    initial.forEach(value => locations.appendChild(locationRow(value)));
    const add = document.createElement("button"); add.type = "button"; add.className = "btn-edit"; add.textContent = "إضافة موقع";
    add.addEventListener("click", () => locations.appendChild(locationRow()));
    locationField.append(locLabel, locations, add); grid.appendChild(locationField);
    grid.appendChild(payment);
    addField({key:"notes", label:"تفاصيل إضافية", type:"textarea", wide:true}, existing?.notes);
    addField({key:"status", label:"حالة المتابعة", type:"select", options:REQUEST_STATUSES.map(s => s.key)}, existing?.status || "جديد");
    function updateKind(){
      const rent = kindInput.value === "إيجار";
      const previous = capacity.value || existing?.capacity || "";
      capacity.replaceChildren(new Option("— اختر —", ""));
      for (const v of (rent ? ["مستأجر","وسيط"] : ["مشتري","وسيط"])) capacity.add(new Option(v,v));
      capacity.value = Array.from(capacity.options).some(o => o.value === previous) ? previous : "";
      rooms.style.display = rent ? "" : "none";
      payment.style.display = rent ? "none" : "";
    }
    kindInput.addEventListener("change", updateKind); updateKind();
    form.appendChild(grid);
    const save = document.createElement("button"); save.type = "submit"; save.className = "btn-save";
    save.textContent = existing ? "حفظ التعديل" : "حفظ الطلب";
    const msg = document.createElement("p"); msg.className = "status-msg"; form.append(save, msg);
    form.addEventListener("submit", async event => {
      event.preventDefault(); if (save.disabled) return;
      const data = {};
      form.querySelectorAll("[data-key]").forEach(input => { data[input.dataset.key] = input.value.trim(); });
      data.phone = data.phone.replace(/[\s()-]/g, "");
      if (!/^(?:\+?966|0)?5[0-9]{8}$/.test(data.phone)){
        msg.textContent = "يرجى إدخال رقم جوال سعودي صحيح."; msg.className = "status-msg err"; return;
      }
      data.locations = Array.from(locations.children).map(row => row.readLocation()).filter(Boolean);
      data.phoneKey = data.phone.replace(/\D/g, "");
      if (data.requestCategory === "إيجار") data.paymentMethod = "";
      else data.rooms = "";
      save.disabled = true;
      try{
        if (existing){
          await db.collection("propertyRequests").doc(existing.docId).update({...data, budget:firebase.firestore.FieldValue.delete(), budgetMin:firebase.firestore.FieldValue.delete()});
          form.dispatchEvent(new Event("request-saved", {bubbles:true}));
          msg.textContent = "تم حفظ التعديل.";
        } else {
          const number = await db.runTransaction(async tx => {
            const counter = db.collection("counters").doc("propertyRequests");
            const snap = await tx.get(counter);
            const next = (snap.exists ? Number(snap.data().count) || 0 : 0) + 1;
            const ref = db.collection("propertyRequests").doc(String(next));
            if ((await tx.get(ref)).exists) throw new Error("رقم الطلب مستخدم بالفعل. راجع عداد الطلبات.");
            tx.set(counter, {count:next}, {merge:true});
            tx.set(ref, {...data, requestNumber:next, createdAt:firebase.firestore.FieldValue.serverTimestamp()});
            tx.set(db.collection("customers").doc(data.phoneKey), {
              phone:data.phone, lastRequestAt:firebase.firestore.FieldValue.serverTimestamp(),
              lastRequestNumber:next, requestCount:firebase.firestore.FieldValue.increment(1)
            }, {merge:true});
            return next;
          });
          const savedKind = data.requestCategory;
          if (savedKind !== selected){
            selected = savedKind; requestTypeFilter = "all"; requestStatusFilter = "all";
            renderRequestStatusFilter(); renderTabs(); renderRequestsList(lastRequestDocs);
            const notice = document.createElement("p"); notice.className = "status-msg ok";
            notice.textContent = "تم حفظ الطلب رقم " + number; formArea.prepend(notice);
            return;
          }
          form.reset(); locations.replaceChildren(locationRow()); updateKind();
          msg.textContent = "تم حفظ الطلب رقم " + number;
        }
        msg.className = "status-msg ok";
      }catch(error){
        msg.textContent = "تعذر الحفظ: " + error.message; msg.className = "status-msg err";
      }finally{ save.disabled = false; }
    });
    return form;
  }
  const originalRender = renderRequestsList;
  renderRequestsList = function(docs){
    return originalRender(docs.filter(doc => category(doc.data()) === selected));
  };
  const originalEdit = openRequestEditModal;
  openRequestEditModal = function(docId, data){
    const kind = category(data);
    if (kind === "تمويل") return originalEdit(docId, data);
    const dialog = document.createElement("dialog");
    dialog.className = "req-edit-box";
    const title = document.createElement("h3");
    title.textContent = "تعديل طلب " + kind + " #" + (data.requestNumber || docId);
    dialog.appendChild(title);
    const form = makeForm(kind, {...data, docId});
    dialog.appendChild(form);
    form.addEventListener("request-saved", () => { dialog.close(); });
    const close = document.createElement("button");
    close.type = "button"; close.className = "btn-cancel"; close.textContent = "إغلاق";
    close.addEventListener("click", () => dialog.close());
    dialog.appendChild(close);
    dialog.addEventListener("close", () => dialog.remove());
    document.body.appendChild(dialog); dialog.showModal();
  };
  renderTabs();
})();
