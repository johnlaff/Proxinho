import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/** O total do pedido, na barra de impressão: "9 cartas · 1 folha". */
const total = (page: Page) => page.locator(".printbar-count");
/** A gaveta da carta: fixa ao lado da grade no computador, janela por cima no celular (ADR 0053). */
const drawer = (page: Page) => page.locator(".drawer");
/** As artes da gaveta (o "Português | Original em inglês" também é um grupo de rádios). */
const arts = (page: Page) =>
  drawer(page)
    .getByRole("group", { name: /Trocar a arte/ })
    .getByRole("radio");

async function build(page: Page, list: string) {
  await page.getByLabel("Lista ou link do deck").fill(list);
  await page.getByRole("button", { name: "Montar as cartas" }).click();
}

/** Na revisão, o campo da lista fica em "Editar a lista inteira". */
async function editList(page: Page) {
  await page.getByRole("button", { name: "Editar a lista inteira" }).click();
  return page.getByLabel("Lista ou link do deck");
}

test("cola a lista, confere as cartas, troca a arte e baixa o PDF", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A edição brasileira de qualquer carta.");
  await expect(page.locator('.steps [aria-current="step"]')).toHaveText(/Lista/);

  await page.getByRole("button", { name: "Ver um exemplo" }).click();
  await page.getByRole("button", { name: "Montar as cartas" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Konia, Monstrinha de Resgate");
  await expect(total(page)).toHaveText("9 cartas · 1 folha");
  await expect(page.locator('.steps [aria-current="step"]')).toHaveText(/Revisão/);
  await expect(page.locator(".tile-img")).toHaveCount(9, { timeout: 60_000 });

  // gaveta da carta: troca a quantidade e a arte
  await page
    .getByRole("button", { name: /^Anel Solar/ })
    .first()
    .click();
  await expect(drawer(page).getByRole("heading", { name: "Anel Solar" })).toBeVisible();
  await drawer(page).getByRole("button", { name: "Uma cópia a mais" }).click();
  await expect(drawer(page).locator("output")).toHaveText("2");
  await arts(page).nth(1).check();
  await drawer(page).getByRole("button", { name: "Fechar" }).click();
  await expect(total(page)).toHaveText("10 cartas · 2 folhas");
  // a grade mostra a carta uma vez, com o número de cópias
  await expect(page.locator(".tile-img")).toHaveCount(9);
  await expect(page.getByRole("button", { name: /^Anel Solar, 2 cópias/ })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(".printbar").getByRole("button", { name: "Baixar PDF" }).click(),
  ]);
  const file = await download.path();
  const pdf = readFileSync(file);
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.length).toBeGreaterThan(100_000);
});

test("compara a carta em português com a original em inglês", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Sol Ring");
  await page.getByRole("button", { name: /^Anel Solar/ }).click();
  await expect(drawer(page).getByRole("img", { name: "Prévia de Anel Solar" })).toBeVisible({ timeout: 60_000 });
  await drawer(page).getByRole("radio", { name: "Original em inglês" }).check();
  await expect(drawer(page).getByRole("img", { name: "Sol Ring, a carta original em inglês" })).toBeVisible();
  await drawer(page).getByRole("radio", { name: "Português", exact: true }).check();
  await expect(drawer(page).getByRole("img", { name: "Prévia de Anel Solar" })).toBeVisible();
});

test("o tema escuro fica escolhido ao recarregar", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.getByRole("button", { name: "Mudar para o tema escuro" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "escuro");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "escuro");
  await expect(page.getByRole("button", { name: "Mudar para o tema claro" })).toBeVisible();
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(10, 17, 14)");
});

test("avisa os nomes que não encontrou", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Sol Ring\n2 Carta Que Não Existe");
  await expect(page.getByText("1 nome não encontrado")).toBeVisible();
  await expect(page.locator(".missing li")).toHaveText(/2 Carta Que Não Existe/);
});

test("busca uma carta pelo nome em português", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Buscar uma carta" }).click();
  await page.getByRole("combobox").fill("contram");
  await page.getByRole("option", { name: /Contramágica/ }).click();
  await expect(total(page)).toHaveText("1 carta · 1 folha");
});

test("carta de duas faces sai com frente e verso, cada um em português", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Tovolar, Dire Overlord");
  await expect(total(page)).toHaveText("1 carta (2 faces) · 1 folha");
  await expect(page.getByRole("button", { name: /Tovolar, Soberano Medonho \(frente\)/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Tovolar, Flagelo da Meia-noite \(verso\)/ })).toBeVisible();
  await expect(page.locator(".tile-img")).toHaveCount(2, { timeout: 60_000 });
});

test("planeswalker sai reescrito em português", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Chandra, Torch of Defiance");
  await expect(page.getByRole("button", { name: /^Chandra, Chama da Rebeldia/ })).toBeVisible(); // não o botão do emblema dela
  await expect(page.locator(".tile-img")).toHaveCount(1, { timeout: 60_000 });
  await expect(page.locator(".tile .tag")).toHaveCount(0); // sem etiqueta: saiu com o texto oficial
});

test("sugere as fichas que o deck cria e as reescreve em português", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Smothering Tithe");
  const tokens = page.getByRole("region", { name: "Fichas que o deck cria" });
  await expect(tokens.getByText("Tesouro")).toBeVisible();
  await tokens.getByRole("button", { name: /^Incluir a ficha Tesouro/ }).click();
  await expect(total(page)).toHaveText("2 cartas · 1 folha");
  // a sugestão some quando a ficha já está no pedido
  await expect(tokens).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Tesouro/ })).toBeVisible();
  await expect(page.locator(".tile-img")).toHaveCount(2, { timeout: 60_000 });
});

test("lê a seção Tokens da lista como fichas", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Smothering Tithe\n\nTokens\n2 Treasure");
  await expect(total(page)).toHaveText("3 cartas · 1 folha");
  await expect(page.getByRole("region", { name: "Fichas que o deck cria" })).toHaveCount(0);
});

test("sugere o emblema do planeswalker, em português", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Chandra, Torch of Defiance");
  const box = page.getByRole("region", { name: "Fichas e emblemas que o deck cria" });
  await expect(box.getByText("Emblema — Chandra, Chama da Rebeldia")).toBeVisible();
  await box.getByRole("button", { name: /^Incluir o Emblema/ }).click();
  await expect(total(page)).toHaveText("2 cartas · 1 folha");
  await expect(page.locator(".tile-img")).toHaveCount(2, { timeout: 60_000 });
});

test("o pedido volta como estava ao recarregar, com a arte escolhida", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Sol Ring\n2 Counterspell");
  await expect(total(page)).toHaveText("3 cartas · 1 folha");
  await page
    .getByRole("button", { name: /^Anel Solar/ })
    .first()
    .click();
  await arts(page).nth(1).check();
  await drawer(page).getByRole("button", { name: "Fechar" }).click();

  await page.reload();
  await expect(page.getByText("Seu último pedido voltou como você deixou.")).toBeVisible();
  await expect(total(page)).toHaveText("3 cartas · 1 folha");
  await page
    .getByRole("button", { name: /^Anel Solar/ })
    .first()
    .click();
  await expect(arts(page).nth(1)).toBeChecked();

  // começar outro pedido apaga tudo, e o "Desfazer" traz de volta
  await drawer(page).getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("button", { name: "Começar outro pedido" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("A edição brasileira de qualquer carta.");
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(total(page)).toHaveText("3 cartas · 1 folha");
});

test("o link do pedido abre as mesmas cartas em outro navegador", async ({ page, context, browser }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => Object.defineProperty(navigator, "share", { value: undefined }));
  await page.goto("/");
  await build(page, "2 Sol Ring\n1 Counterspell\n\nTokens\n1 Treasure");
  await expect(total(page)).toHaveText("4 cartas · 1 folha");
  await page.getByRole("button", { name: "Copiar link do pedido" }).click();
  await expect(page.getByText(/Link do pedido copiado/)).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/#pedido=[\w-]+$/);

  const other = await browser.newContext();
  const friend = await other.newPage();
  await friend.goto(link);
  await expect(friend.getByText(/Pedido aberto pelo link/)).toBeVisible();
  await expect(total(friend)).toHaveText("4 cartas · 1 folha");
  await expect(friend.getByRole("button", { name: /^Tesouro/ })).toBeVisible();
  expect(new URL(friend.url()).hash).toBe(""); // recarregar não abre o link de novo por cima das mudanças
  await other.close();

  // quem já tinha outro pedido pode voltar a ele depois de abrir um link
  await (await editList(page)).fill("1 Lightning Bolt");
  await page.getByRole("button", { name: "Atualizar as cartas" }).click();
  await expect(total(page)).toHaveText("1 carta · 1 folha");
  await page.goto(link);
  await expect(total(page)).toHaveText("4 cartas · 1 folha");
  await page.getByRole("button", { name: "Voltar ao meu pedido" }).click();
  await expect(total(page)).toHaveText("1 carta · 1 folha");
  await expect(await editList(page)).toHaveValue("1 Lightning Bolt");
});

test("sugere o nome certo para um nome com erro de digitação", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Counterspell\n2x Sol Rng (C21) 263");
  await expect(page.getByText("1 nome não encontrado")).toBeVisible();
  const hint = page.getByRole("group", { name: /Você quis dizer, no lugar de Sol Rng/ });
  await hint.getByRole("button", { name: "Sol Ring" }).click();
  await expect(total(page)).toHaveText("3 cartas · 1 folha");
  await expect(page.getByText("1 nome não encontrado")).toHaveCount(0);
  await expect(await editList(page)).toHaveValue("1 Counterspell\n2x Sol Ring (C21) 263");
});

test("o filtro mostra só as cartas de uma etiqueta", async ({ page }) => {
  await page.goto("/");
  await build(page, "1 Sol Ring\n1 Counterspell");
  const official = page.getByRole("button", { name: /^Oficiais/ });
  await official.click();
  await expect(official).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Mostrando só as cartas com o texto oficial em português: 2. O PDF continua com todas.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Em inglês/ })).toBeDisabled();
  await page.getByRole("button", { name: "Mostrar todas" }).click();
  await expect(official).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: /^Todas/ })).toHaveAttribute("aria-pressed", "true");
});

/** Os arquivos de um ZIP pelo diretório central (o ZIP do Proxinho é sem compressão). */
function unzip(zip: Buffer): Map<string, Buffer> {
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  const files = new Map<string, Buffer>();
  let at = zip.readUInt32LE(end + 16);
  for (let i = 0; i < zip.readUInt16LE(end + 10); i++) {
    const size = zip.readUInt32LE(at + 20);
    const nameLength = zip.readUInt16LE(at + 28);
    const offset = zip.readUInt32LE(at + 42);
    const name = zip.subarray(at + 46, at + 46 + nameLength).toString("utf8");
    const start = offset + 30 + zip.readUInt16LE(offset + 26) + zip.readUInt16LE(offset + 28);
    files.set(name, zip.subarray(start, start + size));
    at += 46 + nameLength;
  }
  return files;
}

/** Largura e altura de um JPEG, pelo marcador do quadro (SOF). */
function jpegSize(jpeg: Buffer): [number, number] {
  for (let at = 2; at < jpeg.length;) {
    const marker = jpeg[at + 1];
    if (marker >= 0xc0 && marker <= 0xc2) return [jpeg.readUInt16BE(at + 7), jpeg.readUInt16BE(at + 5)];
    at += 2 + jpeg.readUInt16BE(at + 2);
  }
  throw new Error("JPEG sem quadro");
}

test("baixa as imagens para gráfica, com sangria e o pedido do MPC Autofill", async ({ page }) => {
  await page.goto("/");
  await build(page, "2 Sol Ring\n1 Tovolar, Dire Overlord");
  await expect(total(page)).toHaveText("3 cartas (4 faces) · 1 folha");
  // o Anel Solar (com as duas cópias) e a frente e o verso do Tovolar
  await expect(page.locator(".tile-img")).toHaveCount(3, { timeout: 60_000 });

  // o passo da impressão: a janela do acabamento, com os dois arquivos
  await page.getByRole("button", { name: "Alterar acabamento" }).click();
  const finish = page.getByRole("dialog", { name: "Impressão" });
  await expect(finish.getByRole("radio", { name: "Dentro do sleeve" })).toBeChecked();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    finish.getByRole("button", { name: "Imagens para gráfica (ZIP)" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^proxinho-\d{4}-\d{2}-\d{2}-imagens\.zip$/);
  const files = unzip(readFileSync(await download.path()));
  expect([...files.keys()]).toEqual([
    "imagens/001 Anel Solar.jpg",
    "imagens/002a Tovolar, Soberano Medonho.jpg",
    "imagens/002b Tovolar, Flagelo da Meia-noite.jpg",
    "verso.png",
    "pedido-mpc.xml",
    "LEIA-ME.txt",
  ]);
  // a carta com 1/8 de polegada de sangria, acima do mínimo da MakePlayingCards (816 × 1111)
  const [width, height] = jpegSize(files.get("imagens/001 Anel Solar.jpg")!);
  expect(width).toBeGreaterThanOrEqual(816);
  expect(height).toBeGreaterThanOrEqual(1111);
  expect(files.get("verso.png")!.subarray(1, 4).toString()).toBe("PNG");
  const xml = files.get("pedido-mpc.xml")!.toString("utf8");
  expect(xml).toContain("<quantity>3</quantity>");
  expect(xml).toContain("<id>imagens/001 Anel Solar.jpg</id>\n      <sourceType>Local File</sourceType>\n      <slots>0,1</slots>");
  expect(xml).toMatch(
    /<backs>\s*<card>\s*<id>imagens\/002b Tovolar, Flagelo da Meia-noite\.jpg<\/id>\s*<sourceType>Local File<\/sourceType>\s*<slots>2<\/slots>/,
  );
  expect(xml).toContain("<cardback>verso.png</cardback>");
  expect(files.get("LEIA-ME.txt")!.toString("utf8")).toContain("2× Anel Solar: imagens/001 Anel Solar.jpg");
  await expect(page.getByText(/Imagens prontas: 3 cartas/)).toBeVisible();
});
