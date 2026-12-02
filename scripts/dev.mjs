// Дев-сервер: PostgreSQL + ASP.NET Core backend + Vite frontend.
// Запуск: npm run dev [-- --port 7100 --host 0.0.0.0]
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DOTNET = 'C:\\Program Files\\dotnet\\dotnet.exe';
const PG_BIN = path.join(ROOT, 'db', 'pgsql', 'bin');
const PG_DATA = path.join(ROOT, 'db', 'data');
const PG_LOG = path.join(ROOT, 'db', 'pg.log');
const SERVER_DIR = path.join(ROOT, 'server');
const CLIENT_DIR = path.join(ROOT, 'client');
const API_PORT = 5000;

// NuGet на этой машине падает без этих переменных
if (!process.env['ProgramFiles(x86)']) process.env['ProgramFiles(x86)'] = 'C:\\Program Files (x86)';
if (!process.env.ProgramData) process.env.ProgramData = 'C:\\ProgramData';
// Кэш NuGet — на D:, чтобы не забивать системный диск
if (!process.env.NUGET_PACKAGES) process.env.NUGET_PACKAGES = 'D:\\nuget-packages';

// Аргументы --port/--host пробрасываем во Vite
const forwardedArgs = process.argv.slice(2);

const children = [];
let pgStartedByUs = false;

function log(msg) {
  console.log(`\x1b[36m[dev]\x1b[0m ${msg}`);
}

function waitForPort(port, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      const socket = net.connect(port, '127.0.0.1');
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() > deadline) reject(new Error(`Порт ${port} не поднялся за ${timeoutMs / 1000} с`));
        else setTimeout(tryConnect, 400);
      });
    };
    tryConnect();
  });
}

function run(cmd, args, options = {}) {
  return spawnSync(cmd, args, { stdio: 'inherit', shell: false, ...options });
}

function startPostgres() {
  const pgctl = path.join(PG_BIN, 'pg_ctl.exe');

  if (!existsSync(PG_DATA)) {
    log('Инициализация кластера PostgreSQL...');
    const res = run(path.join(PG_BIN, 'initdb.exe'), [
      '-D', PG_DATA, '-U', 'postgres', '--auth=trust', '--encoding=UTF8', '--locale=C',
    ]);
    if (res.status !== 0) throw new Error('initdb завершился с ошибкой');
  }

  const status = spawnSync(pgctl, ['-D', PG_DATA, 'status'], { stdio: 'pipe' });
  if (status.status === 0) {
    log('PostgreSQL уже запущен.');
    return;
  }

  log('Запуск PostgreSQL...');
  const res = run(pgctl, ['-D', PG_DATA, '-l', PG_LOG, '-w', 'start']);
  if (res.status !== 0) throw new Error(`PostgreSQL не запустился, см. ${PG_LOG}`);
  pgStartedByUs = true;
}

function stopPostgres() {
  if (!pgStartedByUs) return;
  try {
    execFileSync(path.join(PG_BIN, 'pg_ctl.exe'), ['-D', PG_DATA, '-w', '-m', 'fast', 'stop'], { stdio: 'inherit' });
  } catch { /* уже остановлен */ }
}

async function startBackend() {
  log('Сборка бэкенда (dotnet build)...');
  const build = run(DOTNET, ['build', '--nologo', '-v:quiet'], { cwd: SERVER_DIR });
  if (build.status !== 0) throw new Error('Сборка бэкенда не удалась');

  log('Запуск API на http://localhost:' + API_PORT);
  const dll = path.join(SERVER_DIR, 'bin', 'Debug', 'net10.0', 'TodoApi.dll');
  const child = spawn(DOTNET, ['exec', dll], {
    cwd: SERVER_DIR,
    stdio: 'inherit',
    env: { ...process.env, ASPNETCORE_URLS: `http://localhost:${API_PORT}` },
  });
  children.push(child);
  await waitForPort(API_PORT);
  log('API готов.');
}

async function startFrontend() {
  const viteBin = path.join(CLIENT_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const child = spawn(process.execPath, [viteBin, ...forwardedArgs], {
    cwd: CLIENT_DIR,
    stdio: 'inherit',
  });
  children.push(child);
}

function shutdown(exitCode = 0) {
  log('Остановка...');
  for (const child of children) {
    try {
      if (child.pid) execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } catch { /* уже завершён */ }
  }
  stopPostgres();
  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

try {
  startPostgres();
  await startBackend();
  await startFrontend();
  log('Всё запущено. Фронтенд: http://localhost:7100 (Ctrl+C для остановки)');
} catch (error) {
  console.error('[dev] Ошибка:', error.message);
  shutdown(1);
}
