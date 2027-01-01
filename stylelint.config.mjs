export default {
  extends: ['stylelint-config-recommended'],
  overrides: [
    {
      files: ['**/*.scss'],
      extends: ['stylelint-config-recommended-scss'],
    },
  ],
};
