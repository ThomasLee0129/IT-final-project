import * as Phaser from 'phaser';
import { ENEMY_ATTACK_COOLDOWN, ENEMY_ATTACK_RANGE, ENEMY_SPEED } from '../config/gameConstants';

// Enemy_Animations_Set 的 JSON 只有動畫影格資料，沒有提供物理碰撞箱。
// 因此下面的 body 尺寸是遊戲中刻意設定的碰撞範圍。
export class Enemy extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y, floor)
    {
        super(scene, x, y, 'skeleton1_idle');
        scene.add.existing(this); scene.physics.add.existing(this);
        this.setScale(2).setDepth(4).setCollideWorldBounds(true);
        this.body.setSize(20, 24).setOffset(6, 5);
        this.hp = 2 + floor; this.state = 'idle'; this.attackCooldown = 0; this.play('skeleton1-idle');
    }

    updateAI (scene, player, time, onDamage)
    {
        if (!this.active || this.state === 'death' || this.state === 'take_damage') return;
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
        if (distance < ENEMY_ATTACK_RANGE)
        {
            this.setVelocity(0, 0);
            if (time > this.attackCooldown)
            {
                this.attackCooldown = time + ENEMY_ATTACK_COOLDOWN; this.changeState(scene, 'attack');
                scene.time.delayedCall(300, () => { if (this.active && Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y) < ENEMY_ATTACK_RANGE + 8) onDamage(6); });
            }
        }
        else { this.changeState(scene, 'movement'); scene.physics.moveToObject(this, player, ENEMY_SPEED); }
    }

    receiveAttack (scene)
    {
        this.hp--;
        if (this.hp <= 0) { this.body.enable = false; this.changeState(scene, 'death'); }
        else this.changeState(scene, 'take_damage');
    }

    changeState (scene, nextState)
    {
        if (!this.active || this.state === nextState) return;
        this.state = nextState; this.play(`skeleton1-${nextState}`, true);
        if (nextState === 'take_damage') this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.changeState(scene, 'idle'));
        if (nextState === 'death') this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.destroy());
    }
}
