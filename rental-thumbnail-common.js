/* Shared manual covers. Existing apartment cover IDs remain compatible. */
window.RentalThumbnail = {
  apartment: data => data.rentalSection !== "غرف العمال" && data.type !== "غرفة عمال",
  inCategory(data, category = "rent"){
    if (category === "rent") return this.apartment(data);
    if (category === "workers") return !this.apartment(data);
    return category === "buildings" || category === "lands";
  },
  key(data, category = "rent"){
    const id = String(data.docId || data.id);
    return ["buildings","lands"].includes(category) ? category + "_" + id : id;
  },
  active: data => (!data.status || data.status === "نشط"),
  folderId(value){
    const match = String(value || "").match(/^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/([\w-]+)|(?:open|folderview)\?(?:[^#]*&)?id=([\w-]+))/i);
    return match ? match[1] || match[2] : "";
  },
  image(value){
    return typeof value === "string" && value.length <= 100000 &&
      /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : "";
  },
  matches(cover, listing, category = "rent"){
    return !!cover && cover.folderId === this.folderId(listing.photos) && this.inCategory(listing, category)
      && (cover.category ? cover.category === category : category === "rent");
  }
};
