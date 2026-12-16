import * as Phaser from 'phaser';

// 鍵盤、滑鼠與觸控最後都產生同一份 command；未來多人只需同步這份資料。
export class PlayerInput
{
    constructor (scene)
    {
        this.scene = scene;
        this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE,SHIFT');
        this.touch = { move: new Phaser.Math.Vector2(), aim: new Phaser.Math.Vector2(1, 0), attack: false, teleport: false };
        this.previousAttack = false;
        this.previousTeleport = false;
        this.createTouchPad(scene);
    }

    getCommand ()
    {
        const x = Number(this.keys.RIGHT.isDown || this.keys.D.isDown) - Number(this.keys.LEFT.isDown || this.keys.A.isDown);
        const y = Number(this.keys.DOWN.isDown || this.keys.S.isDown) - Number(this.keys.UP.isDown || this.keys.W.isDown);
        const attack = this.keys.SPACE.isDown || this.touch.attack || this.scene.input.activePointer.leftButtonDown();
        const teleport = this.keys.SHIFT.isDown || this.touch.teleport;
        const pointer = this.scene.input.activePointer;
        const aim = this.attackPointer != null || this.movePointer != null
            ? this.touch.aim.clone()
            : new Phaser.Math.Vector2((pointer.worldX ?? 0) - (this.scene.player?.x ?? 0), (pointer.worldY ?? 0) - (this.scene.player?.y ?? 0));
        if (this.movePointer != null && this.attackPointer == null && this.touch.move.lengthSq() > 0) aim.copy(this.touch.move);
        if (aim.lengthSq() === 0) aim.copy(this.touch.aim); else aim.normalize();
        const command = { x: x || this.touch.move.x, y: y || this.touch.move.y, attack, attackPressed: attack && !this.previousAttack, attackReleased: !attack && this.previousAttack, teleportPressed: teleport && !this.previousTeleport, aim };
        this.previousAttack = attack;
        this.previousTeleport = teleport;
        return command;
    }

    createTouchPad (scene)
    {
        const { width, height } = scene.scale;
        const ui = scene.add.container(0, 0).setScrollFactor(0).setDepth(30);
        const moveBase = scene.add.circle(92, height - 92, 58, 0x241a2c, 0.82).setStrokeStyle(3, 0xd4a8cd).setInteractive();
        const moveKnob = scene.add.circle(92, height - 92, 24, 0x76517c, 0.95);
        const attackBase = scene.add.circle(width - 170, height - 92, 58, 0x50375b, 0.82).setStrokeStyle(3, 0xf3c872).setInteractive();
        const attackKnob = scene.add.circle(width - 86, height - 92, 24, 0xf3c872, 0.95);
        attackKnob.setPosition(width - 170, height - 92);
        const teleportButton = scene.add.circle(width - 58, height - 190, 42, 0x43a6a3, 0.9).setStrokeStyle(3, 0xb6ffe8).setInteractive();
        ui.add([moveBase, moveKnob, attackBase, attackKnob, teleportButton, scene.add.text(92, height - 92, '移動', { fontSize: 13, color: '#fff4df' }).setOrigin(0.5), scene.add.text(width - 170, height - 92, '攻擊', { fontSize: 13, color: '#241a2c' }).setOrigin(0.5), scene.add.text(width - 58, height - 190, '瞬移', { fontSize: 12, color: '#102526' }).setOrigin(0.5)]);
        const moveStick = (pointer, base, knob, value, aim = false) => {
            const v = new Phaser.Math.Vector2(pointer.x - base.x, pointer.y - base.y);
            if (v.length() > 48) v.setLength(48);
            knob.setPosition(base.x + v.x, base.y + v.y);
            if (v.lengthSq() > 36) { value.set(v.x / 48, v.y / 48); if (aim) value.normalize(); }
        };
        moveBase.on(Phaser.Input.Events.POINTER_DOWN, (p) => { this.movePointer = p.id; moveStick(p, moveBase, moveKnob, this.touch.move); });
        moveBase.on(Phaser.Input.Events.POINTER_MOVE, (p) => { if (this.movePointer === p.id) moveStick(p, moveBase, moveKnob, this.touch.move); });
        attackBase.on(Phaser.Input.Events.POINTER_DOWN, (p) => { this.attackPointer = p.id; this.touch.attack = true; moveStick(p, attackBase, attackKnob, this.touch.aim, true); });
        attackBase.on(Phaser.Input.Events.POINTER_MOVE, (p) => { if (this.attackPointer === p.id) moveStick(p, attackBase, attackKnob, this.touch.aim, true); });
        teleportButton.on(Phaser.Input.Events.POINTER_DOWN, () => { this.touch.teleport = true; });
        teleportButton.on(Phaser.Input.Events.POINTER_UP, () => { this.touch.teleport = false; });
        teleportButton.on(Phaser.Input.Events.POINTER_OUT, () => { this.touch.teleport = false; });
        const release = (p) => {
            if (this.movePointer === p.id) { this.movePointer = null; this.touch.move.set(0, 0); moveKnob.setPosition(moveBase.x, moveBase.y); }
            if (this.attackPointer === p.id) { this.attackPointer = null; this.touch.attack = false; attackKnob.setPosition(attackBase.x, attackBase.y); }
            this.touch.teleport = false;
        };
        scene.input.on(Phaser.Input.Events.POINTER_UP, release);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.input.off(Phaser.Input.Events.POINTER_UP, release));
    }
}
