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
        this.touchPadScheduled = false;
        this.createTouchPad(scene);
    }

    getCommand ()
    {
        const x = Number(this.keys.RIGHT.isDown || this.keys.D.isDown) - Number(this.keys.LEFT.isDown || this.keys.A.isDown);
        const y = Number(this.keys.DOWN.isDown || this.keys.S.isDown) - Number(this.keys.UP.isDown || this.keys.W.isDown);
        const attack = this.keys.SPACE.isDown || this.touch.attack || this.scene.input.activePointer.leftButtonDown();
        const teleport = this.keys.SHIFT.isDown || this.touch.teleport;
        const pointer = this.scene.input.activePointer;
        // worldX/worldY 在部分 Phaser 4 輸入情境會尚未更新，改用攝影機轉換後的指標座標。
        const cameraPoint = pointer.positionToCamera?.(this.scene.cameras.main);
        const pointerX = cameraPoint?.x ?? pointer.worldX ?? pointer.x;
        const pointerY = cameraPoint?.y ?? pointer.worldY ?? pointer.y;
        const aim = this.attackPointer != null
            ? this.touch.aim.clone()
            : new Phaser.Math.Vector2(pointerX - (this.scene.player?.x ?? 0), pointerY - (this.scene.player?.y ?? 0));
        if (this.movePointer != null && this.attackPointer == null && this.touch.move.lengthSq() > 0) aim.copy(this.touch.move);
        if (aim.lengthSq() === 0) aim.copy(this.touch.aim); else aim.normalize();
        const command = { x: x || this.touch.move.x, y: y || this.touch.move.y, attack, attackPressed: attack && !this.previousAttack, attackReleased: !attack && this.previousAttack, teleportPressed: teleport && !this.previousTeleport, aim };
        this.previousAttack = attack;
        this.previousTeleport = teleport;
        return command;
    }

    createTouchPad (scene)
    {
        // HUD 由 launch 非同步建立；若此時尚未啟動，下一個遊戲 tick 再建立控制器。
        if (!scene.scene.isActive('GameHud'))
        {
            if (this.touchPadScheduled) return;
            this.touchPadScheduled = true;
            scene.time.delayedCall(0, () => { this.touchPadScheduled = false; this.createTouchPad(scene); });
            return;
        }
        // 觸控介面放在 HUD Scene，避免被地圖攝影機放大、捲動或被世界物件遮住。
        const hudScene = scene.scene.get('GameHud');
        const inputScene = scene.scene.isActive('GameHud') ? hudScene : scene;
        const { width, height } = scene.scale;
        const ui = inputScene.add.container(0, 0).setScrollFactor(0).setDepth(1000).setVisible(true).setAlpha(1);
        this.touchUi = ui;
        this.touchUi.setVisible(true);
        const moveBase = inputScene.add.circle(92, height - 92, 58, 0x241a2c, 0.82).setStrokeStyle(3, 0xd4a8cd).setInteractive();
        const moveKnob = inputScene.add.circle(92, height - 92, 24, 0x76517c, 0.95);
        const attackBase = inputScene.add.circle(width - 170, height - 92, 58, 0x50375b, 0.82).setStrokeStyle(3, 0xf3c872).setInteractive();
        const attackKnob = inputScene.add.circle(width - 86, height - 92, 24, 0xf3c872, 0.95);
        attackKnob.setPosition(width - 170, height - 92);
        const teleportButton = inputScene.add.circle(width - 58, height - 190, 42, 0x43a6a3, 0.9).setStrokeStyle(3, 0xb6ffe8).setInteractive();
        ui.add([moveBase, moveKnob, attackBase, attackKnob, teleportButton, inputScene.add.text(92, height - 92, '移動', { fontSize: 13, color: '#fff4df' }).setOrigin(0.5), inputScene.add.text(width - 170, height - 92, '攻擊', { fontSize: 13, color: '#241a2c' }).setOrigin(0.5), inputScene.add.text(width - 58, height - 190, '瞬移', { fontSize: 12, color: '#102526' }).setOrigin(0.5)]);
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
        inputScene.input.on(Phaser.Input.Events.POINTER_UP, release);
        const resize = (gameSize) => {
            const nextWidth = gameSize.width, nextHeight = gameSize.height;
            moveBase.setPosition(92, nextHeight - 92); moveKnob.setPosition(92, nextHeight - 92);
            attackBase.setPosition(nextWidth - 170, nextHeight - 92); attackKnob.setPosition(nextWidth - 170, nextHeight - 92);
            teleportButton.setPosition(nextWidth - 58, nextHeight - 190);
            ui.getAt(5).setPosition(92, nextHeight - 92); ui.getAt(6).setPosition(nextWidth - 170, nextHeight - 92); ui.getAt(7).setPosition(nextWidth - 58, nextHeight - 190);
        };
        scene.scale.on(Phaser.Scale.Events.RESIZE, resize);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { inputScene.input.off(Phaser.Input.Events.POINTER_UP, release); scene.scale.off(Phaser.Scale.Events.RESIZE, resize); });
    }
}
