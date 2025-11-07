module.exports = {
  transpileDependencies: [],

  chainWebpack: config => {
    config.plugin('define').tap(args => {
      const isProduction = process.env.NODE_ENV === 'production';
      args[0].__VUE_PROD_HYDRATION_MISMATCH_DETAILS__ = isProduction ? 'false' : 'true';
      return args;
    });
  }
}; 