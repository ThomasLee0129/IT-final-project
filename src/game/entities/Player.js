import * as Phaser from 'phaser';
import { PLAYER_ATTACK_COOLDOWN, PLAYER_ATTACK_RANGE, PLAYER_SPEED, WORLD_SCALE } from '../config/gameConstants';

export class Player extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'priest_idle_1');
        scene.add.existing(this); scene.physics.add.existing(this);
        this.setScale(WORLD_SCALE).setDepth(5).setCollideWorldBounds(true);
        this.body.setSize(10, 12).setOffset(3, 2);
        this.state = { hp: 100, maxHp: 100, xp: 0, level: 1, speed: PLAYER_SPEED, attackCooldown: 0 };
        this.facing = 1;
        this.attackBox = scene.add.rectangle(x, y, 56, 28, 0xffffff).setVisible(false).setDepth(6);
    }

    updateMovement (command)
    {
        const vector = new Phaser.Math.Vector2(command.x, command.y);
        if (vector.lengthSq() > 0) vector.normalize();
        this.setVelocity(vector.x * this.state.speed, vector.y * this.state.speed);
        if (command.x !== 0) { this.facing = command.x < 0 ? -1 : 1; this.setFlipX(this.facing < 0); }
        this.play('priest-idle', true);
    }

    tryAttack (scene, time, onHit)
    {
        if (time <= this.state.attackCooldown) return false;
        this.state.attackCooldown = time + PLAYER_ATTACK_COOLDOWN;
        // 暫時使用白色方框表示攻擊，之後可以替換成真正的武器動畫。
        // Rectangle 沒有 setFlipX；攻擊方向由方框在玩家左右的位置表示。
        this.attackBox
            .setPosition(this.x + this.facing * 38, this.y)
            .setVisible(true);
        scene.time.delayedCall(110, () => this.attackBox.setVisible(false));
        onHit(this.x + this.facing * 38, this.y, PLAYER_ATTACK_RANGE);
        return true;
    }

    addExperience ()
    {
        this.state.xp++;
        if (this.state.xp >= 3 + this.state.level)
        {
            this.state.level++; this.state.xp = 0; this.state.maxHp += 15; this.state.hp = this.state.maxHp; this.state.speed += 12;
            return true;
        }
        return false;
    }
}
