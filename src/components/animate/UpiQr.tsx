import { useEffect, useState } from "react";
import QRCode from "qrcode";

interface UpiQrProps {
  uri: string;
  alt: string;
  size?: number;
}

/** Renders a scannable UPI payment QR code entirely in the browser. */
export function UpiQr({ uri, alt, size = 160 }: UpiQrProps) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(uri, {
      width: size,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#0a0518", light: "#ffffff" },
    })
      .then((url) => { if (!cancelled) setSrc(url); })
      .catch(() => { if (!cancelled) setSrc(""); });
    return () => { cancelled = true; };
  }, [uri, size]);

  if (!src) return null;

  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="rounded-xl bg-white p-2 shadow-lg"
    />
  );
}
