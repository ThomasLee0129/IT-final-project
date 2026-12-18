import * as Phaser from 'phaser';
import { Scene } from 'phaser';

export class GameOver extends Scene
{
    constructor ()
    {
        super('GameOver');
    }

    create ()
    {
        const { width, height } = this.scale;
        this.cameras.main.setBackgroundColor(0x120d1b);
        this.add.rectangle(width / 2, height / 2, width - 56, height - 56, 0x241a2c).setStrokeStyle(3, 0x8a5a85);
        this.add.text(width / 2, height / 2 - 55, 'GAME OVER', {
            fontFamily: 'Press Start 2P', fontSize: 42, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center'
        }).setOrigin(0.5);
        const homeButton = this.add.text(width / 2, height / 2 + 70, '返回首頁', { fontFamily: 'Press Start 2P', fontSize: 18, color: '#b6ffe8', backgroundColor: '#50375b', padding: { x: 20, y: 14 } }).setOrigin(0.5).setInteractive();
        homeButton.on(Phaser.Input.Events.POINTER_UP, () => window.dispatchEvent(new CustomEvent('crypt:return-home')));

        this.input.keyboard.once(Phaser.Input.Keyboard.Events.KEY_DOWN + 'ESC', () => window.dispatchEvent(new CustomEvent('crypt:return-home')));
    }
}
