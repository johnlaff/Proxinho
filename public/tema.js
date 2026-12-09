// Aplica o tema escolhido no botão antes da primeira pintura, para a página não piscar no tema
// errado (src/app/theme.ts, ADR 0053). Sem escolha, quem decide é o CSS, pelo tema do aparelho.
try {
  var tema = localStorage.getItem("proxinho:tema");
  if (tema === "claro" || tema === "escuro") {
    document.documentElement.dataset.theme = tema;
    var cor = tema === "claro" ? "#f7f6f0" : "#0a110e";
    document.querySelectorAll('meta[name="theme-color"]').forEach(function (m) {
      m.content = cor;
    });
  }
} catch {
  /* sem armazenamento: fica o tema do aparelho */
}
