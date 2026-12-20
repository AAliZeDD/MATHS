"use client";

import imageCompression from "browser-image-compression";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { boutonSecondaire, Message } from "./ui";

export type PhotoAffichee = { id: string; storage_path: string; url: string | null };

/**
 * Photos du brouillon.
 * - Compression dans le navigateur avant l'envoi (~300 Ko, 1600 px max, JPEG) :
 *   cela supprime aussi les métadonnées EXIF (dont la position GPS).
 * - Envoi direct dans le bucket privé "brouillons", dossier {eleve_id}/{tentative_id}/.
 * - Ajout et suppression seulement avant l'envoi du brouillon (contrôlé aussi par le RLS).
 */
export function PhotosBrouillon({
  eleveId,
  tentativeId,
  photos,
  modifiable,
}: {
  eleveId: string;
  tentativeId: string;
  photos: PhotoAffichee[];
  modifiable: boolean;
}) {
  const t = useTranslations("Photos");
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const fichier = useRef<HTMLInputElement>(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function ajouter(fichiers: FileList | null) {
    if (!fichiers?.length) return;
    setEnCours(true);
    setErreur(null);
    const supabase = createClient();
    try {
      for (const f of Array.from(fichiers)) {
        if (!f.type.startsWith("image/")) continue;
        const compresse = await imageCompression(f, {
          maxSizeMB: 0.3,
          maxWidthOrHeight: 1600,
          fileType: "image/jpeg",
          initialQuality: 0.8,
          useWebWorker: true,
        });
        const path = `${eleveId}/${tentativeId}/${crypto.randomUUID()}.jpg`;
        const { error: e1 } = await supabase.storage
          .from("brouillons")
          .upload(path, compresse, { contentType: "image/jpeg", upsert: false });
        if (e1) throw e1;
        const { error: e2 } = await supabase
          .from("photos_brouillon")
          .insert({ tentative_id: tentativeId, storage_path: path });
        if (e2) {
          await supabase.storage.from("brouillons").remove([path]);
          throw e2;
        }
      }
      router.refresh();
    } catch {
      setErreur(t("erreurEnvoi"));
    } finally {
      setEnCours(false);
      if (camera.current) camera.current.value = "";
      if (fichier.current) fichier.current.value = "";
    }
  }

  async function retirer(photo: PhotoAffichee) {
    setEnCours(true);
    const supabase = createClient();
    const { error } = await supabase.from("photos_brouillon").delete().eq("id", photo.id);
    if (!error) await supabase.storage.from("brouillons").remove([photo.storage_path]);
    setEnCours(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <li key={p.id} className="relative overflow-hidden rounded-xl border border-border bg-bg">
              {p.url && (
                <a href={p.url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element -- URL signée temporaire */}
                  <img src={p.url} alt={t("photo")} className="aspect-[3/4] w-full object-cover" />
                </a>
              )}
              {modifiable && (
                <button
                  type="button"
                  disabled={enCours}
                  onClick={() => retirer(p)}
                  className="absolute end-2 top-2 min-h-11 rounded-lg bg-card/90 px-3 text-sm font-semibold text-danger"
                >
                  {t("retirer")}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {modifiable && (
        <div className="flex flex-wrap gap-3">
          {/* Sur téléphone : ouvre directement l'appareil photo */}
          <input
            ref={camera}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => ajouter(e.target.files)}
          />
          <input
            ref={fichier}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => ajouter(e.target.files)}
          />
          <button
            type="button"
            disabled={enCours}
            onClick={() => camera.current?.click()}
            className={`${boutonSecondaire} sm:hidden`}
          >
            {t("prendre")}
          </button>
          <button type="button" disabled={enCours} onClick={() => fichier.current?.click()} className={boutonSecondaire}>
            {enCours ? t("envoiEnCours") : t("choisir")}
          </button>
        </div>
      )}
      {erreur && <Message type="erreur">{erreur}</Message>}
    </div>
  );
}
