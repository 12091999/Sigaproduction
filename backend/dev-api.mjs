import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const backendRoot = path.dirname(fileURLToPath(import.meta.url));
const cacheDirectory = path.join(backendRoot, '.cache', 'go-build');
const api = spawn('go', ['run', './cmd/api'], {
    cwd: backendRoot,
    env: {...process.env, GOCACHE: process.env.GOCACHE || cacheDirectory},
    stdio: 'inherit',
});

for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => api.kill(signal));
}

api.on('error', error => {
    console.error(`Could not start Go API: ${error.message}`);
    process.exitCode = 1;
});

api.on('close', (code, signal) => {
    process.exitCode = code ?? (signal ? 1 : 0);
});
