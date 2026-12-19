import * as Phaser from 'phaser';
import { Scene } from 'phaser';
import { createGameAnimations } from '../systems/AnimationFactory';
import { buildDungeon } from '../systems/DungeonMapBuilder';
import { SoundSystem } from '../systems/SoundSystem';
import { loadGameAssets } from '../config/assetPaths';
import { PlayerInput } from '../input/PlayerInput';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { GameHud } from '../ui/GameHud';
import { TILE_SIZE, WORLD_SCALE, ENEMY_COUNT_START, ENEMY_COUNT_PER_FLOOR } from '../config/gameConstants';
import { CAMERA_CONFIG } from '../config/gameConstants';
import { createRunSeed, createSeededRandom, deriveFloorSeed } from '../systems/SeededRandom';
import { getBiomeForFloor } from '../config/contentDefinitions';
import { PLAYER_COLORS, UI_CONFIG } from '../config/gameConstants';

// Game 是遊戲的整合層，負責把各個系統與角色串接起來。
// 素材、地圖、輸入、角色和 HUD 的細節放在各自的檔案中。
export class Game extends Scene
{
    constructor () { super('Game'); }

    init (data)
    {
        this.multiplayer = Boolean(data?.multiplayer); this.roomCode = data?.roomCode || ''; this.floor = data?.floor || 1; this.classId = data?.classId || 'priest1';
        this.roomClient = data?.roomClient || null; this.localPlayerId = data?.playerId || this.roomClient?.roomState?.playerId || '';
        this.players = data?.players || this.roomClient?.roomState?.players || [];
        this.runState = data?.runState || null;
        this.enemyAuthority = !this.multiplayer || this.localPlayerId === this.players[0]?.id;
        this.transitioning = false;
        this.paused = false;
        // 單人新遊戲取得新 runSeed；多人未來由房間主機同步 runSeed。
        this.runSeed = data?.runSeed ?? createRunSeed();
        this.mapSeed = deriveFloorSeed(this.runSeed, this.floor);
    }

    preload () { loadGameAssets(this); }

    create ()
    {
        this.cameras.main.setBackgroundColor('#0d0911');
        this.cameras.main.setZoom(CAMERA_CONFIG.zoom);
        this.soundSystem = new SoundSystem(this);
        this.floorClearTriggered = false;
        createGameAnimations(this);
        this.biome = getBiomeForFloor(this.floor);
        this.mapData = buildDungeon(this, { floor: this.floor, seed: this.mapSeed, biome: this.biome });
        this.enemyRegistry = new Map(); this.pendingAttackEvents = []; this.receivedAttackEvents = new Set(); this.attackSequence = 0;
        this.pendingDamageEvents = []; this.receivedDamageEvents = new Set(); this.damageSequence = 0;
        this.createPlayer(); this.createEnemies();
        this.remotePlayers = new Map(); this.createRemotePlayers();
        this.scene.launch('GameHud', { multiplayer: this.multiplayer, roomCode: this.roomCode, floor: this.floor });
        this.hud = this.scene.get('GameHud');
        this.inputController = new PlayerInput(this);
        this.bindPauseInput();
        if (this.roomClient) this.roomClient.onWorld = (message) => this.applyWorldState(message);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { this.input.keyboard.removeAllListeners(); if (this.scene.isActive('GameHud')) this.scene.stop('GameHud'); });
    }

    createRemotePlayers ()
    {
        for (const info of this.players) if (info.id !== this.localPlayerId) this.addRemotePlayer(info);
    }

    addRemotePlayer (info)
    {
        const playerId = info.playerId || info.id;
        if (!playerId || playerId === this.localPlayerId || this.remotePlayers.has(playerId)) return;
        const color = PLAYER_COLORS[info.colorIndex ?? this.remotePlayers.size % PLAYER_COLORS.length];
        // 玩家外觀不套用隊伍顏色；隊伍顏色只放在暱稱與畫外箭頭。
        const sprite = this.add.sprite(this.player.x, this.player.y, `${info.classId || 'priest1'}_idle_1`).setScale(WORLD_SCALE).setDepth(5);
        const label = this.add.text(sprite.x, sprite.y - 30, info.name || '隊友', { fontFamily: 'Press Start 2P, monospace', fontSize: '9px', color: '#' + color.toString(16).padStart(6, '0'), stroke: '#120d1b', strokeThickness: 3 }).setOrigin(0.5).setDepth(12);
        this.remotePlayers.set(playerId, { ...info, playerId, sprite, label, color, target: new Phaser.Math.Vector2(sprite.x, sprite.y), isDead: false });
    }

    bindPauseInput ()
    {
        this.input.keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'ESC', (event) => {
            if (event.repeat || this.scene.isActive('PauseOverlay')) return;
            this.scene.pause();
            this.scene.launch('PauseOverlay');
        });
    }

    createPlayer ()
    {
        const { spawnTile } = this.mapData;
        this.player = new Player(this, (spawnTile.x * TILE_SIZE + 8) * WORLD_SCALE, (spawnTile.y * TILE_SIZE + 8) * WORLD_SCALE, this.classId, this.runState);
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
        const enemyCount = ENEMY_COUNT_START + (this.floor - 1) * ENEMY_COUNT_PER_FLOOR + (this.biome?.enemyCountBonus || 0);
        for (let attempt = 0; attempt < 500 && created < enemyCount; attempt++)
        {
            const x = 2 + Math.floor(random() * (this.mapData.mapWidth - 4));
            const y = 2 + Math.floor(random() * (this.mapData.mapHeight - 4));
            if (!this.mapData.walkable[y]?.[x]) continue;
            if (Phaser.Math.Distance.Between(x, y, this.mapData.spawnTile.x, this.mapData.spawnTile.y) < 8) continue;
            if (Phaser.Math.Distance.Between(x, y, this.mapData.exitTile.x, this.mapData.exitTile.y) < 4) continue;
            const variants = this.biome?.enemyVariants || ['skeleton1', 'skeleton2', 'vampire'];
            const enemy = new Enemy(this, (x * TILE_SIZE + 8) * WORLD_SCALE, (y * TILE_SIZE + 8) * WORLD_SCALE, this.floor, variants[created % variants.length]);
            enemy.networkId = `enemy-${created}`; this.enemies.add(enemy); this.enemyRegistry.set(enemy.networkId, enemy); created++;
        }
        // 每層固定一隻 Boss，位置仍由同一個 floor seed 決定。
        for (let attempt = 0; attempt < 500; attempt++) {
            const x = 2 + Math.floor(random() * (this.mapData.mapWidth - 4)), y = 2 + Math.floor(random() * (this.mapData.mapHeight - 4));
            if (this.mapData.walkable[y]?.[x] && Phaser.Math.Distance.Between(x, y, this.mapData.spawnTile.x, this.mapData.spawnTile.y) > 10 && Phaser.Math.Distance.Between(x, y, this.mapData.exitTile.x, this.mapData.exitTile.y) > 5) { const boss = new Enemy(this, (x * TILE_SIZE + 8) * WORLD_SCALE, (y * TILE_SIZE + 8) * WORLD_SCALE, this.floor, 'vampire', true); boss.networkId = 'boss'; this.enemies.add(boss); this.enemyRegistry.set(boss.networkId, boss); break; }
        }

        // 這是修正敵人穿牆的關鍵：所有敵人身體都要和
        // Dungeon_Tileset.json class/type 對應出的牆壁圖塊產生碰撞。
        this.physics.add.collider(this.enemies, this.mapData.layer);
        this.physics.add.overlap(this.player, this.gems, (player, gem) => { gem.destroy(); this.soundSystem?.play('pickupGem'); if (this.player.addExperience()) { this.soundSystem?.play('levelUp'); this.hud?.showMessage(this, `LEVEL UP! Lv.${this.player.state.level}`); } });
    }

    damagePlayer (amount)
    {
        if (this.time.now <= (this.hitLock || 0)) return;
        this.player.state.hp -= amount; this.hitLock = this.time.now + 700; this.player.setTint(0xff6b79); this.time.delayedCall(140, () => this.player.clearTint());
        this.soundSystem?.play('playerHurt');
    }

    damageTarget (target, amount)
    {
        if (target === this.player) { this.damagePlayer(amount); return; }
        if (!this.enemyAuthority || !target?.playerId) return;
        this.pendingDamageEvents.push({ id: `${this.localPlayerId}-damage-${++this.damageSequence}`, playerId: target.playerId, amount });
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

    fireAttack (type, x, y, direction, power, shouldBroadcast = true)
    {
        // 非權威端只播放攻擊效果，傷害由房主統一計算，避免兩端各自扣血造成不同步。
        const applyDamage = !this.multiplayer || this.enemyAuthority;
        if (shouldBroadcast && this.multiplayer) this.pendingAttackEvents.push({ id: `${this.localPlayerId}-${++this.attackSequence}`, type, x, y, direction: { x: direction.x, y: direction.y }, power });
        this.soundSystem?.playPlayerAttack(type, { volumeScale: shouldBroadcast ? 1 : 0.55 });
        if (type === 'sword')
        {
            const slash = this.add.rectangle(x + direction.x * 38, y + direction.y * 38, 64, 22, 0xf3c872, 0.45).setRotation(direction.angle()).setDepth(8);
            this.time.delayedCall(140, () => slash.destroy());
            if (applyDamage) this.attackEnemies(x, y, 92, power); return;
        }
        const distance = type === 'arrow' ? 260 : 210;
        const projectile = type === 'arrow' ? this.add.rectangle(x, y, 22, 4, 0xf3c872) : this.add.circle(x, y, 8, 0x70b7ff);
        projectile.setRotation(direction.angle()).setDepth(8); this.physics.add.existing(projectile); projectile.body.setAllowGravity(false);
        const targetX = x + direction.x * distance, targetY = y + direction.y * distance;
        const hitEnemies = new Set();
        this.tweens.add({
            targets: projectile, x: targetX, y: targetY, duration: type === 'arrow' ? 300 : 420,
            onUpdate: () => { if (applyDamage) this.attackEnemies(projectile.x, projectile.y, type === 'arrow' ? 18 : 14, power, hitEnemies); },
            onComplete: () => { if (applyDamage) this.attackEnemies(projectile.x, projectile.y, type === 'arrow' ? 22 : 18, power, hitEnemies); projectile.destroy(); }
        });
    }

    applyWorldState (message)
    {
        const syncedFloor = Math.max(...(message.players || []).map((item) => Number(item.floor) || this.floor), this.floor);
        if (syncedFloor > this.floor && !this.transitioning)
        {
            this.transitioning = true;
            this.scene.restart({ multiplayer: true, roomCode: this.roomCode, classId: this.classId, floor: syncedFloor, runSeed: this.runSeed, runState: this.player.getPersistentState(true), roomClient: this.roomClient, playerId: this.localPlayerId, players: this.players });
            return;
        }
        for (const info of message.players || [])
        {
            const playerId = info.playerId || info.id;
            if (playerId === this.localPlayerId) continue;
            this.addRemotePlayer(info);
            const remote = this.remotePlayers.get(playerId);
            if (!remote) continue;
            remote.name = info.name; remote.isDead = Boolean(info.isDead); remote.target.set(info.x ?? remote.target.x, info.y ?? remote.target.y);
            remote.sprite.setVisible(!remote.isDead).setAlpha(remote.isDead ? 0.35 : 1);
            remote.label.setText(`${remote.name}${remote.isDead ? '（已倒下）' : ''}`).setVisible(true);
        }
        for (const snapshot of message.enemies || []) this.applyEnemySnapshot(snapshot);
        for (const event of message.attackEvents || [])
        {
            if (!event.id || this.receivedAttackEvents.has(event.id) || event.id.startsWith(`${this.localPlayerId}-`)) continue;
            this.receivedAttackEvents.add(event.id);
            this.fireAttack(event.type, event.x, event.y, new Phaser.Math.Vector2(event.direction.x, event.direction.y), event.power, false);
        }
        for (const event of message.damageEvents || [])
        {
            if (!event.id || this.receivedDamageEvents.has(event.id) || event.playerId !== this.localPlayerId) continue;
            this.receivedDamageEvents.add(event.id);
            this.damagePlayer(event.amount);
        }
    }

    applyEnemySnapshot (snapshot)
    {
        const enemy = this.enemyRegistry.get(snapshot.id);
        if (!enemy) return;
        if (!snapshot.alive)
        {
            if (enemy.active)
            {
                const dropX = Number.isFinite(snapshot.x) ? snapshot.x : enemy.x;
                const dropY = Number.isFinite(snapshot.y) ? snapshot.y : enemy.y;
                this.soundSystem?.playEnemyEvent('death', enemy.variant, enemy.isBoss);
                enemy.hp = 0;
                if (!enemy.dropped)
                {
                    enemy.dropped = true;
                    this.dropExperience(dropX, dropY);
                }
                enemy.body.enable = false;
                enemy.destroy();
            }
            return;
        }
        if (!enemy.active) return;
        enemy.x = Phaser.Math.Linear(enemy.x, snapshot.x, UI_CONFIG.worldInterpolation); enemy.y = Phaser.Math.Linear(enemy.y, snapshot.y, UI_CONFIG.worldInterpolation);
        enemy.hp = snapshot.hp;
        enemy.updateHealthBar();
        if (snapshot.state && enemy.state !== snapshot.state) enemy.applyNetworkState(this, snapshot.state);
    }

    syncWorld (command)
    {
        if (!this.roomClient || this.time.now < (this.nextWorldSync || 0)) return;
        this.nextWorldSync = this.time.now + UI_CONFIG.worldSyncInterval;
        const enemies = this.enemyAuthority ? [...this.enemyRegistry.values()].map((enemy) => ({ id: enemy.networkId, x: enemy.x, y: enemy.y, hp: Math.max(0, enemy.hp), alive: Boolean(enemy.active && enemy.hp > 0), state: enemy.state })) : undefined;
        const attackEvents = this.pendingAttackEvents.splice(0);
        const damageEvents = this.pendingDamageEvents.splice(0);
        this.roomClient.updateWorld({ world: { x: this.player.x, y: this.player.y, aim: { x: this.player.aim.x, y: this.player.aim.y }, hp: this.player.state.hp, isDead: Boolean(this.player.state.dead), floor: this.floor, enemies, attackEvents, damageEvents, command: { x: command.x, y: command.y } } });
    }

    dropExperience (x, y)
    {
        const gem = this.gems.create(x, y, 'priest1_idle_1').setScale(0.8).setTint(0x60e8c1); gem.body.setCircle(8);
    }

    update (time)
    {
        if (!this.player) return;
        if (this.paused) return;
        const command = this.inputController.getCommand();
        if (!this.player.state.dead) this.player.updateMovement(command);
        if (command.teleportPressed && this.player.tryTeleport(this, time, command.aim)) this.soundSystem?.play('playerTeleport');
        if (!this.player.state.dead && (command.attack || command.attackReleased)) this.player.tryAttack(this, time, command, (type, x, y, direction, power) => this.fireAttack(type, x, y, direction, power));
        this.player.updateMeter(time);
        if (this.enemyAuthority)
        {
            const targets = [{ playerId: this.localPlayerId, sprite: this.player, isLocal: true }, ...this.remotePlayers.values()]
                .filter((target) => (!target.isLocal ? !target.isDead : !this.player.state.dead) && target.sprite?.active !== false)
                .sort((first, second) => Phaser.Math.Distance.Between(this.player.x, this.player.y, first.sprite.x, first.sprite.y) - Phaser.Math.Distance.Between(this.player.x, this.player.y, second.sprite.x, second.sprite.y));
            this.enemies.getChildren().forEach((enemy) => {
                const target = targets.reduce((nearest, candidate) => !nearest || Phaser.Math.Distance.Between(enemy.x, enemy.y, candidate.sprite.x, candidate.sprite.y) < Phaser.Math.Distance.Between(enemy.x, enemy.y, nearest.sprite.x, nearest.sprite.y) ? candidate : nearest, null);
                if (target) enemy.updateAI(this, target.sprite, time, (amount) => this.damageTarget(target.isLocal ? this.player : target, amount));
            });
        }
        for (const remote of this.remotePlayers.values()) { remote.sprite.x = Phaser.Math.Linear(remote.sprite.x, remote.target.x, UI_CONFIG.worldInterpolation); remote.sprite.y = Phaser.Math.Linear(remote.sprite.y, remote.target.y, UI_CONFIG.worldInterpolation); remote.label.setPosition(remote.sprite.x, remote.sprite.y - 30); }
        this.syncWorld(command);
        this.hud?.updateStatus(this.player, this.enemies, this.floor, [...this.remotePlayers.values()]);
        if (this.player.state.hp <= 0 && !this.player.state.dead) { this.player.state.dead = true; this.player.setAlpha(0.35); this.soundSystem?.play('playerDeath'); if (!this.multiplayer) { this.scene.start('GameOver', { multiplayer: false }); return; } this.hud?.showMessage(this, '你已倒下，等待隊友進入下一層復活'); }

        if (!this.floorClearTriggered && !this.player.state.dead && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exit.x, this.exit.y) < 30 && this.enemies.countActive(true) === 0)
        {
            this.floorClearTriggered = true;
            this.soundSystem?.play('floorClear');
            this.hud.showMessage(this, '出口開啟！前往下一層…');
            this.time.delayedCall(900, () => this.scene.restart({ multiplayer: this.multiplayer, roomCode: this.roomCode, classId: this.classId, floor: this.floor + 1, runSeed: this.runSeed, runState: this.player.getPersistentState(true), roomClient: this.roomClient, playerId: this.localPlayerId, players: this.players }));
        }
    }
}
