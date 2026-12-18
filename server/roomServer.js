import { randomInt, randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';

const PORT = Number(process.env.PORT || 8081);
const MAX_PLAYERS = 4;
const MINIMUM_PLAYERS_TO_START = 2;
const rooms = new Map();
const clients = new Map();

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
        const id = randomUUID();
        const room = { code: createRoomCode(), hostId: id, players: new Map(), started: false, enemyState: [], attackEvents: [], damageEvents: [] };
        const player = { id, socket, name: String(message.name || '房主').slice(0, 12), classId: message.classId || 'priest1', ready: true, colorIndex: 0, world: null, isDead: false };
        room.players.set(id, player); rooms.set(room.code, room); clients.set(socket, { room, player });
        send(socket, roomState(room, id));
        return;
    }

    if (message.type === 'join-room')
    {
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

const server = new WebSocketServer({ port: PORT });
server.on('connection', (socket) =>
{
    socket.on('message', (message) => handleMessage(socket, message.toString()));
    socket.on('error', () => removeClient(socket));
    socket.on('close', () => removeClient(socket));
});
console.log(`多人房間 WebSocket 伺服器已啟動：ws://localhost:${PORT}`);
