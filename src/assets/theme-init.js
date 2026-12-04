// Aplica o tema salvo antes do primeiro desenho da página (ADR 0027), sem piscar o tema errado.
// Arquivo próprio, e não script inline, porque a CSP só aceita scripts do próprio site.
// Mesmas chaves e valores de src/app/core/theme.service.ts.
(function () {
  var root = document.documentElement;
  var mode = 'system';
  var accent = 'indigo';
  try {
    var savedMode = localStorage.getItem('mb-theme-mode');
    var savedAccent = localStorage.getItem('mb-theme-accent');
    if (savedMode === 'light' || savedMode === 'dark') mode = savedMode;
    if (savedAccent === 'teal' || savedAccent === 'amber' || savedAccent === 'contrast') accent = savedAccent;
  } catch (e) {
    // Navegador sem localStorage (modo privado restrito): fica o padrão.
  }
  var dark = mode === 'dark' || (mode === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  root.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
  root.setAttribute('data-mb-accent', accent);
})();
