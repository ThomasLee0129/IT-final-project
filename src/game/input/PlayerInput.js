import * as Phaser from 'phaser';

// 將輸入和玩家角色分開，讓鍵盤、觸控和未來的手把都能產生相同的
// { x, y, attack } 指令格式。
export class PlayerInput
{
    constructor (scene)
    {
        this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE');
        this.touchKeys = {};
        this.createTouchButtons(scene);
    }

    getCommand ()
    {
        const left = this.keys.LEFT.isDown || this.keys.A.isDown || this.touchKeys.LEFT;
        const right = this.keys.RIGHT.isDown || this.keys.D.isDown || this.touchKeys.RIGHT;
        const up = this.keys.UP.isDown || this.keys.W.isDown || this.touchKeys.UP;
        const down = this.keys.DOWN.isDown || this.keys.S.isDown || this.touchKeys.DOWN;
        return {
            x: Number(Boolean(right)) - Number(Boolean(left)),
            y: Number(Boolean(down)) - Number(Boolean(up)),
            attack: this.keys.SPACE.isDown || this.touchKeys.SPACE
        };
    }

    createTouchButtons (scene)
    {
        const { width, height } = scene.scale;
        const touch = scene.add.container(0, 0).setScrollFactor(0).setDepth(30);
        const addButton = (x, y, label, key) => {
            const button = scene.add.circle(x, y, 28, 0x5e4569, 0.82).setStrokeStyle(2, 0xd4a8cd).setInteractive();
            button.on(Phaser.Input.Events.POINTER_DOWN, () => this.touchKeys[key] = true);
            button.on(Phaser.Input.Events.POINTER_UP, () => this.touchKeys[key] = false);
            button.on(Phaser.Input.Events.POINTER_OUT, () => this.touchKeys[key] = false);
            touch.add([button, scene.add.text(x, y, label, { fontFamily: 'monospace', fontSize: 18, color: '#fff4df' }).setOrigin(0.5)]);
        };
        addButton(72, height - 96, '◀', 'LEFT'); addButton(136, height - 96, '▶', 'RIGHT');
        addButton(104, height - 128, '▲', 'UP'); addButton(104, height - 64, '▼', 'DOWN');
        addButton(width - 76, height - 92, '⚔', 'SPACE');
    }
}
