// Metro config: expo-sqlite on web needs the wasm asset and cross-origin isolation headers.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('wasm');

// Keep Metro's file crawler out of the native build output (tens of thousands of files).
const existing = config.resolver.blockList;
const extraBlocks = [
  /[/\\]android[/\\](app[/\\])?\.cxx[/\\].*/,
  /[/\\]android[/\\](app[/\\])?build[/\\].*/,
  /[/\\]android[/\\]\.gradle[/\\].*/,
  /[/\\]node_modules[/\\].*[/\\]android[/\\](build|\.cxx)[/\\].*/,
  /[/\\]dist-check[/\\].*/,
];
config.resolver.blockList = Array.isArray(existing) ? [...existing, ...extraBlocks] : existing ? [existing, ...extraBlocks] : extraBlocks;
config.server = {
  ...config.server,
  enhanceMiddleware: middleware => (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    return middleware(req, res, next);
  },
};

module.exports = config;
