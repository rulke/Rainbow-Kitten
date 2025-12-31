/**
 * 主菜单场景
 */

import Button from '../ui/Button'
import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class MenuScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 创建按钮
        this.createButtons();

        // 播放背景音乐
        this.main.audioManager.playBgm();
    }

    createButtons() {
        const centerX = this.screenWidth / 2;
        const centerY = this.screenHeight / 2;
        const btnWidth = 160;
        const btnHeight = 45;
        const btnGap = 15;

        this.buttons = [];

        // 关卡模式按钮
        this.buttons.push(new Button({
            x: centerX - btnWidth - 20,
            y: centerY + 20,
            width: btnWidth,
            height: btnHeight,
            text: '关卡模式',
            bgColor: 'rgba(16, 185, 129, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('levels');
            }
        }));

        // 无尽模式按钮
        this.buttons.push(new Button({
            x: centerX + 20,
            y: centerY + 20,
            width: btnWidth,
            height: btnHeight,
            text: '无尽模式',
            bgColor: 'rgba(139, 92, 246, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('game', { isEndless: true });
            }
        }));

        // 游戏说明按钮
        this.buttons.push(new Button({
            x: centerX - btnWidth - 20,
            y: centerY + btnHeight + 35,
            width: btnWidth,
            height: btnHeight,
            text: '游戏说明',
            bgColor: 'rgba(59, 130, 246, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('instructions');
            }
        }));

        // 设置按钮
        this.buttons.push(new Button({
            x: centerX + 20,
            y: centerY + btnHeight + 35,
            width: btnWidth,
            height: btnHeight,
            text: '设置',
            bgColor: 'rgba(107, 114, 128, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('settings');
            }
        }));
    }

    render(ctx) {
        // 绘制渐变背景
        const gradient = ctx.createLinearGradient(0, 0, this.screenWidth, this.screenHeight);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#4a1942');
        gradient.addColorStop(1, '#1a1a2e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 绘制标题
        this.renderTitle(ctx);

        // 绘制按钮
        this.buttons.forEach(btn => btn.render(ctx));
    }

    renderTitle(ctx) {
        const centerX = this.screenWidth / 2;
        const titleY = this.screenHeight / 2 - 60;

        // 彩虹标题
        const title = '彩色贪吃蛇';
        const colors = ['#FF6B6B', '#FFE66D', '#4ECDC4', '#45B7D1', '#96E6A1'];

        ctx.font = 'bold 48px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 计算总宽度
        let totalWidth = 0;
        for (let char of title) {
            totalWidth += ctx.measureText(char).width;
        }

        // 绘制每个字符
        let x = centerX - totalWidth / 2;
        for (let i = 0; i < title.length; i++) {
            ctx.fillStyle = colors[i % colors.length];
            ctx.fillText(title[i], x + ctx.measureText(title[i]).width / 2, titleY);
            x += ctx.measureText(title[i]).width;
        }

        // 绘制副标题
        ctx.font = '16px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillText('按顺序吃掉彩色小球，挑战你的反应极限！', centerX, titleY + 45);
    }

    update() { }

    onTouchStart(e) {
        const touch = e.touches[0];
        for (const btn of this.buttons) {
            if (btn.handleTouch(touch.clientX, touch.clientY)) {
                break;
            }
        }
    }

    onTouchMove(e) { }
    onTouchEnd(e) { }

    destroy() { }
}
