// Prepara o banco e sobe a API num único processo, sem shell: "node dist/cli/start.js".
// Usado no Render, cujo plano gratuito não tem etapa de pre-deploy (ADR 0018).
// Se as migrations ou o admin inicial falharem, a API não sobe e o deploy falha.
await import('./setup.js');

if (process.exitCode) {
  process.exit(process.exitCode);
}

await import('../main.js');
