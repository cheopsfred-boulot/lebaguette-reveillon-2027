"use client";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

/** QR code vers une page de ce site, à l'adresse sur laquelle on se trouve. */
export default function QR({ chemin, titre }: { chemin: string; titre: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toString(window.location.origin + chemin, { type: "svg", margin: 2, errorCorrectionLevel: "M" })
      .then((svg) => setSrc(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`));
  }, [chemin]);
  return src ? <img className="qr" src={src} alt={titre} /> : <span className="qr" />;
}
