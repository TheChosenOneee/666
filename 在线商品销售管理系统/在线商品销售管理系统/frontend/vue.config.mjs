import { defineConfig } from '@vue/cli-service'
import DefineOptions from 'unplugin-vue-define-options/webpack'

export default defineConfig({
  transpileDependencies: true,
  configureWebpack: {
    plugins: [
      DefineOptions()
    ]
  },
  chainWebpack: config => {
    config.plugin('define-options').use(DefineOptions())
  }
}) 