const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);


// three's CommonJS entry calls process.emitWarning, which phones don't have: the app dies on the splash screen.
const three = path.join(__dirname, 'node_modules/three/build/three.module.js');
config.resolver.resolveRequest = (context, name, platform) =>
  name === 'three' ? { type: 'sourceFile', filePath: three } : context.resolveRequest(context, name, platform);

module.exports = config;
