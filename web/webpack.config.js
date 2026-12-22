/**
 * Setup Webpack for bundling JavaScript and Sass files.
 * @author Andrew Jarombek
 * @since 12/26/2019
 */

const path = require('path');
const { globSync } = require('glob');
const HtmlWebPackPlugin = require('html-webpack-plugin');
const { merge } = require('webpack-merge');
const webpack = require('webpack');

const parts = require('./webpack.parts');

const PATHS = {
  bundle: path.join(__dirname, 'src/index.tsx'),
  styles: globSync('./src/**/*.scss', { cwd: __dirname, dotRelative: true }).sort(),
  build: path.join(__dirname, 'dist/')
};

/**
 * [ALL ENV] Client Bundling Configuration
 */
const config = (env, publicPath) => merge([
  {
    entry: {
      bundle: PATHS.bundle,
      styles: PATHS.styles
    },
    module: {
      rules: [
        {
          test: /\.(js|ts|tsx)$/,
          exclude: /(node_modules)/,
          use: 'babel-loader'
        },
        {
          test: /\.html$/,
          use: {
            loader: 'html-loader'
          }
        },
        {
          test: /\.(png|jpg|svg|gif|mp4)$/,
          type: 'asset',
          parser: { dataUrlCondition: { maxSize: 200000 } },
          generator: { filename: 'assets/[name][ext]' }
        }
      ]
    },
    plugins: [
      new HtmlWebPackPlugin({
        template: './src/index.html',
        filename: 'index.html',
        hash: true
      }),
      new webpack.DefinePlugin({
        'process.env': JSON.stringify({ NODE_ENV: env })
      })
    ],
    output: {
      path: PATHS.build,
      filename: '[name].js',
      publicPath,
      clean: true
    },
    resolve: {
      extensions: ['.js', '.ts', '.tsx']
    }
  },
  parts.mode(env),
  parts.extractSass({
    useLoaders: ['css-loader', 'sass-loader']
  })
]);

const prodConfig = {
  devtool: false,
  optimization: {
    minimize: true
  }
};

const devConfig = prodConfig;

const localConfig = {
  devtool: "source-map",
  devServer: {
    historyApiFallback: true,
    port: 8090,
    proxy: [
      {
        context: '/api/',
        target: 'http://localhost:5000/',
        secure: false,
        changeOrigin: false,
        pathRewrite: { '^/api': '' }
      },
      {
        context: '/auth/',
        target: 'http://localhost:5001/',
        secure: false,
        changeOrigin: false,
        pathRewrite: { '^/auth': '' }
      },
      {
        context: '/fn/',
        target: 'https://fn.saintsxctf.com/',
        secure: true,
        changeOrigin: true,
        pathRewrite: { '^/fn': '' }
      },
      {
        context: '/asset/',
        target: 'https://asset.saintsxctf.com/',
        secure: true,
        changeOrigin: true,
        pathRewrite: { '^/asset': '' }
      },
      {
        context: '/uasset/',
        target: 'https://uasset.saintsxctf.com/dev/',
        secure: true,
        changeOrigin: true,
        pathRewrite: { '^/uasset': '' }
      },
      {
        context: '/s3/',
        target: 'https://s3.amazonaws.com/',
        secure: true,
        changeOrigin: true,
        pathRewrite: { '^/s3': '' }
      }
    ]
  }
};

module.exports = ({ target: env }) => {
  switch (env) {
    case 'local':
      return merge(config(env, 'http://localhost:8090/'), localConfig);
    case 'development':
      return merge(config(env, 'https://dev.saintsxctf.com/'), devConfig);
    default:
      return merge(config(env, 'https://saintsxctf.com/'), prodConfig);
  }
};
