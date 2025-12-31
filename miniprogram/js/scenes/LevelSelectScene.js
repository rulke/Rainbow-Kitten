/**
 * 关卡选择场景
 */

import Button from '../ui/Button'
import { screenWidth, screenHeight } from '../libs/weapp-adapter'
import { levelData } from '../game/constants'

export default class LevelSelectScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 获取已解锁关卡
        this.unlockedLevel = this.getUnlockedLevel();

        this.createButtons();
    }

    getUnlockedLevel() {
        try {
            const data = wx.getStorageSync('gameProgress');
            return data?.unlockedLevel || 1;
        } catch (e) {
            return 1;
        }
    }

    createButtons() {
        this.levelButtons = [];
        this.backButton = null;

        const cols = 3;
        const btnSize = 80;
        const gap = 20;
        const startX = (this.screenWidth - cols * btnSize - (cols - 1) * gap) / 2;
        const startY = this.screenHeight / 2 - 60;

        // 创建9个关卡按钮
        for (let i = 0; i < 9; i++) {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const level = levelData[i];
            const isUnlocked = i + 1 <= this.unlockedLevel;

            this.levelButtons.push(new Button({
                x: startX + col * (btnSize + gap),
                y: startY + row * (btnSize + gap),
                width: btnSize,
                height: btnSize,
                text: isUnlocked ? `${i + 1}\n${level.name}` : '🔒',
                fontSize: 14,
                bgColor: isUnlocked ?
                    `hsla(${i * 40}, 70%, 50%, 0.8)` :
                    'rgba(100, 100, 100, 0.5)',
                disabled: !isUnlocked,
                onClick: () => {
                    if (isUnlocked) {
                        this.main.sceneManager.switchTo('game', { levelId: i + 1 });
                    }
                }
            }));
        }

        // 返回按钮
        this.backButton = new Button({
            x: 20,
            y: 20,
            width: 80,
            height: 36,
            text: '← 返回',
            fontSize: 14,
            bgColor: 'rgba(107, 114, 128, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('menu');
            }
        });
    }

    render(ctx) {
        // 绘制背景
        const gradient = ctx.createLinearGradient(0, 0, this.screenWidth, this.screenHeight);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#4a1942');
        gradient.addColorStop(1, '#1a1a2e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 绘制标题
        ctx.font = 'bold 32px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.fillText('选择关卡', this.screenWidth / 2, 60);

        // 绘制关卡按钮
        this.levelButtons.forEach(btn => btn.render(ctx));

        // 绘制返回按钮
        this.backButton.render(ctx);
    }

    update() { }

    onTouchStart(e) {
        const touch = e.touches[0];

        if (this.backButton.handleTouch(touch.clientX, touch.clientY)) {
            return;
        }

        for (const btn of this.levelButtons) {
            if (btn.handleTouch(touch.clientX, touch.clientY)) {
                break;
            }
        }
    }

    onTouchMove(e) { }
    onTouchEnd(e) { }
    destroy() { }
}
