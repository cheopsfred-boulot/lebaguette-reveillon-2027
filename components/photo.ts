/** Recadre la photo en carré, la ramène à 128 px et la compresse en JPEG (quelques Ko) avant l'envoi. */
export async function redimensionner(fichier: File, taille = 128): Promise<string> {
  const img = await createImageBitmap(fichier); // applique l'orientation EXIF des photos de téléphone
  const c = document.createElement("canvas");
  c.width = c.height = taille;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible");
  const cote = Math.min(img.width, img.height);
  ctx.drawImage(img, (img.width - cote) / 2, (img.height - cote) / 2, cote, cote, 0, 0, taille, taille);
  img.close();
  let qualite = 0.8;
  let url = c.toDataURL("image/jpeg", qualite);
  while (url.length > 30000 && qualite > 0.4) url = c.toDataURL("image/jpeg", (qualite -= 0.1));
  return url;
}
