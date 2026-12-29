import { useState } from "react";
import { Download } from "lucide-react";
import { authFetch } from "@/lib/auth-fetch";

/** Downloads the guide from private storage, through a short-lived link our server gives signed-in users. */
export function GuidePdfButton() {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await authFetch("/api/guide-pdf");
      if (!response.ok) throw new Error(`guide_pdf_${response.status}`);
      const { url } = (await response.json()) as { url: string };
      window.location.assign(url);
    } catch (error) {
      console.error("Guide download failed", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void download()}
        disabled={loading}
        className="btn btn-secondary min-h-[52px] bg-card"
      >
        <Download className="h-5 w-5" aria-hidden="true" /> Télécharger le PDF
      </button>
      {failed && (
        <p role="alert" className="w-full text-[15px] text-ink">
          Le guide n’a pas pu être téléchargé. Réessayez.
        </p>
      )}
    </>
  );
}
