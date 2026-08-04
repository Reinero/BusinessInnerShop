const { spawn } = require('node:child_process');
const path = require('node:path');
const dotenv = require('dotenv');

const projectRoot = path.resolve(__dirname, '..');
process.chdir(projectRoot);
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });
process.env.NODE_ENV = 'development';
process.env.MIAODA_APP_TYPE = process.env.MIAODA_APP_TYPE || '3';
process.env.MIAODA_LOCAL_DEV = '1';

if (process.env.SUDA_WEBUSER) {
  try {
    JSON.parse(process.env.SUDA_WEBUSER);
  } catch {
    const unescaped = process.env.SUDA_WEBUSER.replace(/\\"/g, '"');
    JSON.parse(unescaped);
    process.env.SUDA_WEBUSER = unescaped;
  }
}

const children = [
  spawn(process.execPath, ['node_modules/@nestjs/cli/bin/nest.js', 'start', '--watch'], {
    cwd: projectRoot,
    env: process.env,
    stdio: 'inherit',
  }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'vite.config.ts'], {
    cwd: projectRoot,
    env: process.env,
    stdio: 'inherit',
  }),
];

const stop = () => {
  for (const child of children) child.kill();
};

process.on('SIGINT', stop);
process.on('SIGTERM', stop);

for (const child of children) {
  child.on('exit', (code) => {
    if (code && code !== 0) {
      stop();
      process.exitCode = code;
    }
  });
}

