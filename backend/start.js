const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const rootDir = path.resolve(__dirname, '..');

// Prefer the project's virtualenv if present
const venvWindows = path.join(rootDir, '.venv', 'Scripts', 'uvicorn.exe');
const venvUnix = path.join(rootDir, '.venv', 'bin', 'uvicorn');

let cmd, args;
if (fs.existsSync(venvWindows)) {
  cmd = venvWindows;
  args = ['backend.main:app', '--host', '127.0.0.1', '--port', '8000', '--reload'];
} else if (fs.existsSync(venvUnix)) {
  cmd = venvUnix;
  args = ['backend.main:app', '--host', '127.0.0.1', '--port', '8000', '--reload'];
} else {
  cmd = process.platform === 'win32' ? 'python' : 'python3';
  args = ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', '8000', '--reload'];
}

console.log(`\n>>> Starting AEGIS-AI FastAPI Backend on http://127.0.0.1:8000...`);

const child = spawn(cmd, args, {
  cwd: rootDir,
  stdio: 'inherit',
  shell: false,
  env: { ...process.env, PYTHONPATH: rootDir }
});

child.on('error', (err) => {
  console.error('\n[AEGIS-AI Backend] Failed to start backend server:', err.message);
  process.exit(1);
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
