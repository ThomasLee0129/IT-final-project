import { MULTIPLAYER_CONFIG } from '../game/config/gameConstants';

// 瀏覽器端只負責傳送玩家意圖與房間操作，房間狀態由伺服器廣播，方便日後加入權威伺服器。
export class RoomClient
{
    constructor ({ onState, onStart, onWorld, onError, onClose })
    {
        this.onState = onState;
        this.onStart = onStart;
        this.onWorld = onWorld;
        this.onError = onError;
        this.onClose = onClose;
        this.socket = null;
        this.roomState = null;
    }

    connect ()
    {
        return new Promise((resolve, reject) =>
        {
            try
            {
                this.socket = new WebSocket(MULTIPLAYER_CONFIG.websocketUrl);
                this.socket.addEventListener('open', () => resolve(this));
                this.socket.addEventListener('message', (event) => this.handleMessage(event.data));
                this.socket.addEventListener('error', () =>
                {
                    const error = new Error(`無法連線到多人伺服器（${MULTIPLAYER_CONFIG.websocketUrl}），請確認伺服器已啟動或反向代理有轉發 /ws。`);
                    this.onError?.(error);
                    reject(error);
                }, { once: true });
                this.socket.addEventListener('close', () => this.onClose?.());
            }
            catch (error)
            {
                this.onError?.(error);
                reject(error);
            }
        });
    }

    createRoom (name, classId)
    {
        this.send({ type: 'create-room', name, classId });
    }

    joinRoom (roomCode, name, classId)
    {
        this.send({ type: 'join-room', roomCode, name, classId });
    }

    updatePlayer (data)
    {
        this.send({ type: 'update-player', ...data });
    }

    toggleReady (ready)
    {
        this.send({ type: 'set-ready', ready });
    }

    startGame ()
    {
        this.send({ type: 'start-game' });
    }

    // 遊戲場景只傳送輸入結果與必要快照，保留未來改成權威伺服器的接口。
    updateWorld (data)
    {
        this.send({ type: 'world-update', ...data });
    }

    send (message)
    {
        if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
    }

    handleMessage (rawMessage)
    {
        let message;
        try { message = JSON.parse(rawMessage); } catch { return; }
        if (message.type === 'room-state')
        {
            this.roomState = message;
            this.onState?.(message);
        }
        if (message.type === 'game-start') this.onStart?.(message);
        if (message.type === 'world-state') this.onWorld?.(message);
        if (message.type === 'error') this.onError?.(new Error(message.message));
    }

    close ()
    {
        this.socket?.close();
        this.socket = null;
    }
}
