/**
 * 设置场景 - 专业玻璃态设计
 */

import Switch from '../ui/Switch'
import Slider from '../ui/Slider'
import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class SettingsScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 保存来源场景（用于返回）
        this.fromScene = params.from || 'menu';
        this.gameParams = params.gameParams || null;

        // 计算布局
        this.calculateLayout();

        // 创建UI组件
        this.createUI();

        // 加载资源
        this.loadAssets();
    }

    loadAssets() {
        this.assets = {
            background: wx.createImage()
        };
        this.assets.background.src = 'assets/images/background.png';
    }

    isReady() {
        return this.assets && this.assets.background && this.assets.background.complete;
    }

    calculateLayout() {
        // 安全区域
        const safeLeft = 70;
        const safeRight = 70;
        const safeTop = 20;
        const safeBottom = 20;

        this.panelX = safeLeft;
        this.panelY = safeTop;
        this.panelW = this.screenWidth - safeLeft - safeRight;
        this.panelH = this.screenHeight - safeTop - safeBottom;
        this.panelPadding = 15;

        // 返回按钮
        this.backBtn = {
            x: this.panelX + this.panelW - 150,
            y: this.panelY + 10,
            w: 80,
            h: 28
        };

        // 设置卡片区域（居中）
        this.cardW = 340;
        this.cardH = 200;
        this.cardX = this.panelX + (this.panelW - this.cardW) / 2;
        this.cardY = this.panelY + (this.panelH - this.cardH) / 2;
    }

    createUI() {
        const audioManager = this.main.audioManager;
        const itemX = this.cardX + this.cardW - 80;
        const startY = this.cardY + 45;

        // 音乐开关
        this.musicSwitch = new Switch({
            x: itemX,
            y: startY,
            value: audioManager.musicEnabled,
            activeColor: '#3B82F6',
            onChange: (value) => {
                audioManager.toggleMusic(value);
            }
        });

        // 音效开关
        this.soundSwitch = new Switch({
            x: itemX,
            y: startY + 55,
            value: audioManager.soundEnabled,
            activeColor: '#EC4899',
            onChange: (value) => {
                audioManager.toggleSound(value);
            }
        });

        // 音量滑动条
        this.volumeSlider = new Slider({
            x: this.cardX + 30,
            y: startY + 125,
            width: this.cardW - 60,
            value: audioManager.volume * 100,
            onChange: (value) => {
                audioManager.setVolume(value / 100);
            }
        });
    }

    // 绘制圆角矩形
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

    // 绘制基于背景图的面板
    drawGlassPanel(ctx, x, y, w, h, radius = 16) {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, radius);
        ctx.clip();

        if (this.assets && this.assets.background && this.assets.background.complete) {
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fill();
        } else {
            ctx.fillStyle = 'rgba(60, 50, 90, 0.5)';
            ctx.fill();
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
    }

    renderBackgroundBlobs(ctx) {
        this.drawBlob(ctx, -this.screenWidth * 0.1, this.screenHeight * 0.5, this.screenWidth * 0.4, 'rgba(27, 101, 221, 0.15)');
        this.drawBlob(ctx, this.screenWidth * 0.7, -this.screenHeight * 0.1, this.screenWidth * 0.4, 'rgba(202, 28, 115, 0.15)');
        this.drawBlob(ctx, this.screenWidth * 0.5, this.screenHeight * 0.3, this.screenWidth * 0.3, 'rgba(116, 76, 209, 0.08)');
    }

    drawBlob(ctx, x, y, size, color) {
        ctx.save();
        const gradient = ctx.createRadialGradient(x + size / 2, y + size / 2, 0, x + size / 2, y + size / 2, size / 2);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    render(ctx) {
        // --- 核心优化：确保每一帧都有底色铺垫 ---
        ctx.fillStyle = '#f3e5ab';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 1. 绘制高清房间背景
        if (this.assets && this.assets.background && this.assets.background.complete) {
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);
        } else {
            ctx.fillStyle = '#f3e5ab';
            ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);
        }

        // 背景光晕
        this.renderBackgroundBlobs(ctx);

        // 主面板
        this.drawGlassPanel(ctx, this.panelX, this.panelY, this.panelW, this.panelH, 16);

        // 标题
        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('音效设置', this.panelX + this.panelPadding, this.panelY + 25);

        // 返回按钮
        this.renderBackButton(ctx);

        // 设置卡片
        this.renderSettingsCard(ctx);
    }

    renderBackButton(ctx) {
        const btn = this.backBtn;
        ctx.save();
        this.roundRect(ctx, btn.x, btn.y, btn.w, btn.h, btn.h / 2);
        ctx.fillStyle = 'rgba(80, 70, 110, 0.6)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('← 返回', btn.x + btn.w / 2, btn.y + btn.h / 2);
        ctx.restore();
    }

    renderSettingsCard(ctx) {
        // 卡片背景 (不再使用深色填充，只保留轻微边框)
        ctx.save();
        this.roundRect(ctx, this.cardX, this.cardY, this.cardW, this.cardH, 16);
        // ctx.fillStyle = 'rgba(40, 30, 60, 0.4)'; // 移除了黑色背景
        // ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        const startY = this.cardY + 45;
        const labelX = this.cardX + 30;

        // ===== 背景音乐项 =====
        this.renderSettingItem(ctx, labelX, startY, '🎵', '背景音乐', '播放游戏背景音乐');

        // 分隔线
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.cardX + 20, startY + 35);
        ctx.lineTo(this.cardX + this.cardW - 20, startY + 35);
        ctx.stroke();

        // ===== 游戏音效项 =====
        this.renderSettingItem(ctx, labelX, startY + 55, '🔔', '游戏音效', '播放操作反馈音效');

        // 分隔线
        ctx.beginPath();
        ctx.moveTo(this.cardX + 20, startY + 90);
        ctx.lineTo(this.cardX + this.cardW - 20, startY + 90);
        ctx.stroke();

        // ===== 音量控制 =====
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔊 音量', labelX, startY + 110);

        // 音量百分比
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#A855F7';
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(this.volumeSlider.value)}%`, this.cardX + this.cardW - 30, startY + 110);

        // 绘制UI组件
        this.musicSwitch.render(ctx);
        this.soundSwitch.render(ctx);
        this.volumeSlider.render(ctx);
    }

    renderSettingItem(ctx, x, y, icon, title, subtitle) {
        // 图标和标题
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${icon} ${title}`, x, y);

        // 副标题
        ctx.font = '11px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fillText(subtitle, x + 25, y + 18);
    }

    update() { }

    onTouchStart(e) {
        const touch = e.touches[0];
        const x = touch.clientX;
        const y = touch.clientY;

        // 返回按钮
        const btn = this.backBtn;
        if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
            // 根据来源场景返回
            if (this.fromScene === 'game') {
                // 返回游戏场景的暂停菜单
                this.main.sceneManager.switchTo('game', this.gameParams);
            } else {
                // 返回主菜单
                this.main.sceneManager.switchTo('menu');
            }
            return;
        }

        // UI组件
        this.musicSwitch.handleTouch(x, y);
        this.soundSwitch.handleTouch(x, y);
        this.volumeSlider.handleTouchStart(x, y);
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
