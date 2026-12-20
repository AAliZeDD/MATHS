"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { boutonSecondaire } from "./ui";

/**
 * Sur ordinateur : affiche un QR code à scanner avec le téléphone.
 * Il ouvre /photo/[tentativeId] pour ajouter des photos à la MÊME tentative.
 * Tant que le QR code est affiché, la page se rafraîchit toutes les 5 s pour montrer les nouvelles photos.
 */
export function QrPhoto({ tentativeId }: { tentativeId: string }) {
  const t = useTranslations("Photos");
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    if (!ouvert) return;
    const url = `${window.location.origin}/photo/${tentativeId}`;
    QRCode.toDataURL(url, { margin: 1, width: 220, color: { dark: "#000000", light: "#ffffff" } }).then(setImage);
    const id = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(id);
  }, [ouvert, tentativeId, router]);

  return (
    <div className="hidden flex-col gap-3 sm:flex">
      <button type="button" onClick={() => setOuvert((o) => !o)} className={`${boutonSecondaire} self-start`}>
        {ouvert ? t("fermerQr") : t("depuisTelephone")}
      </button>
      {ouvert && (
        <div className="flex items-center gap-4 rounded-xl border border-border p-4">
          {image && (
            // eslint-disable-next-line @next/next/no-img-element -- image générée localement
            <img src={image} alt={t("qrAlt")} width={160} height={160} className="rounded-lg bg-white p-1" />
          )}
          <p className="text-sm text-muted">{t("aideQr")}</p>
        </div>
      )}
    </div>
  );
}
