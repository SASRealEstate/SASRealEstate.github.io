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
    active = -1;
    input.removeAttribute("aria-activedescendant");
    list.replaceChildren(...names.map((name, i) => {
      const row = document.createElement("div");
      row.id = list.id + "-" + i;
      row.setAttribute("role", "option");
      row.textContent = name;
      row.addEventListener("mousedown", e => e.preventDefault());
      row.addEventListener("click", () => choose(name));
      return row;
    }));
    list.hidden = !names.length;
    input.setAttribute("aria-expanded", String(!!names.length));
  }
  input.addEventListener("focus", show);
  input.addEventListener("input", show);
  input.addEventListener("blur", close);
  input.addEventListener("keydown", e => {
    if (e.key === "Escape") return close();
    if (e.key === "Enter" && !list.hidden && active >= 0){
      e.preventDefault(); choose(list.children[active].textContent); return;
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
