import { useState } from "react";
import { Download } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const GUIDE_FILE = "guide-invincible-voice.pdf";

/** Downloads the guide from private storage, through a short-lived link only a signed-in user can create. */
export function GuidePdfButton() {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const { data, error } = await supabase.storage
        .from("guides")
        .createSignedUrl(GUIDE_FILE, 60, { download: GUIDE_FILE });
      if (error) throw error;
      window.location.assign(data.signedUrl);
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
