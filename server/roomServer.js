import { randomInt, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT || 8081);
const WS_PATH = process.env.WS_PATH || '/ws';
const SERVE_STATIC = process.env.SERVE_STATIC !== 'false';
const HEARTBEAT_INTERVAL_MS = 30000;
const MAX_PLAYERS = 4;
const MINIMUM_PLAYERS_TO_START = 2;
const rooms = new Map();
const clients = new Map();

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.wasm': 'application/wasm'
};

function createRoomCode ()
{
    let code;
    do { code = String(randomInt(1000, 10000)); } while (rooms.has(code));
    return code;
}

function send (socket, message) { if (socket.readyState === 1) socket.send(JSON.stringify(message)); }

function roomState (room, playerId)
{
    const players = [...room.players.values()].map((player) => ({ id: player.id, name: player.name, classId: player.classId, ready: player.ready, isHost: player.id === room.hostId, isDead: Boolean(player.isDead), colorIndex: player.colorIndex }));
    return { type: 'room-state', roomCode: room.code, playerId, isHost: room.hostId === playerId, players, canStart: players.length >= MINIMUM_PLAYERS_TO_START && players.filter((player) => player.id !== room.hostId).every((player) => player.ready) };
}

function broadcastRoom (room)
{
    room.players.forEach((player) => send(player.socket, roomState(room, player.id)));
}

function handleMessage (socket, rawMessage)
{
    let message;
    try { message = JSON.parse(rawMessage); } catch { send(socket, { type: 'error', message: '無效的訊息格式。' }); return; }
    const client = clients.get(socket);

    if (message.type === 'create-room')
    {
        if (client) removeClient(socket);
        const id = randomUUID();
        const room = { code: createRoomCode(), hostId: id, players: new Map(), started: false, enemyState: [], attackEvents: [], damageEvents: [] };
        const player = { id, socket, name: String(message.name || '房主').slice(0, 12), classId: message.classId || 'priest1', ready: true, colorIndex: 0, world: null, isDead: false };
        room.players.set(id, player); rooms.set(room.code, room); clients.set(socket, { room, player });
        send(socket, roomState(room, id));
        return;
    }

    if (message.type === 'join-room')
    {
        if (client) removeClient(socket);
        const room = rooms.get(String(message.roomCode || ''));
        if (!room || room.started) { send(socket, { type: 'error', message: '找不到可加入的房間。' }); return; }
        if (room.players.size >= MAX_PLAYERS) { send(socket, { type: 'error', message: '房間已滿，最多四位玩家。' }); return; }
        const id = randomUUID();
        const player = { id, socket, name: String(message.name || '玩家').slice(0, 12), classId: message.classId || 'priest1', ready: false, colorIndex: room.players.size, world: null, isDead: false };
        room.players.set(id, player); clients.set(socket, { room, player }); broadcastRoom(room); return;
    }

    if (!client) { send(socket, { type: 'error', message: '請先建立或加入房間。' }); return; }
    const { room, player } = client;
    if (message.type === 'update-player') { player.name = String(message.name || player.name).slice(0, 12); player.classId = message.classId || player.classId; broadcastRoom(room); }
    if (message.type === 'set-ready' && player.id !== room.hostId) { player.ready = Boolean(message.ready); broadcastRoom(room); }
    if (message.type === 'start-game' && player.id === room.hostId)
    {
        const state = roomState(room, player.id);
        if (!state.canStart) { send(socket, { type: 'error', message: '仍有玩家尚未準備完成。' }); return; }
        room.started = true;
        room.runSeed = randomInt(1, 0x7fffffff);
        room.players.forEach((roomPlayer) => send(roomPlayer.socket, { type: 'game-start', roomCode: room.code, runSeed: room.runSeed, playerId: roomPlayer.id, players: state.players }));
    }
    if (message.type === 'world-update' && room.started)
    {
        player.world = message.world || null;
        player.isDead = Boolean(message.world?.isDead);
        if (player.id === room.hostId && Array.isArray(message.world?.enemies)) room.enemyState = message.world.enemies;
        if (Array.isArray(message.world?.attackEvents)) room.attackEvents.push(...message.world.attackEvents.slice(0, 8));
        if (player.id === room.hostId && Array.isArray(message.world?.damageEvents)) room.damageEvents.push(...message.world.damageEvents.slice(0, 8));
        const world = [...room.players.values()].filter((item) => item.world).map((item) => ({ playerId: item.id, ...item.world, name: item.name, classId: item.classId, colorIndex: item.colorIndex }));
        room.players.forEach((roomPlayer) => send(roomPlayer.socket, { type: 'world-state', roomCode: room.code, players: world, enemies: room.enemyState, attackEvents: room.attackEvents, damageEvents: room.damageEvents }));
        room.attackEvents = [];
        room.damageEvents = [];
    }
}

function removeClient (socket)
{
    const client = clients.get(socket); if (!client) return;
    const { room, player } = client; room.players.delete(player.id); clients.delete(socket);
    if (room.players.size === 0) rooms.delete(room.code);
    else { if (room.hostId === player.id) room.hostId = room.players.keys().next().value; broadcastRoom(room); }
}

function serveStaticFile (req, res, pathname)
{
    if (!fs.existsSync(DIST_DIR))
    {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('WebSocket 伺服器運作中。若要由本伺服器提供遊戲網頁，請先執行 npm run build-nolog。');
        return;
    }

    let safePath;
    try
    {
        safePath = decodeURIComponent(pathname);
    }
    catch
    {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Bad Request');
        return;
    }

    const relativePath = safePath === '/' ? 'index.html' : safePath.replace(/^\/+/, '');
    const targetPath = path.resolve(DIST_DIR, relativePath);

    if (targetPath !== DIST_DIR && !targetPath.startsWith(DIST_DIR + path.sep))
    {
        res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Forbidden');
        return;
    }

    const fallbackToIndex = !path.extname(relativePath);
    const filePath = fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()
        ? targetPath
        : (fallbackToIndex ? path.join(DIST_DIR, 'index.html') : null);

    if (!filePath || !fs.existsSync(filePath))
    {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const isHtml = ext === '.html';
    res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=3600'
    });
    fs.createReadStream(filePath).pipe(res);
}

const httpServer = http.createServer((req, res) =>
{
    const requestUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

    if (requestUrl.pathname === '/health')
    {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({
            status: 'ok',
            rooms: rooms.size,
            clients: clients.size,
            uptime: Math.round(process.uptime())
        }));
        return;
    }

    if (!SERVE_STATIC && requestUrl.pathname === '/')
    {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({
            status: 'ok',
            service: 'crypt-of-the-lost-ws',
            wsPath: WS_PATH
        }));
        return;
    }

    if (SERVE_STATIC && (req.method === 'GET' || req.method === 'HEAD'))
    {
        serveStaticFile(req, res, requestUrl.pathname);
        return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
});

const wss = new WebSocketServer({ server: httpServer, path: WS_PATH });

wss.on('connection', (socket) =>
{
    socket.isAlive = true;
    socket.on('pong', () => { socket.isAlive = true; });
    socket.on('message', (message) => handleMessage(socket, message.toString()));
    socket.on('error', () => removeClient(socket));
    socket.on('close', () => removeClient(socket));
});

const heartbeatTimer = setInterval(() =>
{
    wss.clients.forEach((socket) =>
    {
        if (!socket.isAlive)
        {
            removeClient(socket);
            socket.terminate();
            return;
        }
        socket.isAlive = false;
        socket.ping();
    });
}, HEARTBEAT_INTERVAL_MS);

function shutdown (signal)
{
    console.log(`收到 ${signal}，正在關閉伺服器...`);
    clearInterval(heartbeatTimer);
    wss.clients.forEach((socket) => socket.terminate());
    wss.close(() =>
    {
        httpServer.close(() => process.exit(0));
    });
    setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

httpServer.listen(PORT, HOST, () =>
{
    console.log(`Crypt of the Lost 伺服器已啟動：http://${HOST}:${PORT}`);
    console.log(`多人房間 WebSocket 路徑：ws://${HOST}:${PORT}${WS_PATH}`);
    console.log(`健康檢查端點：http://${HOST}:${PORT}/health`);
    if (SERVE_STATIC && fs.existsSync(DIST_DIR))
    {
        console.log(`靜態網頁目錄：${DIST_DIR}`);
    }
    else if (SERVE_STATIC)
    {
        console.log('提示：尚未找到 dist/，開發模式下請同時執行 npm run dev-nolog（Vite 會代理 /ws）。');
    }
});
