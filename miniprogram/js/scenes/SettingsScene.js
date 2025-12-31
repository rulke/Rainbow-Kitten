/**
 * 设置场景
 */

import Button from '../ui/Button'
import Switch from '../ui/Switch'
import Slider from '../ui/Slider'
import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class SettingsScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        this.createUI();
    }

    createUI() {
        const centerX = this.screenWidth / 2;
        const startY = this.screenHeight / 2 - 80;

        const audioManager = this.main.audioManager;

        // 音乐开关
        this.musicSwitch = new Switch({
            x: centerX + 60,
            y: startY,
            value: audioManager.musicEnabled,
            activeColor: '#3B82F6',
            onChange: (value) => {
                audioManager.toggleMusic(value);
            }
        });

        // 音效开关
        this.soundSwitch = new Switch({
            x: centerX + 60,
            y: startY + 50,
            value: audioManager.soundEnabled,
            activeColor: '#EC4899',
            onChange: (value) => {
                audioManager.toggleSound(value);
            }
        });

        // 音量滑动条
        this.volumeSlider = new Slider({
            x: centerX - 80,
            y: startY + 110,
            width: 180,
            value: audioManager.volume * 100,
            onChange: (value) => {
                audioManager.setVolume(value / 100);
            }
        });

        // 关闭按钮
        this.closeButton = new Button({
            x: centerX - 70,
            y: startY + 160,
            width: 140,
            height: 40,
            text: '关闭',
            bgColor: 'rgba(16, 185, 129, 0.8)',
            onClick: () => {
                this.main.sceneManager.switchTo('menu');
            }
        });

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
        ctx.fillText('⚙️ 设置', this.screenWidth / 2, 60);

        // 绘制设置面板背景
        const panelX = this.screenWidth / 2 - 150;
        const panelY = this.screenHeight / 2 - 100;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        this.roundRect(ctx, panelX, panelY, 300, 220, 16);
        ctx.fill();

        // 绘制标签
        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';

        const startY = this.screenHeight / 2 - 80;
        ctx.fillText('背景音乐', this.screenWidth / 2 - 80, startY + 18);
        ctx.fillText('游戏音效', this.screenWidth / 2 - 80, startY + 68);
        ctx.fillText(`音量 ${Math.round(this.volumeSlider.value)}%`, this.screenWidth / 2 - 80, startY + 100);

        // 绘制UI组件
        this.musicSwitch.render(ctx);
        this.soundSwitch.render(ctx);
        this.volumeSlider.render(ctx);
        this.closeButton.render(ctx);
        this.backButton.render(ctx);
    }

    roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    update() { }

    onTouchStart(e) {
        const touch = e.touches[0];

        this.musicSwitch.handleTouch(touch.clientX, touch.clientY);
        this.soundSwitch.handleTouch(touch.clientX, touch.clientY);
        this.volumeSlider.handleTouchStart(touch.clientX, touch.clientY);
        this.closeButton.handleTouch(touch.clientX, touch.clientY);
        this.backButton.handleTouch(touch.clientX, touch.clientY);
    }

    onTouchMove(e) {
        const touch = e.touches[0];
        this.volumeSlider.handleTouchMove(touch.clientX, touch.clientY);
    }

    onTouchEnd(e) {
        this.volumeSlider.handleTouchEnd();
    }

    destroy() { }
}
