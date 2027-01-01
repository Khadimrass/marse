import type { UseQueryResult } from "@tanstack/react-query";
import { INTROUVABLE } from "../lib/api";
import { t } from "../lib/langue";

/** Le temps que les prix arrivent, ou s'ils n'arrivent pas. */
export function Etat({ requete, rate }: { requete: Pick<UseQueryResult, "error" | "refetch">; rate: string }) {
  if (!requete.error)
    return (
      <p role="status" className="etat">
        {t("Un instant, on regarde les prix du jour.", "One moment, checking today's prices.")}
      </p>
    );
  const perdu = requete.error instanceof Error && requete.error.message === INTROUVABLE;
  return (
    <div role="alert" className="etat">
      {perdu && <h1>{t("Introuvable", "Not found")}</h1>}
      <p>{perdu ? rate : t("Les prix ne sont pas arrivés. Vérifie ta connexion, puis réessaie.", "The prices did not arrive. Check your connection, then try again.")}</p>
      <button type="button" className="bouton bouton-contour" onClick={() => requete.refetch()}>
        {t("Réessayer", "Try again")}
      </button>
    </div>
  );
}
