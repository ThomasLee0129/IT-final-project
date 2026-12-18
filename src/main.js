import StartGame from './game/main';
import { RoomClient } from './network/RoomClient';
import { LobbyView } from './ui/LobbyView';

const initializeApplication = () => {
    console.info('Crypt of the Lost 首頁初始化完成。');
    document.documentElement.dataset.cryptReady = 'true';
    const home = document.querySelector('#home-screen');
    const gameContainer = document.querySelector('#game-container');
    const classSelect = document.querySelector('#class-select');
    const roomCode = document.querySelector('#room-code');
    const lobby = document.querySelector('#lobby-screen');
    let game = null;
    let roomClient = null;
    let lobbyView = null;

    // 部分手機瀏覽器只允許在使用者操作後鎖定方向，因此在第一次觸控時嘗試鎖定橫向。
    const requestLandscape = () => { const result = window.screen?.orientation?.lock?.('landscape'); result?.catch?.(() => {}); };
    document.addEventListener('pointerup', requestLandscape, { once: true, passive: true });

    const startGame = (multiplayer, extraData = {}) => {
        if (!home || !gameContainer) { console.error('首頁缺少必要的遊戲容器。'); return; }
        home.hidden = true;
        if (lobby) lobby.hidden = true;
        gameContainer.hidden = false;
        try
        {
            game = StartGame('game-container', {
                multiplayer,
                roomCode: roomCode.value.trim() || '4721',
                classId: classSelect.value,
                floor: 1,
                ...extraData
            });
        }
        catch (error)
        {
            console.error('遊戲啟動失敗：', error);
            gameContainer.hidden = true;
            home.hidden = false;
            const hint = document.querySelector('#home-hint');
            if (hint) hint.textContent = `遊戲啟動失敗：${error.message || '請查看瀏覽器主控台。'}`;
        }
    };

    const showHome = () => {
        roomClient?.close(); roomClient = null; lobbyView?.destroy(); lobbyView = null;
        if (lobby) lobby.hidden = true;
        if (gameContainer) gameContainer.hidden = true;
        if (home) home.hidden = false;
    };

    const openLobby = async (joinRoom) => {
        if (!lobby) { console.error('首頁缺少多人等待房間容器。'); return; }
        home.hidden = true; lobby.hidden = false;
        roomClient = new RoomClient({
            onState: (state) => lobbyView?.renderState(state),
            onStart: (message) => {
                const selectedClassId = lobbyView?.selectedClassId || classSelect.value;
                lobbyView?.destroy(); lobby.hidden = true;
                startGame(true, { roomCode: message.roomCode, runSeed: message.runSeed, playerId: message.playerId, classId: selectedClassId, players: message.players, roomClient });
            },
            onError: (error) => { const status = lobby.querySelector('[data-lobby-status]'); if (status) status.textContent = error.message; },
            onClose: () => { const status = lobby.querySelector('[data-lobby-status]'); if (!game && status) status.textContent = '多人伺服器連線已中斷。'; }
        });
        lobbyView = new LobbyView({ root: lobby, client: roomClient, initialName: '玩家', initialClassId: classSelect.value });
        try {
            await roomClient.connect();
            if (joinRoom) roomClient.joinRoom(roomCode.value.trim(), '玩家', classSelect.value);
            else roomClient.createRoom('房主', classSelect.value);
        } catch { /* 錯誤訊息已由 RoomClient 顯示在等待房間。 */ }
    };

    // 使用事件委派，避免某個舊版 HTML 元素不存在時中斷整個首頁初始化。
    document.addEventListener('click', (event) =>
    {
        const button = event.target.closest('button');
        if (!button) return;
        if (button.id === 'lobby-leave') showHome();
    });
    // 提供給 HTML 入口呼叫，讓按鈕不依賴模組事件綁定的先後順序。
    window.CryptOfTheLost = {
        solo: () => startGame(false),
        create: () => openLobby(false),
        join: () => openLobby(true)
    };
    window.addEventListener('crypt:return-home', () => {
        game?.destroy(true); game = null; gameContainer.replaceChildren(); showHome();
    });
};

// 模組可能在 DOMContentLoaded 前後載入，兩種情況都要確實執行首頁初始化。
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeApplication, { once: true });
else initializeApplication();
