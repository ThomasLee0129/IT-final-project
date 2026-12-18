import { Boot } from './scenes/Boot';
import { Game as MainGame } from './scenes/Game';
import { GameOver } from './scenes/GameOver';
import { MainMenu } from './scenes/MainMenu';
import { Preloader } from './scenes/Preloader';
import { GameHud } from './ui/GameHud';
import { PauseOverlay } from './scenes/PauseOverlay';
import { AUTO, Game, Scale } from 'phaser';
import { DISPLAY_CONFIG } from './config/gameConstants';

//  Game Config 的完整說明可以參考：
//  https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const config = {
    type: AUTO,
    width: DISPLAY_CONFIG.width,
    height: DISPLAY_CONFIG.height,
    parent: 'game-container',
    backgroundColor: '#120d1b',
    pixelArt: true,
    input: { activePointers: 2 },
    physics: { default: 'arcade', arcade: { gravity: { y: 0 }, debug: false } },
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH,
        width: DISPLAY_CONFIG.width,
        height: DISPLAY_CONFIG.height
    },
    scene: [
        Boot,
        Preloader,
        MainMenu,
        MainGame,
        GameHud,
        PauseOverlay,
        GameOver
    ]
};

const StartGame = (parent, initialGameData = {}) => {
    // preBoot 會在第一個 Scene 啟動前執行，避免首頁按鈕與 Preloader 之間產生競速。
    const game = new Game({
        ...config,
        parent,
        callbacks: {
            preBoot: (game) => game.registry.set('initialGameData', initialGameData)
        }
    });
    return game;

}

export default StartGame;
