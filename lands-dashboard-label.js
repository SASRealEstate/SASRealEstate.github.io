if (typeof CATEGORIES !== "undefined") {
  CATEGORIES.lands.label = "الأراضي";
  CATEGORIES.buildings.label = "العقارات";
  for (const category of [CATEGORIES.buildings, CATEGORIES.lands]) {
    const fields = category.fields;
    if (!fields.some(f => f.key === "offerType")) {
      const index = fields.findIndex(f => f.key === "type");
      fields.splice(index + 1, 0, {key:"offerType", label:"نوع العرض", type:"select", options:["بيع","إيجار","بيع وإيجار"]});
    } else {
      fields.find(f => f.key === "offerType").options = ["بيع","إيجار","بيع وإيجار"];
    }
    const priceIndex = fields.findIndex(f => f.key === "price");
    fields.splice(priceIndex + 1, 0, {key:"rentPrice", label:"سعر الإيجار (عند البيع والإيجار)", type:"number"});
    const originalCopy = category.copyText;
    category.copyText = (id, d) => [originalCopy(id, d), d.rentPrice && `سعر الإيجار: ${d.rentPrice} ريال`].filter(Boolean).join("\n");
  }
}
