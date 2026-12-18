import * as Phaser from 'phaser';
import { Scene } from 'phaser';
import { UI_CONFIG } from '../config/gameConstants';

// 暫停介面使用獨立 Scene，避免受到遊戲世界攝影機縮放與輸入層級影響。
export class PauseOverlay extends Scene
{
    constructor () { super('PauseOverlay'); }

    create ()
    {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor('rgba(8,5,12,0.86)');
        this.add.text(width / 2, height / 2 - 110, '遊戲暫停', {
            fontFamily: UI_CONFIG.uiFontFamily,
            fontSize: 36,
            resolution: UI_CONFIG.textResolution,
            color: '#f3c872',
            stroke: '#21152a',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.add.text(width / 2, height / 2 - 55, '按 ESC 繼續遊戲', {
            fontFamily: UI_CONFIG.uiFontFamily,
            fontSize: 16,
            resolution: UI_CONFIG.textResolution,
            color: '#fff4df'
        }).setOrigin(0.5);

        const resume = this.createButton(width / 2, height / 2 + 18, '繼續遊戲', () => this.resumeGame());
        const home = this.createButton(width / 2, height / 2 + 92, '返回首頁', () => window.dispatchEvent(new CustomEvent('crypt:return-home')));
        this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'ESC', (event) => { if (!event.repeat) this.resumeGame(); });
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.removeAllListeners());
    }

    createButton (x, y, label, callback)
    {
        const button = this.add.text(x, y, label, {
            fontFamily: UI_CONFIG.uiFontFamily,
            fontSize: 20,
            resolution: UI_CONFIG.textResolution,
            color: '#b6ffe8',
            backgroundColor: '#50375b',
            padding: { x: 24, y: 16 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, callback);
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OVER, () => button.setStyle({ color: '#ffffff', backgroundColor: '#76517c' }));
        button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => button.setStyle({ color: '#b6ffe8', backgroundColor: '#50375b' }));
        return button;
    }

    resumeGame ()
    {
        this.scene.stop();
        this.scene.resume('Game');
    }
}
