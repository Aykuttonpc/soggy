// three needs this class to open a scene and the phone's engine lacks it. It only tidies up things never disposed.
const scope = globalThis as { FinalizationRegistry?: unknown };
scope.FinalizationRegistry ??= class { register() {} unregister() { return false; } };

// Loaded after the class above exists; plain imports would run before it.
const { registerRootComponent } = require('expo') as typeof import('expo');
registerRootComponent((require('./App') as typeof import('./App')).default);
