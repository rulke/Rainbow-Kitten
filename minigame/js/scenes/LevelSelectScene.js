/**
 * 关卡选择场景 - 玻璃态卡片设计（支持滚动）
 */

import { screenWidth, screenHeight } from '../libs/weapp-adapter'
import { levelData, colorMap } from '../game/constants'

export default class LevelSelectScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 获取已解锁关卡
        this.unlockedLevel = this.getUnlockedLevel();

        // 滚动状态
        this.scrollY = 0;
        this.maxScrollY = 0;
        this.touchStartY = 0;
        this.touchStartScrollY = 0;
        this.isDragging = false;
        this.velocity = 0;

        // 计算布局
        this.calculateLayout();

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

    getUnlockedLevel() {
        try {
            const data = wx.getStorageSync('gameProgress');
            return data?.unlockedLevel || 1; // 默认只解锁第1关
        } catch (e) {
            return 1;
        }
    }

    calculateLayout() {
        // 安全区域 - 考虑左侧刘海和右侧微信退出按钮
        const safeLeft = 70;  // 左侧刘海区域
        const safeRight = 70; // 右侧微信退出按钮区域
        const safeTop = 20;
        const safeBottom = 20;

        // 主面板
        this.panelPadding = 12;
        this.panelX = safeLeft;
        this.panelY = safeTop;
        this.panelW = this.screenWidth - safeLeft - safeRight;
        this.panelH = this.screenHeight - safeTop - safeBottom;

        // 卡片网格
        this.cols = 3;
        this.cardGap = 8;
        this.gridStartY = 50;
        const availableW = this.panelW - this.panelPadding * 2;
        const availableH = this.panelH - this.gridStartY - this.panelPadding - 5;

        // 计算卡片尺寸确保9关卡在3x3网格中完全显示
        this.cardW = (availableW - (this.cols - 1) * this.cardGap) / this.cols;
        this.cardH = (availableH - 2 * this.cardGap) / 3; // 3行

        this.gridStartX = this.panelX + this.panelPadding;
        this.contentStartY = this.panelY + this.gridStartY;

        // 可视区域
        this.viewportH = this.panelH - this.gridStartY - this.panelPadding;

        // 计算内容总高度
        const totalLevels = levelData.length;
        const rows = Math.ceil(totalLevels / this.cols);
        this.contentH = rows * (this.cardH + this.cardGap) - this.cardGap;

        // 最大滚动距离
        this.maxScrollY = Math.max(0, this.contentH - this.viewportH);

        // 返回按钮 - 向左移动避免被遮挡
        this.backBtn = {
            x: this.panelX + this.panelW - 150,
            y: this.panelY + 10,
            w: 80,
            h: 28
        };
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
        }

        // 绘制背景装饰光晕 (改为更柔和的暖色)
        this.renderBackgroundBlobs(ctx);

        // 绘制主面板 (基于背景图)
        this.drawGlassPanel(ctx, this.panelX, this.panelY, this.panelW, this.panelH, 16);

        // 绘制标题
        ctx.font = 'bold 22px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('选择关卡', this.panelX + this.panelPadding, this.panelY + 32);

        // 绘制返回按钮
        this.renderBackButton(ctx);

        // 设置裁剪区域（只显示卡片内容区）
        ctx.save();
        ctx.beginPath();
        ctx.rect(this.gridStartX - 5, this.contentStartY,
            this.panelW - this.panelPadding * 2 + 10, this.viewportH);
        ctx.clip();

        // 绘制关卡卡片（带滚动偏移）
        this.renderLevelCards(ctx);

        ctx.restore();

        // 绘制滚动指示器
        if (this.maxScrollY > 0) {
            this.renderScrollIndicator(ctx);
        }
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
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('← 返回', btn.x + btn.w / 2, btn.y + btn.h / 2);
        ctx.restore();
    }

    renderLevelCards(ctx) {
        const totalLevels = levelData.length;

        for (let i = 0; i < totalLevels; i++) {
            const row = Math.floor(i / this.cols);
            const col = i % this.cols;
            const level = levelData[i];
            const isUnlocked = i + 1 <= this.unlockedLevel;

            const cardX = this.gridStartX + col * (this.cardW + this.cardGap);
            const cardY = this.contentStartY + row * (this.cardH + this.cardGap) - this.scrollY;

            // 只渲染可见的卡片
            if (cardY + this.cardH < this.contentStartY - 20 || cardY > this.contentStartY + this.viewportH + 20) {
                continue;
            }

            this.renderLevelCard(ctx, cardX, cardY, this.cardW, this.cardH, level, i + 1, isUnlocked);
        }
    }

    renderLevelCard(ctx, x, y, w, h, level, levelNum, isUnlocked) {
        ctx.save();

        // 卡片背景 - 未解锁更暗
        this.roundRect(ctx, x, y, w, h, 12);
        ctx.fillStyle = isUnlocked ? 'rgba(80, 60, 120, 0.45)' : 'rgba(40, 35, 60, 0.5)';
        ctx.fill();
        ctx.strokeStyle = isUnlocked ? 'rgba(255, 255, 255, 0.1)' : 'rgba(100, 100, 100, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (!isUnlocked) {
            // 未解锁关卡显示
            // 半透明遮罩层
            ctx.fillStyle = 'rgba(20, 15, 30, 0.2)';
            this.roundRect(ctx, x, y, w, h, 12);
            ctx.fill();

            // 锁图标脉冲动画
            // const pulse = 1 + Math.sin(Date.now() / 500) * 0.1;
            // ctx.font = `bold ${24 * pulse}px sans-serif`;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🔒', x + w / 2, y + h / 2 - 10);

            // // 解锁提示文字
            // ctx.font = '10px sans-serif';
            // ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            // ctx.fillText('未解锁', x + w / 2, y + h / 2 + 18);

            // // 关卡编号（右上角灰色）
            // ctx.font = 'bold 12px sans-serif';
            // ctx.fillStyle = 'rgba(150, 150, 150, 0.5)';
            // ctx.textAlign = 'right';
            // ctx.fillText(`${levelNum}`, x + w - 10, y + 18);

            ctx.restore();
            return;
        }

        const padding = 10;

        // 关卡编号圆圈
        const numColors = [
            '#FF6B6B', '#FFE66D', '#4ECDC4', '#45B7D1', '#96E6A1',
            '#F97316', '#A855F7', '#EC4899', '#EF4444'
        ];
        const circleR = 12;
        ctx.fillStyle = numColors[(levelNum - 1) % numColors.length] || '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x + padding + circleR, y + padding + circleR, circleR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(levelNum, x + padding + circleR, y + padding + circleR + 1);

        // 关卡名称
        ctx.font = 'bold 14px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText(level.name, x + padding + circleR * 2 + 8, y + padding + circleR - 2);

        // X种颜色
        ctx.font = '10px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillText(`${level.colorOrder.length}种颜色`, x + padding + circleR * 2 + 8, y + padding + circleR + 10);

        // 颜色圆点
        const dotsY = y + padding + circleR * 2 + 14;
        let dotX = x + padding;
        level.colorOrder.forEach((color) => {
            ctx.fillStyle = colorMap[color]?.hex || '#FFFFFF';
            ctx.beginPath();
            ctx.arc(dotX + 5, dotsY, 5, 0, Math.PI * 2);
            ctx.fill();
            dotX += 12;
        });

        // 底部信息
        const infoY = y + h - padding - 2;
        ctx.font = '9px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.textAlign = 'left';
        ctx.fillText(`⏱ ${level.gameSpeed}ms`, x + padding, infoY);
        ctx.fillText(`🐍 ${level.initialSnakeLength}节`, x + padding + 55, infoY);

        ctx.restore();
    }

    renderScrollIndicator(ctx) {
        const indicatorH = Math.max(30, (this.viewportH / this.contentH) * this.viewportH);
        const indicatorY = this.contentStartY + (this.scrollY / this.maxScrollY) * (this.viewportH - indicatorH);
        const indicatorX = this.panelX + this.panelW - 8;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        this.roundRect(ctx, indicatorX, indicatorY, 4, indicatorH, 2);
        ctx.fill();
    }

    update() {
        // 惯性滚动
        if (!this.isDragging && Math.abs(this.velocity) > 0.5) {
            this.scrollY += this.velocity;
            this.velocity *= 0.92; // 摩擦系数

            // 边界检查
            if (this.scrollY < 0) {
                this.scrollY = 0;
                this.velocity = 0;
            } else if (this.scrollY > this.maxScrollY) {
                this.scrollY = this.maxScrollY;
                this.velocity = 0;
            }
        }
    }

    onTouchStart(e) {
        const touch = e.touches[0];
        const x = touch.clientX;
        const y = touch.clientY;

        // 检查返回按钮
        const btn = this.backBtn;
        if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
            this.main.sceneManager.switchTo('menu');
            return;
        }

        // 开始滚动
        this.isDragging = true;
        this.touchStartY = y;
        this.touchStartScrollY = this.scrollY;
        this.velocity = 0;
        this.lastTouchY = y;
        this.lastTouchTime = Date.now();
    }

    onTouchMove(e) {
        if (!this.isDragging) return;

        const touch = e.changedTouches[0];
        const y = touch.clientY;
        const deltaY = this.touchStartY - y;

        this.scrollY = this.touchStartScrollY + deltaY;

        // 边界弹性
        if (this.scrollY < 0) {
            this.scrollY = this.scrollY * 0.3;
        } else if (this.scrollY > this.maxScrollY) {
            this.scrollY = this.maxScrollY + (this.scrollY - this.maxScrollY) * 0.3;
        }

        // 计算速度
        const now = Date.now();
        const dt = now - this.lastTouchTime;
        if (dt > 0) {
            this.velocity = (this.lastTouchY - y) / dt * 16;
        }
        this.lastTouchY = y;
        this.lastTouchTime = now;
    }

    onTouchEnd(e) {
        if (!this.isDragging) return;

        this.isDragging = false;

        // 边界回弹
        if (this.scrollY < 0) {
            this.scrollY = 0;
            this.velocity = 0;
        } else if (this.scrollY > this.maxScrollY) {
            this.scrollY = this.maxScrollY;
            this.velocity = 0;
        }

        // 检查是否为点击（无滑动）
        const touch = e.changedTouches[0];
        const x = touch.clientX;
        const y = touch.clientY;
        const moveDistance = Math.abs(y - this.touchStartY);

        if (moveDistance < 10) {
            // 点击关卡卡片
            this.handleCardClick(x, y);
        }
    }

    handleCardClick(x, y) {
        const totalLevels = levelData.length;

        for (let i = 0; i < totalLevels; i++) {
            const row = Math.floor(i / this.cols);
            const col = i % this.cols;

            const cardX = this.gridStartX + col * (this.cardW + this.cardGap);
            const cardY = this.contentStartY + row * (this.cardH + this.cardGap) - this.scrollY;

            if (x >= cardX && x <= cardX + this.cardW && y >= cardY && y <= cardY + this.cardH) {
                const isUnlocked = i + 1 <= this.unlockedLevel;
                if (isUnlocked) {
                    this.main.sceneManager.switchTo('game', { levelId: i + 1 });
                }
                return;
            }
        }
    }

    destroy() { }
}
