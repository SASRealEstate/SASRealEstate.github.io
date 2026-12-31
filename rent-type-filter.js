(() => {
  Object.assign(TYPE_LABELS_EN, COMMERCIAL_RENT_TYPES);
  const wrapper = document.querySelector(".filters-wrapper");
  if (!wrapper) return;
  const field = document.createElement("div"); field.className = "filter-field";
  const label = document.createElement("label"); label.htmlFor = "filterPropertyType";
  const select = document.createElement("select"); select.id = "filterPropertyType";
  field.append(label, select); wrapper.prepend(field);
  const types = ["غرفة عمال","بدروم","شقة","استوديو","دور","ملحق","رووف","دوبلكس","تاون هاوس","توين فيلا","فيلا مستقلة","قصر","شاليه","منزل شعبي","عمارة سكنية","مجمع سكني", ...Object.keys(COMMERCIAL_RENT_TYPES)];
  function labels(){
    const value = select.value; const en = getLang() === "en";
    label.textContent = en ? "Property type" : "نوع العقار";
    select.replaceChildren(new Option(en ? "All" : "الكل", ""));
    types.forEach(type => select.add(new Option(en ? (TYPE_LABELS_EN[type] || type) : type, type)));
    select.value = value;
  }
  labels();
  document.getElementById("langToggleBtn")?.addEventListener("click", labels);
  const originalApply = applyCardFilters;
  applyCardFilters = function(){
    originalApply();
    if (select.value) document.querySelectorAll(".card").forEach(card => {
      if (card.dataset.type !== select.value) card.style.display = "none";
    });
    syncMapMarkersWithFilters();
  };
  const originalReset = resetFilters;
  resetFilters = function(){ select.value = ""; return originalReset(); };
  select.addEventListener("change", () => applyCardFilters());
})();
