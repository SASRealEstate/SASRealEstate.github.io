/* Shared city/district suggestions; values always remain plain text. */
window.addressSearchKey = value => String(value || "").normalize("NFKC")
  .replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا")
  .replace(/ى/g, "ي").trim().replace(/\s+/g, " ").toLowerCase();
window.makeAddressSearch = function(input, getNames){
  input.removeAttribute("list");
  input.autocomplete = "off";
  const wrap = document.createElement("div");
  wrap.className = "address-search";
  input.before(wrap);
  wrap.appendChild(input);
  const list = document.createElement("div");
  list.className = "address-search-options";
  list.id = input.id + "-suggestions";
  list.setAttribute("role", "listbox");
  list.hidden = true;
  wrap.appendChild(list);
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "address-search-toggle";
  toggle.tabIndex = -1;
  toggle.setAttribute("aria-label", "عرض الخيارات");
  toggle.setAttribute("aria-controls", list.id);
  toggle.addEventListener("mousedown", e => e.preventDefault());
  toggle.addEventListener("click", () => {
    const wasOpen = !list.hidden;
    input.focus();
    if (wasOpen) close();
    else show();
  });
  wrap.appendChild(toggle);
  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-controls", list.id);
  input.setAttribute("aria-expanded", "false");
  let active = -1;
  function close(){
    list.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    active = -1;
  }
  function choose(name){
    input.value = name;
    input.dispatchEvent(new Event("input", {bubbles:true}));
    input.dispatchEvent(new Event("change", {bubbles:true}));
    close();
  }
  function show(){
    const query = addressSearchKey(input.value);
    const names = [...new Set(getNames())].filter(n => addressSearchKey(n).includes(query)).slice(0,60);
    const choices = names.map(name => ({label:name, value:name}));
    const allLabel = input.getAttribute("data-search-all");
    if (allLabel) choices.unshift({label:allLabel, value:""});
    active = -1;
    input.removeAttribute("aria-activedescendant");
    list.replaceChildren(...choices.map((choice, i) => {
      const row = document.createElement("div");
      row.id = list.id + "-" + i;
      row.setAttribute("role", "option");
      row.textContent = choice.label;
      row.dataset.value = choice.value;
      row.addEventListener("mousedown", e => e.preventDefault());
      row.addEventListener("click", () => choose(choice.value));
      return row;
    }));
    list.hidden = !choices.length;
    input.setAttribute("aria-expanded", String(!!choices.length));
  }
  input.addEventListener("focus", show);
  input.addEventListener("input", show);
  input.addEventListener("blur", close);
  input.addEventListener("keydown", e => {
    if (e.key === "Escape") return close();
    if (e.key === "Enter" && !list.hidden && active >= 0){
      e.preventDefault(); choose(list.children[active].dataset.value); return;
    }
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    if (list.hidden) show();
    if (!list.children.length) return;
    active = (active + (e.key === "ArrowDown" ? 1 : -1) + list.children.length) % list.children.length;
    Array.from(list.children).forEach((row,i) => row.setAttribute("aria-selected", String(i === active)));
    input.setAttribute("aria-activedescendant", list.children[active].id);
    list.children[active].scrollIntoView({block:"nearest"});
  });
  return {close};
};
