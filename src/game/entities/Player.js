import * as Phaser from 'phaser';
import { PLAYER_ATTACK_RANGE, WORLD_SCALE, TILE_SIZE, TELEPORT_DISTANCE, TELEPORT_COOLDOWN } from '../config/gameConstants';
import { CLASS_STATS } from '../config/characterStats';

export class Player extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y, classId = 'priest1', persistentState = null)
    {
        const classStats = CLASS_STATS[classId] || CLASS_STATS.priest1;
        super(scene, x, y, `${classId}_idle_1`);
        scene.add.existing(this); scene.physics.add.existing(this);
        this.setScale(WORLD_SCALE).setDepth(5).setCollideWorldBounds(true);
        this.body.setSize(10, 12).setOffset(3, 2);
        this.classId = classId; this.classStats = classStats;
        this.state = {
            hp: classStats.maxHp,
            maxHp: classStats.maxHp,
            xp: 0,
            level: 1,
            speed: 150,
            attackPower: classStats.attackPower,
            attackCooldown: 0,
            charging: false,
            ...(persistentState || {})
        };
        this.state.hp = Phaser.Math.Clamp(this.state.hp, 0, this.state.maxHp);
        this.state.attackCooldown = 0;
        this.state.charging = false;
        this.aim = new Phaser.Math.Vector2(1, 0);
        this.attackBox = scene.add.rectangle(x, y, 56, 28, 0xffffff).setVisible(false).setDepth(6);
        this.meter = scene.add.graphics().setDepth(7);
    }

    updateMovement (command)
    {
        const vector = new Phaser.Math.Vector2(command.x, command.y); if (vector.lengthSq() > 0) vector.normalize();
        this.setVelocity(vector.x * this.state.speed, vector.y * this.state.speed);
        if (command.aim?.lengthSq() > 0) this.aim.copy(command.aim).normalize();
        // 素材以面向右方為基準，向左瞄準時只翻轉視覺，不改變物理座標。
        if (Math.abs(this.aim.x) > 0.01) this.setFlipX(this.aim.x < 0);
        this.play(`${this.classId}-idle`, true);
    }

    tryAttack (scene, time, command, onHit)
    {
        if (command.aim?.lengthSq() > 0) this.aim.copy(command.aim).normalize();
        if (this.classId === 'priest2')
        {
            if (command.attack && !this.state.charging) { this.state.charging = true; this.state.chargeStarted = time; }
            if (command.attackReleased && this.state.charging)
            {
                const charge = time - this.state.chargeStarted; this.state.charging = false;
                if (charge < this.classStats.chargeMs) return false;
                onHit('arrow', this.x, this.y, this.aim.clone(), this.state.attackPower); return true;
            }
            return false;
        }
        if (!command.attackPressed || time <= this.state.attackCooldown) return false;
        this.state.attackCooldown = time + this.classStats.cooldownMs;
        if (this.classId === 'priest1') onHit('orb', this.x, this.y, this.aim.clone(), this.state.attackPower);
        else { this.attackBox.setPosition(this.x + this.aim.x * 38, this.y + this.aim.y * 38).setRotation(this.aim.angle()).setVisible(true); scene.time.delayedCall(130, () => this.attackBox.setVisible(false)); onHit('sword', this.x + this.aim.x * 38, this.y + this.aim.y * 38, this.aim.clone(), this.state.attackPower); }
        return true;
    }

    // 瞬移只接受一個已正規化方向，讓鍵盤、滑鼠與觸控可以共用同一套資料。
    tryTeleport (scene, time, direction)
    {
        if (time < (this.state.teleportCooldown || 0) || !direction?.lengthSq()) return false;
        const vector = direction.clone().normalize();
        const step = TELEPORT_DISTANCE / 3;
        for (let distance = TELEPORT_DISTANCE; distance >= step; distance -= step)
        {
            const x = this.x + vector.x * distance, y = this.y + vector.y * distance;
            const tileX = Math.floor(x / (TILE_SIZE * WORLD_SCALE)), tileY = Math.floor(y / (TILE_SIZE * WORLD_SCALE));
            if (scene.mapData.walkable[tileY]?.[tileX]) { this.body.reset(x, y); this.state.teleportCooldown = time + TELEPORT_COOLDOWN; return true; }
        }
        return false;
    }

    updateMeter (time)
    {
        this.meter.clear(); let ratio = 0;
        if (this.classId === 'priest2' && this.state.charging) ratio = Phaser.Math.Clamp((time - this.state.chargeStarted) / this.classStats.chargeMs, 0, 1);
        if (this.classId !== 'priest2') ratio = Phaser.Math.Clamp(1 - (this.state.attackCooldown - time) / this.classStats.cooldownMs, 0, 1);
        this.meter.fillStyle(0x24131b, 0.9).fillRect(this.x - 20, this.y - 39, 40, 5); this.meter.fillStyle(this.classId === 'priest2' ? 0x70b7ff : 0xf3c872, 1).fillRect(this.x - 19, this.y - 38, 38 * ratio, 3);
    }

    addExperience ()
    {
        this.state.xp++;
        if (this.state.xp >= 3 + this.state.level) { this.state.level++; this.state.xp = 0; this.state.maxHp += 15; this.state.hp = this.state.maxHp; this.state.speed += 12; this.state.attackPower += 1; return true; }
        return false;
    }

    // 只保存可跨樓層的成長資料，避免把 Phaser 物件或計時器帶進下一個 Scene。
    getPersistentState (revive = false)
    {
        return {
            hp: revive ? this.state.maxHp : this.state.hp,
            maxHp: this.state.maxHp,
            xp: this.state.xp,
            level: this.state.level,
            speed: this.state.speed,
            attackPower: this.state.attackPower,
            dead: revive ? false : Boolean(this.state.dead)
        };
    }

    destroy (fromScene) { this.meter?.destroy(); this.attackBox?.destroy(); super.destroy(fromScene); }
}
