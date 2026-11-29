/* Only apartment rental listings have covers. No Drive links or HTML are accepted as images. */
window.RentalThumbnail = {
  apartment: data => data.rentalSection !== "غرف العمال" && data.type !== "غرفة عمال",
  active: data => (!data.status || data.status === "نشط"),
  folderId(value){
    const match = String(value || "").match(/^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders\/([\w-]+)|(?:open|folderview)\?(?:[^#]*&)?id=([\w-]+))/i);
    return match ? match[1] || match[2] : "";
  },
  image(value){
    return typeof value === "string" && value.length <= 100000 &&
      /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value) ? value : "";
  },
  matches(cover, listing){
    return !!cover && cover.folderId === this.folderId(listing.photos) && this.apartment(listing);
  }
};
