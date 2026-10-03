const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  { ignores: ['dist/*', '.expo/*'] },
  { files: ['jest.setup.js'], languageOptions: { globals: { jest: 'readonly' } } },
];
