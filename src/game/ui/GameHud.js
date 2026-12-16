export class GameHud
{
    constructor (scene, multiplayer, roomCode, floor)
    {
        const { width } = scene.scale;
        this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(20);
        this.container.add(scene.add.rectangle(16, 16, width - 32, 56, 0x170f20, 0.92).setOrigin(0));
        this.status = scene.add.text(32, 30, '', { fontFamily: 'Press Start 2P', fontSize: 12, color: '#f5e9d0' }); this.container.add(this.status);
        this.container.add(scene.add.text(width - 28, 30, `${multiplayer ? `ROOM ${roomCode}` : 'SOLO RUN'}  FLOOR ${floor}`, { fontFamily: 'Press Start 2P', fontSize: 12, color: '#c4a9c7' }).setOrigin(1, 0));
        this.container.add(scene.add.text(32, 54, 'SPACE：攻擊   ESC：離開', { fontFamily: 'Press Start 2P', fontSize: 9, color: '#a58da9' }));
    }

    update (player, enemies, floor)
    {
        const state = player.state; this.status.setText(`HP ${Math.max(0, state.hp)}/${state.maxHp}   ATK ${state.attackPower}   SPD ${state.speed}   LV ${state.level}   XP ${state.xp}   ENEMIES ${enemies.countActive(true)}   FLOOR ${floor}`);
    }

    showMessage (scene, message)
    {
        if (this.message) this.message.destroy();
        this.message = scene.add.text(scene.scale.width / 2, 112, message, { fontFamily: 'Press Start 2P', fontSize: 18, color: '#f3c872', stroke: '#21152a', strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0).setDepth(25);
        scene.time.delayedCall(1400, () => this.message?.destroy());
    }
}
