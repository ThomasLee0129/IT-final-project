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
        this.add.text(width / 2, height / 2, 'GAME OVER', {
            fontFamily: 'Press Start 2P', fontSize: 42, color: '#ffffff',
            stroke: '#000000', strokeThickness: 8,
            align: 'center'
        }).setOrigin(0.5);

        this.input.once('pointerdown', () => {

            this.scene.start('MainMenu');

        });
    }
}
