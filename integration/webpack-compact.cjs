// Optional production build for machines with limited memory. Use the
// minifier and esbuild already pinned by Jellyfin Web's lockfile.
const path = require('node:path');
const fromWeb = require('node:module').createRequire(path.resolve('package.json'));
const config = fromWeb('./webpack.prod.js');
const Minimizer = fromWeb('minimizer-webpack-plugin');
config.optimization.minimizer = [new Minimizer({
    parallel: false,
    minify: Minimizer.esbuildMinify,
    minimizerOptions: { target: 'es2020', legalComments: 'inline' }
})];
module.exports = config;
