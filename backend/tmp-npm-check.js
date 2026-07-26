const cli = require('C:/Program Files/nodejs/node_modules/npm/lib/cli.js');
try {
  cli(process);
} catch (err) {
  console.error(err && err.stack || err);
  process.exit(1);
}
