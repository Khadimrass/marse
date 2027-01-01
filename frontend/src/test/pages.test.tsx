import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { App } from "../App";
import { panier } from "../lib/panier";
import reponses from "./reponses.json";

function ouvrir(chemin: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[chemin]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
beforeEach(() => {
  window.scrollTo = () => {};
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia;
  panier.remplacer({});
  panier.suivre("aubergine", null);
  vi.stubGlobal("fetch", (url: string) => {
    const [, , quoi, id] = url.split("?")[0].split("/");
    const r = reponses as Record<string, unknown>;
    const corps = quoi === "etal" ? r.etal : quoi === "methode" ? r.methode : !id ? r.plats : id === "thieb" && url.includes("echange") ? r.thieb_echange : r[id];
    return Promise.resolve(new Response(JSON.stringify(corps ?? {}), { status: corps ? 200 : 404 }));
  });
});

it("remplit le panier depuis l'étal, puis le vide et le remet", async () => {
  ouvrir("/");
  const plus = (await screen.findAllByRole("button", { name: /Mettre un kilo au panier : Carotte/ }))[0];
  await userEvent.click(plus);
  await userEvent.click(await screen.findByRole("button", { name: /^Ton panier/ }));
  const feuille = screen.getByRole("dialog", { name: "Ton panier" });
  expect(within(feuille).getByText("1 kg")).toBeInTheDocument();
  await userEvent.click(within(feuille).getByRole("button", { name: "Carotte : plus" }));
  expect(within(feuille).getByText("1,5 kg")).toBeInTheDocument();
  await userEvent.click(within(feuille).getByRole("button", { name: "Vider" }));
  expect(within(feuille).getByText(/Il est vide/)).toBeInTheDocument();
  await userEvent.click(within(feuille).getByRole("button", { name: /Le remettre/ }));
  expect(within(feuille).getByText("1,5 kg")).toBeInTheDocument();
});

it("ouvre la page d'un produit depuis sa cagette, et suit son prix", async () => {
  ouvrir("/");
  await userEvent.click((await screen.findAllByRole("link", { name: /^Aubergine/ }))[0]);
  expect(await screen.findByRole("heading", { level: 1, name: "Aubergine" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Prix d'aubergines sur un an/ })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: /Suivre son prix/ }));
  expect(screen.getByRole("button", { name: /Prix suivi/ })).toHaveAttribute("aria-pressed", "true");
});

it("trouve un produit par son nom turc", async () => {
  ouvrir("/");
  await screen.findByRole("heading", { level: 1 });
  await userEvent.click(screen.getByRole("button", { name: "Chercher un produit" }));
  await userEvent.type(screen.getByRole("combobox"), "patlic");
  await userEvent.keyboard("{Enter}");
  expect(await screen.findByRole("heading", { level: 1, name: "Aubergine" })).toBeInTheDocument();
});

it("échange un légume dans un plat, puis revient à la recette", async () => {
  ouvrir("/plats/thieb");
  await userEvent.click(await screen.findByRole("button", { name: "Faire l'échange" }));
  await userEvent.click(await screen.findByRole("button", { name: /Revenir à la recette/ }));
  expect(await screen.findByRole("button", { name: "Faire l'échange" })).toBeInTheDocument();
});

it("montre ce que vaut la prévision, et dit quand une page n'existe pas", async () => {
  const { unmount } = ouvrir("/methode");
  expect(await screen.findByText(/se trompe 16 % de moins/)).toBeInTheDocument();
  unmount();
  ouvrir("/produit/pizza");
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Marsé ne suit pas ce produit"));
});

it("passe en anglais d'un clic, et garde ce choix", async () => {
  ouvrir("/methode");
  await userEvent.click(await screen.findByRole("button", { name: "EN, English" }));
  expect(await screen.findByRole("heading", { name: "What Marsé does not know" })).toBeInTheDocument();
  expect(localStorage.getItem("langue")).toBe("en");
  await userEvent.click(screen.getByRole("button", { name: "FR, français" }));
  expect(screen.getByRole("heading", { name: "Ce que Marsé ne sait pas" })).toBeInTheDocument();
});
