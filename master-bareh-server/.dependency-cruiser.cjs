// Regras de arquitetura (ADR 0002 e 0012). Executar com: npm run arch
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'sem-ciclos',
      severity: 'error',
      from: {},
      to: { circular: true }
    },
    {
      name: 'dominio-sem-camadas-externas',
      comment: 'O domínio não conhece aplicação, infraestrutura nem HTTP.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/domain/' },
      to: { path: '^src/(modules/[^/]+/(application|infrastructure|http)/|shared/(db|http)/)' }
    },
    {
      name: 'dominio-sem-pacotes-externos',
      comment: 'O domínio é testado com dublês, sem banco nem framework.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/domain/' },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-optional', 'npm-peer', 'npm-bundled', 'npm-no-pkg'] }
    },
    {
      name: 'aplicacao-sem-infraestrutura-nem-http',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/application/' },
      to: { path: '^src/modules/[^/]+/(infrastructure|http)/' }
    },
    {
      name: 'http-sem-infraestrutura',
      comment: 'As rotas chamam casos de uso, nunca adaptadores diretamente.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/http/' },
      to: { path: '^src/modules/[^/]+/infrastructure/' }
    },
    {
      name: 'modulos-sem-dependencia-direta',
      comment: 'Módulos conversam por porta, parâmetro ou evento; o compartilhado fica em shared/ (ADR 0012).',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/', pathNot: '^src/modules/$1/' }
    },
    {
      name: 'shared-nao-conhece-modulos',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/modules/' }
    }
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    includeOnly: '^src/',
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: false,
    reporterOptions: {
      text: { highlightFocused: true }
    }
  }
};
