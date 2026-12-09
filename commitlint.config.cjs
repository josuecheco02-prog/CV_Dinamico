module.exports = {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Tipos permitidos
    'type-enum': [
      2,
      'always',
      ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'chore', 'ci', 'revert'],
    ],
    // Scopes permitidos (opcional pero orienta al generador)
    'scope-enum': [
      1,
      'always',
      [
        'backend',
        'frontend',
        'api',
        'auth',
        'ai',
        'profile',
        'pdf',
        'nav',
        'docker',
        'nginx',
        'sql',
        'ci',
        'deps',
        'tests',
        'i18n',
        'theme',
      ],
    ],
    // El asunto debe empezar en minúscula
    'subject-case': [2, 'always', 'lower-case'],
    // Sin punto final en el asunto
    'subject-full-stop': [2, 'never', '.'],
    // Asunto no vacío
    'subject-empty': [2, 'never'],
    // Longitud máxima de la primera línea
    'header-max-length': [2, 'always', 100],
  },
};
