import * as Phaser from 'phaser';
import { Scene } from 'phaser';
import { ASSETS } from '../config/assetPaths';
import { CLASS_STATS } from '../config/characterStats';

export class MainMenu extends Scene
{
    constructor () { super('MainMenu'); }

    preload ()
    {
        for (const classId of ASSETS.priest.classes) for (let index = 1; index <= 4; index++) this.load.image(`${classId}_idle_${index}`, ASSETS.priest.frame(classId, index));
    }

    create ()
    {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor('#120d1b');
        this.add.rectangle(width / 2, height / 2, width - 56, height - 56, 0x241a2c).setStrokeStyle(3, 0x8a5a85);
        this.add.text(width / 2, 92, 'CRYPT OF THE LOST', { fontFamily: 'Press Start 2P', fontSize: 32, color: '#f3c872', fontStyle: 'bold' }).setOrigin(0.5);
        this.add.text(width / 2, 138, 'R O G U E L I K E   D U N G E O N', { fontFamily: 'Press Start 2P', fontSize: 12, color: '#b997b7' }).setOrigin(0.5);
        this.makeButton(width / 2, 250, '單人探險  /  SOLO RUN', () => this.chooseCharacter({ multiplayer: false }));
        this.makeButton(width / 2, 326, '房號連線  /  CO-OP ROOM', () => this.openRoomPanel());
        this.add.text(width / 2, 440, 'WASD / 方向鍵：移動     SPACE / 攻擊鈕：攻擊', { fontFamily: 'Press Start 2P', fontSize: 12, color: '#e4d9e4' }).setOrigin(0.5);
        this.add.text(width / 2, 474, '探索隨機地城・擊敗怪物・升級・找到出口', { fontFamily: 'Press Start 2P', fontSize: 11, color: '#8e8195' }).setOrigin(0.5);
        this.roomPanel = this.add.container(0, 0).setVisible(false).setDepth(20);
    }

    makeButton (x, y, label, callback)
    {
        const button = this.add.rectangle(x, y, 360, 54, 0x50375b).setStrokeStyle(2, 0xd09bc8).setInteractive({ useHandCursor: true });
        const text = this.add.text(x, y, label, { fontFamily: 'Press Start 2P', fontSize: 15, color: '#fff4df' }).setOrigin(0.5);
        button.on('pointerover', () => button.setFillStyle(0x76517c)); button.on('pointerout', () => button.setFillStyle(0x50375b)); button.on('pointerup', callback);
        return { button, text };
    }

    openRoomPanel ()
    {
        const { width, height } = this.scale;
        this.roomPanel.removeAll(true);
        this.roomPanel.setVisible(true);
        this.roomPanel.add(this.add.rectangle(width / 2, height / 2, 520, 300, 0x1a1322).setStrokeStyle(3, 0xc08ac1));
        this.roomPanel.add(this.add.text(width / 2, height / 2 - 92, '房號連線 / CO-OP ROOM', { fontFamily: 'Press Start 2P', fontSize: 18, color: '#f3c872' }).setOrigin(0.5));
        this.roomPanel.add(this.add.text(width / 2, height / 2 - 48, '先以本機測試房間流程；多人同步將接 WebSocket 伺服器。', { fontFamily: 'Press Start 2P', fontSize: 10, color: '#cbb8ca' }).setOrigin(0.5));
        const input = document.createElement('input'); input.placeholder = '輸入 4 位房號'; input.maxLength = 4; input.value = '4721';
        Object.assign(input.style, { position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: '170px', padding: '10px', background: '#33243a', color: '#fff4df', border: '2px solid #c08ac1', font: '16px "Press Start 2P", monospace', textAlign: 'center', zIndex: 30 }); document.body.appendChild(input);
        const play = this.makeButton(width / 2, height / 2 + 72, '建立 / 加入房間', () => { input.remove(); this.roomPanel.setVisible(false); this.chooseCharacter({ multiplayer: true, roomCode: input.value || '4721' }); });
        const cancel = this.makeButton(width / 2, height / 2 + 136, '返回', () => { input.remove(); this.roomPanel.setVisible(false); play.button.destroy(); play.text.destroy(); cancel.button.destroy(); cancel.text.destroy(); });
        this.roomPanel.add([play.button, play.text, cancel.button, cancel.text]);
    }

    chooseCharacter (gameData)
    {
        const { width, height } = this.scale;
        const panel = this.add.container(0, 0).setDepth(40);
        panel.add(this.add.rectangle(width / 2, height / 2, width - 40, height - 50, 0x1a1322).setStrokeStyle(3, 0xc08ac1));
        panel.add(this.add.text(width / 2, 72, '選擇職業  /  CHOOSE CLASS', { fontFamily: 'Press Start 2P', fontSize: 22, color: '#f3c872' }).setOrigin(0.5));
        ASSETS.priest.classes.forEach((classId, index) => {
            const x = width / 2 + (index - 1) * 210;
            const stats = CLASS_STATS[classId];
            const card = this.add.rectangle(x, 260, 180, 270, 0x33243a).setStrokeStyle(2, 0x76517c).setInteractive();
            const sprite = this.add.image(x, 185, `${classId}_idle_1`).setScale(5);
            const label = this.add.text(x, 300, `${stats.name}\n${stats.description}`, { fontFamily: 'Press Start 2P', fontSize: 11, color: '#fff4df', align: 'center', lineSpacing: 8 }).setOrigin(0.5);
            const select = () => this.scene.start('Game', { ...gameData, classId });
            card.on(Phaser.Input.Events.POINTER_UP, select); sprite.setInteractive().on(Phaser.Input.Events.POINTER_UP, select);
            panel.add([card, sprite, label]);
        });
    }
}
