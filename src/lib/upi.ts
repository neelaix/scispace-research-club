import { ANIMATE } from "../config/animate";

/** Build a UPI deep link (works with any UPI app when scanned as a QR). */
export function buildUpiUri(amount: number, note: string): string {
  const params = new URLSearchParams({
    pa: ANIMATE.UPI_ID,
    pn: ANIMATE.UPI_PAYEE,
    am: String(amount),
    cu: ANIMATE.CURRENCY,
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}
