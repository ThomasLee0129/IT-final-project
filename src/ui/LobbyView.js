import { ASSETS } from '../game/config/assetPaths';
import { CLASS_STATS } from '../game/config/characterStats';

// 等待房間只處理 DOM 顯示，網路資料由 RoomClient 提供，兩者可以獨立替換。
export class LobbyView
{
    constructor ({ root, client, initialName, initialClassId, onStartGame })
    {
        this.root = root;
        this.client = client;
        this.classIds = ASSETS.priest.classes;
        this.classIndex = Math.max(0, this.classIds.indexOf(initialClassId));
        this.onStartGame = onStartGame;
        this.localName = initialName;
        this.animationTimers = [];
        this.bindElements();
        this.nameInput.value = initialName;
        this.renderClassSelection();
    }

    bindElements ()
    {
        this.roomLabel = this.root.querySelector('[data-lobby-room]');
        this.statusLabel = this.root.querySelector('[data-lobby-status]');
        this.nameInput = this.root.querySelector('#lobby-name');
        this.readyButton = this.root.querySelector('#lobby-ready');
        this.hostStartButton = this.root.querySelector('#lobby-start');
        this.slots = [...this.root.querySelectorAll('[data-player-slot]')];
        this.nameInput.addEventListener('input', () => this.updateLocalPlayer());
        this.readyButton.addEventListener('click', () => this.client.toggleReady(!this.localPlayer?.ready));
        this.hostStartButton.addEventListener('click', () => this.client.startGame());
        this.root.querySelector('#lobby-class-left').addEventListener('click', () => this.changeClass(-1));
        this.root.querySelector('#lobby-class-right').addEventListener('click', () => this.changeClass(1));
    }

    updateLocalPlayer ()
    {
        const name = this.nameInput.value.trim().slice(0, 12) || '未命名玩家';
        this.localName = name;
        this.client.updatePlayer({ name, classId: this.selectedClassId });
    }

    changeClass (step)
    {
        this.classIndex = (this.classIndex + step + this.classIds.length) % this.classIds.length;
        this.renderClassSelection();
        this.updateLocalPlayer();
    }

    renderClassSelection ()
    {
        this.selectedClassId = this.classIds[this.classIndex];
        const stats = CLASS_STATS[this.selectedClassId];
        this.root.querySelector('[data-selected-class]').textContent = `${stats.name}｜${stats.description}`;
        if (this.localPlayer) this.localPlayer.classId = this.selectedClassId;
    }

    renderState (state)
    {
        this.roomLabel.textContent = `房號：${state.roomCode}`;
        this.localPlayer = state.players.find((player) => player.id === state.playerId);
        if (this.localPlayer)
        {
            this.classIndex = Math.max(0, this.classIds.indexOf(this.localPlayer.classId));
            this.selectedClassId = this.localPlayer.classId;
            this.nameInput.value = this.localPlayer.name;
            this.readyButton.textContent = this.localPlayer.ready ? '已準備' : '完成準備';
            this.readyButton.classList.toggle('is-ready', this.localPlayer.ready);
        }
        this.hostStartButton.hidden = !state.isHost;
        this.hostStartButton.disabled = !state.canStart;
        this.statusLabel.textContent = state.canStart ? '所有玩家已準備，房主可以開始遊戲。' : `等待玩家準備中（${state.players.length}/4）`;
        this.renderSlots(state.players);
    }

    renderSlots (players)
    {
        this.animationTimers.forEach((timer) => clearInterval(timer));
        this.animationTimers = [];
        this.slots.forEach((slot, index) =>
        {
            const player = players[index];
            slot.classList.toggle('is-empty', !player);
            slot.querySelector('[data-slot-empty]').hidden = Boolean(player);
            slot.querySelector('[data-slot-content]').hidden = !player;
            if (!player) return;
            const classId = player.classId || 'priest1';
            const image = slot.querySelector('[data-slot-image]');
            let frame = 1;
            image.src = `./${ASSETS.priest.frame(classId, frame)}`;
            this.animationTimers.push(setInterval(() =>
            {
                frame = frame % 4 + 1;
                image.src = `./${ASSETS.priest.frame(classId, frame)}`;
            }, 160));
            slot.querySelector('[data-slot-name]').textContent = player.name;
            slot.querySelector('[data-slot-class]').textContent = CLASS_STATS[classId]?.name || classId;
            slot.querySelector('[data-slot-ready]').textContent = player.ready ? 'READY' : '等待準備';
            slot.querySelector('[data-slot-ready]').classList.toggle('is-ready', player.ready);
        });
    }

    destroy ()
    {
        this.animationTimers.forEach((timer) => clearInterval(timer));
        this.animationTimers = [];
    }
}
