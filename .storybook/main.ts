import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  framework: {
    name: '@storybook/react-vite',
    options: {
      builder: { viteConfigPath: '.storybook/vite.config.mjs' },
    },
  },
  stories: ['../app/**/*.stories.@(ts|tsx)'],
  // Serve /assets/*.webp result images the same way the Worker does.
  staticDirs: ['../public'],
};

export default config;
