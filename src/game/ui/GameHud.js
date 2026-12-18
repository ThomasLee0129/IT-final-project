import * as Phaser from 'phaser';
import { Scene } from 'phaser';
import { UI_CONFIG } from '../config/gameConstants';

// HUD 使用獨立 Scene，避免地圖攝影機縮放或捲動畫面時把狀態欄帶出畫面。
export class GameHud extends Scene
{
    constructor () { super('GameHud'); }

    init (data)
    {
        this.multiplayer = Boolean(data?.multiplayer);
        this.roomCode = data?.roomCode || '';
        this.floor = data?.floor || 1;
    }

    create ()
    {
        const { width } = this.scale;
        this.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
        this.container = this.add.container(0, 0).setDepth(20);
        this.container.add(this.add.rectangle(16, 16, width - 32, 68, 0x170f20, 0.94).setOrigin(0).setStrokeStyle(2, 0x76517c));
        this.status = this.add.text(32, 30, '', { fontFamily: UI_CONFIG.uiFontFamily, fontSize: UI_CONFIG.hudFontSize, resolution: UI_CONFIG.textResolution, color: '#f5e9d0' });
        this.container.add(this.status);
        this.roomLabel = this.add.text(width - 28, 30, '', { fontFamily: UI_CONFIG.uiFontFamily, fontSize: UI_CONFIG.hudSmallFontSize, resolution: UI_CONFIG.textResolution, color: '#c4a9c7' }).setOrigin(1, 0);
        this.container.add(this.roomLabel);
        this.container.add(this.add.text(32, 58, 'SPACE：攻擊   ESC：暫停', { fontFamily: UI_CONFIG.uiFontFamily, fontSize: UI_CONFIG.hudSmallFontSize, resolution: UI_CONFIG.textResolution, color: '#a58da9' }));
        this.teamStatus = this.add.text(32, 96, '', { fontFamily: UI_CONFIG.uiFontFamily, fontSize: UI_CONFIG.hudSmallFontSize, resolution: UI_CONFIG.textResolution, color: '#b6ffe8' }).setDepth(21);
        this.container.add(this.teamStatus);
        this.arrows = this.add.container(0, 0).setDepth(25);
        this.container.add(this.arrows);
        this.roomLabel.setText(`${this.multiplayer ? `ROOM ${this.roomCode}` : 'SOLO RUN'}  FLOOR ${this.floor}`);
    }

    updateStatus (player, enemies, floor, teammates = [])
    {
        if (!this.status || !player?.state) return;
        const state = player.state;
        this.status.setStyle({ fontSize: UI_CONFIG.hudFontSize, resolution: UI_CONFIG.textResolution, fontFamily: UI_CONFIG.uiFontFamily });
        this.status.setText(`HP ${Math.max(0, state.hp)}/${state.maxHp}   ATK ${state.attackPower}   LV ${state.level}   XP ${state.xp}   ENEMIES ${enemies.countActive(true)}   FLOOR ${floor}`);
        this.teamStatus.setText(this.multiplayer ? `隊友：${teammates.map((item) => `${item.name}${item.isDead ? '（死亡）' : '（存活）'}`).join('　') || '等待同步'}` : '');
        this.updateTeammateArrows(teammates);
    }

    updateTeammateArrows (teammates)
    {
        this.arrows.removeAll(true);
        const gameScene = this.scene.get('Game'); const camera = gameScene?.cameras.main;
        if (!camera) return;
        const width = this.scale.width, height = this.scale.height, margin = UI_CONFIG.teammateArrowMargin;
        for (const teammate of teammates)
        {
            if (!teammate.sprite?.active) continue;
            const x = camera.worldToScreenX?.(teammate.sprite.x) ?? teammate.sprite.x - camera.scrollX;
            const y = camera.worldToScreenY?.(teammate.sprite.y) ?? teammate.sprite.y - camera.scrollY;
            if (x >= margin && x <= width - margin && y >= margin && y <= height - margin) continue;
            const center = new Phaser.Math.Vector2(width / 2, height / 2); const point = new Phaser.Math.Vector2(x, y); const direction = point.subtract(center).normalize();
            const edge = new Phaser.Math.Vector2(Phaser.Math.Clamp(center.x + direction.x * (width / 2 - margin), margin, width - margin), Phaser.Math.Clamp(center.y + direction.y * (height / 2 - margin), margin, height - margin));
            const arrow = this.add.text(edge.x, edge.y, '➤', { fontFamily: UI_CONFIG.uiFontFamily, fontSize: 24, resolution: UI_CONFIG.textResolution, color: '#' + teammate.color.toString(16).padStart(6, '0'), stroke: '#120d1b', strokeThickness: 4 }).setOrigin(0.5).setRotation(direction.angle()).setDepth(26);
            this.arrows.add(arrow);
        }
    }

    // 顯示一次性的遊戲提示，保留給未來多人同步事件使用。
    showMessage (scene, message)
    {
        if (this.message) this.message.destroy();
        this.message = this.add.text(this.scale.width / 2, 128, message, { fontFamily: UI_CONFIG.uiFontFamily, fontSize: 20, resolution: UI_CONFIG.textResolution, color: '#f3c872', stroke: '#21152a', strokeThickness: 5 }).setOrigin(0.5).setDepth(25);
        scene.time.delayedCall(1400, () => this.message?.destroy());
    }
}
