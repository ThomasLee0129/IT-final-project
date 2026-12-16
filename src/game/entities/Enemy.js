import * as Phaser from 'phaser';
import { ENEMY_ATTACK_RANGE, ENEMY_DETECTION_RANGE, BOSS_SCALE_MULTIPLIER, ENEMY_HP_GROWTH_PER_FLOOR } from '../config/gameConstants';
import { ENEMY_STATS } from '../config/characterStats';

export class Enemy extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y, floor, variant = 'skeleton1', isBoss = false)
    {
        const base = ENEMY_STATS[variant] || ENEMY_STATS.skeleton1;
        super(scene, x, y, `${variant}_idle`);
        scene.add.existing(this); scene.physics.add.existing(this);
        const growth = Math.pow(ENEMY_HP_GROWTH_PER_FLOOR, Math.max(0, floor - 1));
        this.variant = variant; this.isBoss = isBoss;
        this.stats = { ...base, maxHp: Math.round(base.maxHp * growth) * (isBoss ? 2 : 1), attackPower: base.attackPower * (isBoss ? 2 : 1) };
        const visualScale = base.scale * (isBoss ? BOSS_SCALE_MULTIPLIER : 1); this.setScale(visualScale).setDepth(isBoss ? 5 : 4).setCollideWorldBounds(true);
        const data = scene.cache.json.get(`${variant}_idle_data`); const object = data?.tiles?.[0]?.objectgroup?.objects?.[0] || { x: 7, y: 13, width: 15, height: 16 };
        this.body.setSize(object.width, object.height).setOffset(object.x, object.y);
        this.hp = this.stats.maxHp; this.dropped = false; this.state = 'idle'; this.attackCooldown = 0; this.play(`${variant}-idle`);
        this.healthBar = scene.add.graphics().setDepth(7); this.updateHealthBar();
    }

    updateAI (scene, player, time, onDamage)
    {
        if (!this.active || this.state === 'death' || this.state === 'take_damage' || this.state === 'attack') return;
        const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
        if (distance > ENEMY_DETECTION_RANGE) { this.setVelocity(0, 0); this.changeState(scene, 'idle'); this.updateHealthBar(); return; }
        if (distance < ENEMY_ATTACK_RANGE * (this.isBoss ? 1.35 : 1)) { this.setVelocity(0, 0); if (time > this.attackCooldown) { this.attackCooldown = time + this.stats.attackSpeed; this.changeState(scene, 'attack'); scene.time.delayedCall(300, () => { if (this.active && Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y) < ENEMY_ATTACK_RANGE + 8) onDamage(this.stats.attackPower); }); } }
        else { this.changeState(scene, 'movement'); scene.physics.moveToObject(this, player, this.stats.moveSpeed); }
        this.updateHealthBar();
    }

    receiveAttack (scene, damage = 1) { this.hp -= damage; this.updateHealthBar(); if (this.hp <= 0) { this.body.enable = false; this.changeState(scene, 'death'); } else this.changeState(scene, 'take_damage'); }
    changeState (scene, nextState)
    {
        if (!this.active || this.state === nextState) return;
        this.state = nextState; this.play(`${this.variant}-${nextState}`, true);
        if (nextState === 'attack' || nextState === 'take_damage') this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.changeState(scene, 'idle'));
        if (nextState === 'death') this.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => this.destroy());
    }
    updateHealthBar () { if (!this.healthBar) return; const ratio = Phaser.Math.Clamp(this.hp / this.stats.maxHp, 0, 1); const w = this.isBoss ? 58 : 38; this.healthBar.clear(); this.healthBar.fillStyle(0x24131b, 0.9).fillRect(this.x - w / 2, this.y - (this.isBoss ? 58 : 31), w, 5); this.healthBar.fillStyle(this.isBoss ? 0xffc857 : (ratio > 0.5 ? 0x63e68a : ratio > 0.25 ? 0xf3c872 : 0xf06472), 1).fillRect(this.x - w / 2 + 1, this.y - (this.isBoss ? 57 : 30), (w - 2) * ratio, 3); }
    destroy (fromScene) { this.healthBar?.destroy(); super.destroy(fromScene); }
}
