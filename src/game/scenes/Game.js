import * as Phaser from 'phaser';
import { Scene } from 'phaser';
import { createGameAnimations } from '../systems/AnimationFactory';
import { buildDungeon } from '../systems/DungeonMapBuilder';
import { loadGameAssets } from '../config/assetPaths';
import { PlayerInput } from '../input/PlayerInput';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { GameHud } from '../ui/GameHud';
import { TILE_SIZE, WORLD_SCALE, ENEMY_COUNT_START, ENEMY_COUNT_PER_FLOOR } from '../config/gameConstants';
import { CAMERA_CONFIG } from '../config/gameConstants';
import { createRunSeed, createSeededRandom, deriveFloorSeed } from '../systems/SeededRandom';

// Game 是遊戲的整合層，負責把各個系統與角色串接起來。
// 素材、地圖、輸入、角色和 HUD 的細節放在各自的檔案中。
export class Game extends Scene
{
    constructor () { super('Game'); }

    init (data)
    {
        this.multiplayer = Boolean(data?.multiplayer); this.roomCode = data?.roomCode || ''; this.floor = data?.floor || 1; this.classId = data?.classId || 'priest1';
        // 單人新遊戲取得新 runSeed；多人未來由房間主機同步 runSeed。
        this.runSeed = data?.runSeed ?? createRunSeed();
        this.mapSeed = deriveFloorSeed(this.runSeed, this.floor);
    }

    preload () { loadGameAssets(this); }

    create ()
    {
        this.cameras.main.setBackgroundColor('#0d0911');
        this.cameras.main.setZoom(CAMERA_CONFIG.zoom);
        createGameAnimations(this);
        this.mapData = buildDungeon(this, { floor: this.floor, seed: this.mapSeed });
        this.createPlayer(); this.createEnemies();
        this.hud = new GameHud(this, this.multiplayer, this.roomCode, this.floor);
        this.inputController = new PlayerInput(this);
        this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'ESC', () => this.scene.start('MainMenu'));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.removeAllListeners());
    }

    createPlayer ()
    {
        const { spawnTile } = this.mapData;
        this.player = new Player(this, (spawnTile.x * TILE_SIZE + 8) * WORLD_SCALE, (spawnTile.y * TILE_SIZE + 8) * WORLD_SCALE, this.classId);
        this.physics.add.collider(this.player, this.mapData.layer);
        this.cameras.main.startFollow(this.player, true, CAMERA_CONFIG.followLerpX, CAMERA_CONFIG.followLerpY);
        const { exitTile } = this.mapData;
        this.exit = this.add.rectangle((exitTile.x * TILE_SIZE + 8) * WORLD_SCALE, (exitTile.y * TILE_SIZE + 8) * WORLD_SCALE, 22, 22, 0x43d9a3).setStrokeStyle(3, 0xb6ffe8).setDepth(3);
        this.add.text(this.exit.x, this.exit.y - 24, 'EXIT', { fontFamily: 'Press Start 2P', fontSize: 10, color: '#b6ffe8' }).setOrigin(0.5).setDepth(3);
    }

    createEnemies ()
    {
        this.enemies = this.physics.add.group(); this.gems = this.physics.add.group();
        let created = 0;
        const random = createSeededRandom(this.mapSeed ^ 0x9e3779b9);
        const enemyCount = ENEMY_COUNT_START + (this.floor - 1) * ENEMY_COUNT_PER_FLOOR;
        for (let attempt = 0; attempt < 500 && created < enemyCount; attempt++)
        {
            const x = 2 + Math.floor(random() * (this.mapData.mapWidth - 4));
            const y = 2 + Math.floor(random() * (this.mapData.mapHeight - 4));
            if (!this.mapData.walkable[y]?.[x]) continue;
            if (Phaser.Math.Distance.Between(x, y, this.mapData.spawnTile.x, this.mapData.spawnTile.y) < 8) continue;
            if (Phaser.Math.Distance.Between(x, y, this.mapData.exitTile.x, this.mapData.exitTile.y) < 4) continue;
            const variants = ['skeleton1', 'skeleton2', 'vampire'];
            const enemy = new Enemy(this, (x * TILE_SIZE + 8) * WORLD_SCALE, (y * TILE_SIZE + 8) * WORLD_SCALE, this.floor, variants[created % variants.length]);
            this.enemies.add(enemy); created++;
        }
        // 每層固定一隻 Boss，位置仍由同一個 floor seed 決定。
        for (let attempt = 0; attempt < 500; attempt++) {
            const x = 2 + Math.floor(random() * (this.mapData.mapWidth - 4)), y = 2 + Math.floor(random() * (this.mapData.mapHeight - 4));
            if (this.mapData.walkable[y]?.[x] && Phaser.Math.Distance.Between(x, y, this.mapData.spawnTile.x, this.mapData.spawnTile.y) > 10 && Phaser.Math.Distance.Between(x, y, this.mapData.exitTile.x, this.mapData.exitTile.y) > 5) { this.enemies.add(new Enemy(this, (x * TILE_SIZE + 8) * WORLD_SCALE, (y * TILE_SIZE + 8) * WORLD_SCALE, this.floor, 'vampire', true)); break; }
        }

        // 這是修正敵人穿牆的關鍵：所有敵人身體都要和
        // Dungeon_Tileset.json class/type 對應出的牆壁圖塊產生碰撞。
        this.physics.add.collider(this.enemies, this.mapData.layer);
        this.physics.add.overlap(this.player, this.enemies, () => this.damagePlayer(8));
        this.physics.add.overlap(this.player, this.gems, (player, gem) => { gem.destroy(); if (this.player.addExperience()) this.hud?.showMessage(this, `LEVEL UP! Lv.${this.player.state.level}`); });
    }

    damagePlayer (amount)
    {
        if (this.time.now <= (this.hitLock || 0)) return;
        this.player.state.hp -= amount; this.hitLock = this.time.now + 700; this.player.setTint(0xff6b79); this.time.delayedCall(140, () => this.player.clearTint());
    }

    attackEnemies (x, y, range, power, hitEnemies = null)
    {
        this.enemies.getChildren().forEach((enemy) => {
            if (enemy.active && enemy.hp > 0 && !enemy.dropped && (!hitEnemies || !hitEnemies.has(enemy)) && Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= range)
            {
                enemy.receiveAttack(this, power);
                hitEnemies?.add(enemy);
                if (enemy.hp <= 0 && !enemy.dropped) { enemy.dropped = true; this.dropExperience(enemy.x, enemy.y); }
            }
        });
    }

    fireAttack (type, x, y, direction, power)
    {
        if (type === 'sword') { this.attackEnemies(x, y, 92, power); return; }
        const distance = type === 'arrow' ? 260 : 210;
        const projectile = type === 'arrow' ? this.add.rectangle(x, y, 22, 4, 0xf3c872) : this.add.circle(x, y, 8, 0x70b7ff);
        projectile.setRotation(direction.angle()).setDepth(8); this.physics.add.existing(projectile); projectile.body.setAllowGravity(false);
        const targetX = x + direction.x * distance, targetY = y + direction.y * distance;
        const hitEnemies = new Set();
        this.tweens.add({
            targets: projectile, x: targetX, y: targetY, duration: type === 'arrow' ? 300 : 420,
            onUpdate: () => this.attackEnemies(projectile.x, projectile.y, type === 'arrow' ? 18 : 14, power, hitEnemies),
            onComplete: () => { this.attackEnemies(projectile.x, projectile.y, type === 'arrow' ? 22 : 18, power, hitEnemies); projectile.destroy(); }
        });
    }

    dropExperience (x, y)
    {
        const gem = this.gems.create(x, y, 'priest1_idle_1').setScale(0.8).setTint(0x60e8c1); gem.body.setCircle(8);
    }

    update (time)
    {
        if (!this.player) return;
        const command = this.inputController.getCommand();
        this.player.updateMovement(command);
        if (command.teleportPressed) this.player.tryTeleport(this, time, command.aim);
        if (command.attack || command.attackReleased) this.player.tryAttack(this, time, command, (type, x, y, direction, power) => this.fireAttack(type, x, y, direction, power));
        this.player.updateMeter(time);
        this.enemies.getChildren().forEach((enemy) => enemy.updateAI(this, this.player, time, (amount) => this.damagePlayer(amount)));
        this.hud.update(this.player, this.enemies, this.floor);
        if (this.player.state.hp <= 0) { this.scene.start('GameOver'); return; }

        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 30 && this.enemies.countActive(true) === 0)
        {
            this.hud.showMessage(this, '出口開啟！前往下一層…');
            this.time.delayedCall(900, () => this.scene.restart({ multiplayer: this.multiplayer, roomCode: this.roomCode, classId: this.classId, floor: this.floor + 1, runSeed: this.runSeed }));
        }
    }
}
