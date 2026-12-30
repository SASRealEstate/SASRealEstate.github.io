(() => {
  const section = document.getElementById("requestsSection");
  const panel = section.querySelector(".panel");
  const tabs = document.createElement("div");
  tabs.className = "tabs";
  tabs.setAttribute("aria-label", "أقسام طلبات العقار");
  panel.querySelector("h2").after(tabs);
  const details = document.createElement("details");
  const summary = document.createElement("summary");
  summary.style.cursor = "pointer";
  details.appendChild(summary);
  const formArea = document.createElement("div");
  details.appendChild(formArea);
  tabs.after(details);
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
    details.hidden = selected === "تمويل";
    details.style.display = selected === "تمويل" ? "none" : "";
    details.open = false;
    summary.textContent = selected === "شراء" ? "إضافة طلب شراء" : "إضافة طلب إيجار";
    formArea.replaceChildren();
    if (selected !== "تمويل") formArea.appendChild(makeForm(selected));
  }
  function makeForm(kind, existing = null){
    const form = document.createElement("form");
    const grid = document.createElement("div");
    grid.className = "req-edit-grid";
    const fields = [
      {key:"name", label:"اسم العميل", type:"text"},
      {key:"phone", label:"رقم الجوال *", type:"tel"},
      {key:"capacity", label:"الصفة", type:"select", options:["مشتري", "وسيط", "مستأجر"]},
      {key:"type", label:"نوع العقار", type:"select", options:REQUEST_TYPE_OPTIONS},
      {key:"area", label:"المساحة (م²)", type:"number"},
      {key:"budgetMin", label:"الميزانية من (ريال)", type:"number"},
      {key:"budgetMax", label:"الميزانية إلى (ريال)", type:"number"},
      {key:"locations", label:"مواقع العقار (موقع في كل سطر)", type:"textarea", wide:true},
      {key:"notes", label:"ملاحظات", type:"textarea", wide:true}
    ];
    for (const f of fields){
      const value = f.key === "locations" && Array.isArray(existing?.locations)
        ? existing.locations.join("\n") : f.key === "budgetMax" ? (existing?.budgetMax || existing?.budget || "") : existing?.[f.key];
      const field = buildEditField(f, value);
      if (f.key === "phone") field.querySelector("input").required = true;
      grid.appendChild(field);
    }
    form.appendChild(grid);
    const save = document.createElement("button");
    save.type = "submit";
    save.className = "btn-save";
    save.textContent = existing ? "حفظ التعديل" : "حفظ الطلب";
    const msg = document.createElement("p");
    msg.className = "status-msg";
    form.append(save, msg);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (save.disabled) return;
      const data = {};
      form.querySelectorAll("[data-key]").forEach(input => { data[input.dataset.key] = input.value.trim(); });
      data.phone = data.phone.replace(/[\s()-]/g, "");
      if (!/^(?:\+?966|0)?5[0-9]{8}$/.test(data.phone)){
        msg.textContent = "يرجى إدخال رقم جوال سعودي صحيح."; msg.className = "status-msg err"; return;
      }
      if (data.budgetMin && data.budgetMax && Number(data.budgetMin) > Number(data.budgetMax)){
        msg.textContent = "الحد الأعلى للميزانية يجب أن يكون أكبر من الحد الأدنى."; msg.className = "status-msg err"; return;
      }
      data.locations = data.locations.split("\n").map(s => s.trim()).filter(Boolean);
      data.phoneKey = data.phone.replace(/\D/g, "");
      data.requestCategory = kind;
      save.disabled = true;
      try{
        if (existing){
          await db.collection("propertyRequests").doc(existing.docId).update({...data, budget:firebase.firestore.FieldValue.delete()});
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
            tx.set(ref, {...data, requestNumber:next, status:"جديد", createdAt:firebase.firestore.FieldValue.serverTimestamp()});
            tx.set(db.collection("customers").doc(data.phoneKey), {
              phone:data.phone, lastRequestAt:firebase.firestore.FieldValue.serverTimestamp(),
              lastRequestNumber:next, requestCount:firebase.firestore.FieldValue.increment(1)
            }, {merge:true});
            return next;
          });
          form.reset();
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
