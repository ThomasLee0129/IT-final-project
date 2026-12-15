import * as Phaser from 'phaser';
import { Scene } from 'phaser';
import { createGameAnimations } from '../systems/AnimationFactory';
import { buildDungeon } from '../systems/DungeonMapBuilder';
import { loadGameAssets } from '../config/assetPaths';
import { PlayerInput } from '../input/PlayerInput';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { GameHud } from '../ui/GameHud';
import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE, WORLD_SCALE } from '../config/gameConstants';

// Game 是遊戲的整合層，負責把各個系統與角色串接起來。
// 素材、地圖、輸入、角色和 HUD 的細節放在各自的檔案中。
export class Game extends Scene
{
    constructor () { super('Game'); }

    init (data)
    {
        this.multiplayer = Boolean(data?.multiplayer); this.roomCode = data?.roomCode || ''; this.floor = data?.floor || 1;
    }

    preload () { loadGameAssets(this); }

    create ()
    {
        this.cameras.main.setBackgroundColor('#0d0911');
        createGameAnimations(this);
        this.mapData = buildDungeon(this);
        this.createPlayer(); this.createEnemies();
        this.hud = new GameHud(this, this.multiplayer, this.roomCode);
        this.inputController = new PlayerInput(this);
        this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'ESC', () => this.scene.start('MainMenu'));
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.input.keyboard.removeAllListeners());
    }

    createPlayer ()
    {
        const { spawnTile } = this.mapData;
        this.player = new Player(this, (spawnTile.x * TILE_SIZE + 8) * WORLD_SCALE, (spawnTile.y * TILE_SIZE + 8) * WORLD_SCALE);
        this.physics.add.collider(this.player, this.mapData.layer);
        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
        const { exitTile } = this.mapData;
        this.exit = this.add.rectangle((exitTile.x * TILE_SIZE + 8) * WORLD_SCALE, (exitTile.y * TILE_SIZE + 8) * WORLD_SCALE, 22, 22, 0x43d9a3).setStrokeStyle(3, 0xb6ffe8).setDepth(3);
        this.add.text(this.exit.x, this.exit.y - 24, 'EXIT', { fontFamily: 'monospace', fontSize: 12, color: '#b6ffe8' }).setOrigin(0.5).setDepth(3);
    }

    createEnemies ()
    {
        this.enemies = this.physics.add.group(); this.gems = this.physics.add.group();
        let created = 0;
        for (let attempt = 0; attempt < 100 && created < 7; attempt++)
        {
            const x = Phaser.Math.Between(5, MAP_WIDTH - 5), y = Phaser.Math.Between(4, MAP_HEIGHT - 4);
            if (this.mapData.layer.getTileAt(x, y)?.index !== this.mapData.floorId) continue;
            const enemy = new Enemy(this, (x * TILE_SIZE + 8) * WORLD_SCALE, (y * TILE_SIZE + 8) * WORLD_SCALE, this.floor);
            this.enemies.add(enemy); created++;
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

    attackEnemies (x, y, range)
    {
        this.enemies.getChildren().forEach((enemy) => {
            if (enemy.active && Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y) <= range)
            {
                enemy.receiveAttack(this);
                if (!enemy.active || enemy.state === 'death') this.dropExperience(enemy.x, enemy.y);
            }
        });
    }

    dropExperience (x, y)
    {
        const gem = this.gems.create(x, y, 'priest_idle_1').setScale(0.8).setTint(0x60e8c1); gem.body.setCircle(8);
    }

    update (time)
    {
        if (!this.player) return;
        const command = this.inputController.getCommand();
        this.player.updateMovement(command);
        if (command.attack) this.player.tryAttack(this, time, (x, y, range) => this.attackEnemies(x, y, range));
        this.enemies.getChildren().forEach((enemy) => enemy.updateAI(this, this.player, time, (amount) => this.damagePlayer(amount)));
        this.hud.update(this.player, this.enemies);
        if (this.player.state.hp <= 0) { this.scene.start('GameOver'); return; }

        if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 30 && this.enemies.countActive(true) === 0)
        {
            this.hud.showMessage(this, '出口開啟！前往下一層…');
            this.time.delayedCall(900, () => this.scene.restart({ multiplayer: this.multiplayer, roomCode: this.roomCode, floor: this.floor + 1 }));
        }
    }
}
