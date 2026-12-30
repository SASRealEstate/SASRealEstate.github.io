function propertyPrices(item){
  const type = item.offerType || "بيع";
  const rentOnly = type === "إيجار";
  const sale = !rentOnly;
  const rent = type === "إيجار" || type === "بيع وإيجار";
  const legacyRent = rentOnly && !Object.prototype.hasOwnProperty.call(item, "rentPrice") && !Object.prototype.hasOwnProperty.call(item, "rentAsking");
  return {
    asking: sale ? (item.asking || "") : "",
    price: sale ? (item.price || "") : "",
    rentAsking: rent ? (item.rentAsking || (legacyRent ? item.asking : "") || "") : "",
    rentPrice: rent ? (item.rentPrice || (legacyRent ? item.price : "") || "") : ""
  };
}
function propertyPriceLines(item){
  const p = propertyPrices(item);
  return [["سوم البيع",p.asking],["سعر البيع",p.price],["سوم الإيجار",p.rentAsking],["سعر الإيجار",p.rentPrice]];
}
function propertyPriceText(item){
  return propertyPriceLines(item).filter(([,value]) => value !== "").map(([label,value]) => `${label}: ${value} ريال`).join("\n");
}
function propertyPriceHTML(item){
  const lines = propertyPriceLines(item).filter(([,value]) => value !== "");
  return lines.length ? lines.map(([label,value]) => `<div class="asking-line">${label}: <strong>${escapeHtml(value)} ريال</strong></div>`).join("") : "";
}
