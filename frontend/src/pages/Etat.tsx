import type { UseQueryResult } from "@tanstack/react-query";

/** Le temps que les prix arrivent, ou s'ils n'arrivent pas. */
export function Etat({ requete, rate }: { requete: Pick<UseQueryResult, "error" | "refetch">; rate: string }) {
  if (!requete.error)
    return (
      <p role="status" className="etat">
        Un instant, on regarde les prix du jour.
      </p>
    );
  return (
    <div role="alert" className="etat">
      <p>{requete.error instanceof Error && requete.error.message === "Introuvable" ? rate : "Les prix ne sont pas arrivés. Vérifie ta connexion, puis réessaie."}</p>
      <button type="button" className="bouton bouton-contour" onClick={() => requete.refetch()}>
        Réessayer
      </button>
    </div>
  );
}
