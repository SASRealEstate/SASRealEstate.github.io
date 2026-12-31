(() => {
  const wrap = document.createElement("div");
  wrap.className = "tabs";
  wrap.id = "propertySubTabs";
  wrap.setAttribute("aria-label", "نوع العرض");
  document.getElementById("categoryTabs").after(wrap);
  let category = "";
  let selected = "all";
  const originalTabs = renderTabs;
  const originalTable = renderListingsTable;
  const originalReset = resetForm;
  function applyOfferTypeDefault(){
    if (!["buildings", "lands"].includes(currentCategory) || editingDocId) return;
    const field = document.getElementById("f_offerType");
    if (!field) return;
    field.value = selected === "all" ? "بيع" : selected;
    syncPropertyPriceFields();
  }
  resetForm = function(){
    const result = originalReset.apply(this, arguments);
    applyOfferTypeDefault();
    return result;
  };

  function renderPropertyTabs(){
    if (category !== currentCategory){
      category = currentCategory;
      selected = "all";
    }
    const visible = ["buildings", "lands"].includes(currentCategory);
    wrap.hidden = !visible;
    wrap.style.display = visible ? "flex" : "none";
    wrap.replaceChildren();
    if (!visible) return;
    for (const [key, label] of [["all", "الكل"], ["بيع", "بيع"], ["إيجار", "إيجار"], ["بيع وإيجار", "بيع وإيجار"]]){
      const button = document.createElement("button");
      button.type = "button";
      button.className = "tab-btn" + (selected === key ? " active" : "");
      button.textContent = label;
      button.setAttribute("aria-pressed", String(selected === key));
      button.addEventListener("click", () => {
        selected = key;
        applyOfferTypeDefault();
        renderPropertyTabs();
        renderListingsTable(lastDocs);
      });
      wrap.appendChild(button);
    }
  }
  renderTabs = function(){
    originalTabs();
    renderPropertyTabs();
  };
  renderListingsTable = function(docs){
    if (!["buildings", "lands"].includes(currentCategory) || selected === "all") return originalTable(docs);
    return originalTable(docs.filter(doc => {
      const type = doc.data().offerType || "بيع";
      return type === selected || (type === "بيع وإيجار" && selected !== "بيع وإيجار");
    }));
  };
  renderPropertyTabs();
})();
