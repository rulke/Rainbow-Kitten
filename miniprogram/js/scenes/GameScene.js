/**
 * 游戏场景 - 核心游戏逻辑和渲染
 * 玻璃态设计 + 霓虹效果 + 渐变色彩
 */

import Button from '../ui/Button'
import GameState from '../game/GameState'
import { colorMap, levelData, GRID_SIZE } from '../game/constants'
import { screenWidth, screenHeight } from '../libs/weapp-adapter'

export default class GameScene {
    constructor(main, params = {}) {
        this.main = main;
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;

        // 游戏参数
        this.isEndless = params.isEndless || false;
        this.levelId = params.levelId || 1;

        // 初始化游戏状态
        this.gameState = new GameState();

        // 初始化游戏
        if (this.isEndless) {
            this.gameState.initEndlessMode();
        } else {
            this.gameState.initLevel(this.levelId);
        }

        // 游戏区域计算
        this.calculateGameArea();

        // 初始化离屏Canvas用于痕迹
        this.initTrailCanvas();

        // 摇杆状态
        this.joystick = {
            visible: false,
            baseX: 0,
            baseY: 0,
            knobX: 0,
            knobY: 0,
            centerX: 0,
            centerY: 0
        };

        // 加速按钮状态
        this.speedButton = {
            visible: false,
            baseX: 0,
            baseY: 0,
            pressed: false
        };

        // 暂停/结束状态
        this.isPaused = false;
        this.isGameOver = false;
        this.isLevelComplete = false;
        this.gameOverReason = '';
        this.showSettings = false; // 游戏内设置弹窗

        // UI按钮
        this.createButtons();

        // 时间跟踪
        this.lastTime = Date.now();

        // 播放背景音乐
        this.main.audioManager.playBgm();
    }

    calculateGameArea() {
        const gs = this.gameState;
        const aspectRatio = gs.canvasWidth / gs.canvasHeight;

        // 计算游戏区域大小 (接近全屏)
        const safeLeft = 50;  // 左侧颜色计数区域
        const safeRight = 50; // 右侧系统UI
        const safeTop = 50;   // HUD区域
        const safeBottom = 15; // 底部留很小的边距

        const maxWidth = this.screenWidth - safeLeft - safeRight;
        const maxHeight = this.screenHeight - safeTop - safeBottom;

        if (maxWidth / maxHeight > aspectRatio) {
            this.gameHeight = maxHeight;
            this.gameWidth = maxHeight * aspectRatio;
        } else {
            this.gameWidth = maxWidth;
            this.gameHeight = maxWidth / aspectRatio;
        }

        // 游戏区域位置 - 垂直居中
        this.gameX = safeLeft + (maxWidth - this.gameWidth) / 2;
        this.gameY = safeTop + (maxHeight - this.gameHeight) / 2;

        // 计算单元格大小
        this.cellWidth = this.gameWidth / (gs.canvasWidth / gs.gridSize);
        this.cellHeight = this.gameHeight / (gs.canvasHeight / gs.gridSize);
    }

    initTrailCanvas() {
        try {
            this.trailCanvas = wx.createOffscreenCanvas({
                type: '2d',
                width: Math.ceil(this.gameWidth * 2),
                height: Math.ceil(this.gameHeight * 2)
            });
            this.trailCtx = this.trailCanvas.getContext('2d');
            this.trailCtx.scale(2, 2);

            // 彻底清除画布为透明（修复首次进入白色背景问题）
            this.trailCtx.save();
            this.trailCtx.setTransform(1, 0, 0, 1, 0, 0);
            this.trailCtx.clearRect(0, 0, this.trailCanvas.width, this.trailCanvas.height);
            this.trailCtx.restore();

            this.trailCanvasReady = true;
        } catch (e) {
            console.warn('离屏Canvas创建失败');
            this.trailCanvas = null;
            this.trailCtx = null;
            this.trailCanvasReady = false;
        }
    }

    // ============ 辅助绘制方法 ============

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

    // 绘制玻璃面板
    drawGlassPanel(ctx, x, y, w, h, radius = 16) {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, radius);

        // 玻璃背景 - 与原CSS一致
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();

        // 边框光晕
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1;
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

    // 绘制渐变按钮
    drawGradientButton(ctx, x, y, w, h, colors, text, icon = '') {
        ctx.save();
        this.roundRect(ctx, x, y, w, h, h / 2);

        // 渐变背景
        const gradient = ctx.createLinearGradient(x, y, x + w, y);
        gradient.addColorStop(0, colors[0]);
        gradient.addColorStop(1, colors[1]);
        ctx.fillStyle = gradient;
        ctx.fill();

        // 文字
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(icon + ' ' + text, x + w / 2, y + h / 2);

        ctx.restore();
    }

    createButtons() {
        // 暂停按钮将在 render 中手动绘制
        this.pauseMenuButtons = [];
        this.gameOverButtons = [];
    }

    createPauseMenuButtons() {
        // 基于游戏区域居中
        const centerX = this.gameX + this.gameWidth / 2;
        const centerY = this.gameY + this.gameHeight / 2;
        const btnWidth = 180;
        const btnHeight = 32;
        const gap = 5;

        const startY = centerY - 25;

        this.pauseMenuButtons = [
            {
                x: centerX - btnWidth / 2, y: startY, w: btnWidth, h: btnHeight,
                colors: ['#10B981', '#059669'], text: '继续游戏', icon: '▶', action: 'resume'
            },
            {
                x: centerX - btnWidth / 2, y: startY + (btnHeight + gap), w: btnWidth, h: btnHeight,
                colors: ['#8B5CF6', '#6366F1'], text: '重新开始', icon: '↻', action: 'restart'
            },
            {
                x: centerX - btnWidth / 2, y: startY + 2 * (btnHeight + gap), w: btnWidth, h: btnHeight,
                colors: ['#0EA5E9', '#0284C7'], text: '音效设置', icon: '⚙', action: 'settings'
            },
            {
                x: centerX - btnWidth / 2, y: startY + 3 * (btnHeight + gap), w: btnWidth, h: btnHeight,
                colors: ['#EC4899', '#DB2777'], text: '返回菜单', icon: '🏠', action: 'quit'
            }
        ];
    }

    createGameOverButtons() {
        // 基于游戏区域居中
        const centerX = this.gameX + this.gameWidth / 2;
        const centerY = this.gameY + this.gameHeight / 2 + 85;
        const btnWidth = 180;
        const btnHeight = 30;
        const gap = 3;

        // 根据是否关卡完成显示不同按钮
        const maxLevelId = 9; // 最大关卡数
        const isLastLevel = this.levelId >= maxLevelId;

        if (this.isLevelComplete && !this.isEndless && !isLastLevel) {
            // 关卡完成（非最后一关） - 只显示下一关和返回菜单
            this.gameOverButtons = [
                {
                    x: centerX - btnWidth / 2, y: centerY, w: btnWidth, h: btnHeight,
                    colors: ['#10B981', '#059669'], text: '下一关', icon: '▶', action: 'nextLevel'
                },
                {
                    x: centerX - btnWidth / 2, y: centerY + btnHeight + gap, w: btnWidth, h: btnHeight,
                    colors: ['#EC4899', '#DB2777'], text: '返回主菜单', icon: '🏠', action: 'quit'
                }
            ];
        } else if (this.isLevelComplete && !this.isEndless && isLastLevel) {
            // 最后一关完成 - 只显示再玩一次和返回菜单
            this.gameOverButtons = [
                {
                    x: centerX - btnWidth / 2, y: centerY, w: btnWidth, h: btnHeight,
                    colors: ['#8B5CF6', '#6366F1'], text: '再玩一次', icon: '↻', action: 'restart'
                },
                {
                    x: centerX - btnWidth / 2, y: centerY + btnHeight + gap, w: btnWidth, h: btnHeight,
                    colors: ['#EC4899', '#DB2777'], text: '返回主菜单', icon: '🏠', action: 'quit'
                }
            ];
        } else {
            // 游戏结束 - 显示再试一次
            this.gameOverButtons = [
                {
                    x: centerX - btnWidth / 2, y: centerY, w: btnWidth, h: btnHeight,
                    colors: ['#8B5CF6', '#6366F1'], text: '再试一次', icon: '↻', action: 'restart'
                },
                {
                    x: centerX - btnWidth / 2, y: centerY + btnHeight + gap, w: btnWidth, h: btnHeight,
                    colors: ['#EC4899', '#DB2777'], text: '返回主菜单', icon: '🏠', action: 'quit'
                }
            ];
        }
    }

    togglePause() {
        if (this.isGameOver) return;
        if (this.isPaused) {
            this.resumeGame();
        } else {
            this.pauseGame();
        }
    }

    pauseGame() {
        this.isPaused = true;
        this.gameState.isPaused = true;
        this.createPauseMenuButtons();
    }

    resumeGame() {
        this.isPaused = false;
        this.gameState.isPaused = false;
        this.pauseMenuButtons = [];
        this.lastTime = Date.now();
    }

    restartGame() {
        if (this.isEndless) {
            this.gameState.initEndlessMode();
        } else {
            this.gameState.initLevel(this.levelId);
        }

        if (this.trailCtx) {
            this.trailCtx.clearRect(0, 0, this.gameWidth, this.gameHeight);
        }

        this.isPaused = false;
        this.isGameOver = false;
        this.isLevelComplete = false;
        this.gameOverReason = '';
        this.pauseMenuButtons = [];
        this.gameOverButtons = [];
        this.lastTime = Date.now();

        this.main.audioManager.playBgm();
    }

    nextLevel() {
        const nextLevelId = this.levelId + 1;
        this.main.sceneManager.switchTo('game', { levelId: nextLevelId, isEndless: false });
    }

    quitToMenu() {
        this.main.audioManager.stopBgm();
        this.main.sceneManager.switchTo('menu');
    }

    handleGameOver(reason) {
        this.isGameOver = true;
        this.isLevelComplete = false;
        this.gameOverReason = reason;
        this.gameState.isGameOver = true;

        this.main.audioManager.stopBgm();
        this.main.audioManager.playSound('gameover');

        this.createGameOverButtons();
    }

    handleLevelComplete() {
        this.isGameOver = true;
        this.isLevelComplete = true;
        this.gameOverReason = '恭喜完成关卡！';
        this.gameState.isGameOver = true;
        this.gameState.isLevelComplete = true;

        this.main.audioManager.stopBgm();
        this.main.audioManager.playSound('levelcomplete');

        this.createGameOverButtons();
    }

    update() {
        if (this.isPaused || this.isGameOver) return;

        const now = Date.now();
        const dt = now - this.lastTime;
        this.lastTime = now;

        const result = this.gameState.update(dt);

        if (result) {
            if (result.collision) {
                this.handleGameOver(result.reason);
                return;
            }

            if (result.ate) {
                this.main.audioManager.playSound('eat');
                if (wx.vibrateShort) wx.vibrateShort({ type: 'light' });

                if (result.levelComplete) {
                    this.handleLevelComplete();
                    return;
                }
            }

            if (result.newTrail && this.trailCtx) {
                this.drawNewTrail(result.newTrail);
            }
        }
    }

    drawNewTrail(trail) {
        if (!this.trailCtx) return;
        const ctx = this.trailCtx;

        const rainbowColors = [
            'rgba(255, 0, 0, 0.25)',
            'rgba(255, 127, 0, 0.25)',
            'rgba(255, 255, 0, 0.25)',
            'rgba(0, 255, 0, 0.25)',
            'rgba(0, 255, 255, 0.25)',
            'rgba(0, 127, 255, 0.25)',
            'rgba(0, 0, 255, 0.25)',
            'rgba(139, 0, 255, 0.25)',
            'rgba(255, 0, 255, 0.25)',
            'rgba(255, 0, 127, 0.25)'
        ];

        const colorIndex = Math.floor(trail.counter / 3) % rainbowColors.length;
        ctx.fillStyle = rainbowColors[colorIndex];
        ctx.fillRect(
            trail.x * this.cellWidth,
            trail.y * this.cellHeight,
            this.cellWidth - 1,
            this.cellHeight - 1
        );
    }

    // ============ 主渲染方法 ============

    render(ctx) {
        // 重置Canvas状态（修复首次进入白色覆盖层问题）
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // 渐变背景
        const gradient = ctx.createLinearGradient(0, 0, this.screenWidth, this.screenHeight);
        gradient.addColorStop(0, '#550bddff');
        gradient.addColorStop(0.5, '#840fd1ff');
        gradient.addColorStop(1, '#d113c1ff');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 背景光晕
        this.renderBackgroundBlobs(ctx);

        // 绘制HUD
        this.renderHUD(ctx);

        // 绘制游戏区域 (玻璃面板)
        this.renderGameArea(ctx);

        // 绘制颜色计数 (左侧)
        this.renderColorCounts(ctx);

        // 绘制摇杆
        this.renderJoystick(ctx);

        // 绘制加速按钮
        this.renderSpeedButton(ctx);

        // 绘制暂停菜单（设置面板打开时不显示）
        if (this.isPaused && !this.showSettings) {
            this.renderPauseMenu(ctx);
        }

        // 绘制游戏结束界面
        if (this.isGameOver) {
            this.renderGameOverScreen(ctx);
        }

        // 绘制设置弹窗（独立显示，不与暂停菜单重叠）
        if (this.showSettings) {
            this.renderSettingsPanel(ctx);
        }
    }

    renderHUD(ctx) {
        const gs = this.gameState;
        const targetColor = gs.getCurrentTargetColor();
        const hudY = 10;
        const hudHeight = 34;

        // HUD左侧部分 - 顺序 (加宽以容纳9个颜色球)
        const hudLeftX = this.gameX;
        const colorCount = gs.colorOrder.length;
        const hudLeftW = 55 + colorCount * 18; // 动态宽度
        this.drawGlassPanel(ctx, hudLeftX, hudY, hudLeftW, hudHeight, hudHeight / 2);

        ctx.save();
        ctx.font = '12px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('顺序', hudLeftX + 12, hudY + hudHeight / 2);

        let orderX = hudLeftX + 50;
        gs.colorOrder.forEach((color, index) => {
            ctx.fillStyle = colorMap[color]?.hex || '#FFF';
            ctx.globalAlpha = index === gs.currentColorIndex ? 1 : 0.4;
            ctx.beginPath();
            ctx.arc(orderX, hudY + hudHeight / 2, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            orderX += 18;
        });

        // HUD中间部分 - 关卡/分数 (分数向左移动)
        const hudCenterX = this.gameX + this.gameWidth / 2 - 80;
        const hudCenterW = 150;
        this.drawGlassPanel(ctx, hudCenterX, hudY, hudCenterW, hudHeight, hudHeight / 2);

        const levelText = this.isEndless ? '∞' : this.levelId;
        ctx.font = 'bold 13px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.fillText(`🏆 ${levelText}`, hudCenterX + 35, hudY + hudHeight / 2);
        ctx.fillText(`⭐ ${gs.score}`, hudCenterX + 90, hudY + hudHeight / 2);

        // HUD右侧部分 - 目标 (向左移动)
        const hudRightX = this.gameX + this.gameWidth - 180;
        const hudRightW = 90;
        this.drawGlassPanel(ctx, hudRightX, hudY, hudRightW, hudHeight, hudHeight / 2);

        ctx.font = '12px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.textAlign = 'left';
        ctx.fillText('目标', hudRightX + 12, hudY + hudHeight / 2);

        // 目标颜色圆点
        ctx.fillStyle = colorMap[targetColor]?.hex || '#FF0000';
        ctx.beginPath();
        ctx.arc(hudRightX + 55, hudY + hudHeight / 2, 8, 0, Math.PI * 2);
        ctx.fill();

        // 目标颜色名称
        ctx.fillStyle = colorMap[targetColor]?.hex || '#FF0000';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(colorMap[targetColor]?.name || '', hudRightX + 68, hudY + hudHeight / 2);

        // 暂停按钮 - 横版胶囊条
        const pauseBtnW = 50;
        const pauseBtnH = hudHeight;
        const pauseX = this.gameX + this.gameWidth - pauseBtnW - 20;
        this.roundRect(ctx, pauseX, hudY, pauseBtnW, pauseBtnH, pauseBtnH / 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⏸', pauseX + pauseBtnW / 2, hudY + hudHeight / 2 + 1);

        this.pauseBtnPos = { x: pauseX + pauseBtnW / 2, y: hudY + hudHeight / 2, r: pauseBtnW / 2 };

        ctx.restore();
    }

    renderColorCounts(ctx) {
        const gs = this.gameState;
        const startY = this.gameY + 10;
        const x = this.gameX - 35;

        // 计算每种颜色的食物数量
        const foodColorCounts = {};
        gs.foods.forEach(food => {
            foodColorCounts[food.color] = (foodColorCounts[food.color] || 0) + 1;
        });

        ctx.save();
        gs.colorOrder.forEach((color, index) => {
            const y = startY + index * 28;
            const count = foodColorCounts[color] || 0;

            // 颜色圆点
            ctx.fillStyle = colorMap[color]?.hex || '#FFF';
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fill();

            // 数量
            ctx.font = 'bold 12px sans-serif';
            ctx.fillStyle = '#FFFFFF';
            ctx.textAlign = 'left';
            ctx.fillText(count, x + 14, y + 4);
        });
        ctx.restore();
    }

    renderGameArea(ctx) {
        // 游戏区域玻璃面板
        this.drawGlassPanel(ctx, this.gameX, this.gameY, this.gameWidth, this.gameHeight, 12);

        // 网格线
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;

        for (let x = 0; x <= this.gameWidth; x += this.cellWidth) {
            ctx.beginPath();
            ctx.moveTo(this.gameX + x, this.gameY);
            ctx.lineTo(this.gameX + x, this.gameY + this.gameHeight);
            ctx.stroke();
        }

        for (let y = 0; y <= this.gameHeight; y += this.cellHeight) {
            ctx.beginPath();
            ctx.moveTo(this.gameX, this.gameY + y);
            ctx.lineTo(this.gameX + this.gameWidth, this.gameY + y);
            ctx.stroke();
        }
        ctx.restore();

        // 绘制痕迹 - 只在画布准备好后绘制
        if (this.trailCanvasReady && this.trailCanvas && this.trailCtx) {
            try {
                ctx.drawImage(this.trailCanvas, 0, 0, this.trailCanvas.width, this.trailCanvas.height,
                    this.gameX, this.gameY, this.gameWidth, this.gameHeight);
            } catch (e) {
                // 忽略绘制错误
            }
        }

        // 绘制食物
        this.renderFoods(ctx);

        // 绘制蛇
        this.renderSnake(ctx);
    }

    renderFoods(ctx) {
        const gs = this.gameState;

        gs.foods.forEach(food => {
            ctx.save();

            const x = this.gameX + food.x * this.cellWidth + this.cellWidth / 2;
            const y = this.gameY + food.y * this.cellHeight + this.cellHeight / 2;

            ctx.translate(x, y);
            ctx.scale(food.scale, food.scale);
            ctx.globalAlpha = food.opacity;

            // 绘制食物圆形 (带光晕效果)
            const radius = this.cellWidth / 2 - 1;
            ctx.fillStyle = colorMap[food.color]?.hex || '#FFF';
            ctx.shadowColor = colorMap[food.color]?.hex || '#FFF';
            ctx.shadowBlur = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // 高光效果
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.beginPath();
            ctx.arc(-radius / 3, -radius / 3, radius / 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        });
    }

    renderSnake(ctx) {
        const gs = this.gameState;

        gs.snake.forEach((segment, index) => {
            const x = this.gameX + segment.x * this.cellWidth;
            const y = this.gameY + segment.y * this.cellHeight;
            const color = colorMap[segment.color]?.hex || '#FF0000';

            ctx.fillStyle = color;
            ctx.fillRect(x + 1, y + 1, this.cellWidth - 2, this.cellHeight - 2);

            // 头部高光
            if (index === 0) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
                ctx.fillRect(
                    x + this.cellWidth * 0.25,
                    y + this.cellHeight * 0.25,
                    this.cellWidth * 0.5,
                    this.cellHeight * 0.5
                );
            }
        });
    }

    renderJoystick(ctx) {
        if (!this.joystick.visible) return;

        ctx.save();

        // 摇杆底座 (玻璃效果) - 与原CSS一致
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.arc(this.joystick.baseX, this.joystick.baseY, 35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 摇杆球 - 白色实心带阴影
        ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(
            this.joystick.baseX + this.joystick.knobX,
            this.joystick.baseY + this.joystick.knobY,
            16, 0, Math.PI * 2
        );
        ctx.fill();

        ctx.restore();
    }

    renderSpeedButton(ctx) {
        if (!this.speedButton.visible) return;

        ctx.save();

        // 按钮底座 - 金色主题
        const baseColor = this.speedButton.pressed
            ? 'rgba(251, 191, 36, 0.8)'
            : 'rgba(251, 191, 36, 0.2)';
        const borderColor = this.speedButton.pressed
            ? 'rgba(253, 224, 71, 1)'
            : 'rgba(251, 191, 36, 0.5)';

        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.arc(this.speedButton.baseX, this.speedButton.baseY, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.stroke();

        // 闪电图标
        ctx.font = 'bold 24px sans-serif';
        ctx.fillStyle = this.speedButton.pressed ? '#FFFFFF' : '#fbbf24';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', this.speedButton.baseX, this.speedButton.baseY);

        ctx.restore();
    }

    renderPauseMenu(ctx) {
        // 半透明遮罩 - 与原CSS一致
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 基于游戏区域居中
        const centerX = this.gameX + this.gameWidth / 2;
        const centerY = this.gameY + this.gameHeight / 2;
        const panelW = 210;
        const panelH = 250;

        // 玻璃面板
        ctx.save();
        this.roundRect(ctx, centerX - panelW / 2, centerY - panelH / 2, panelW, panelH, 16);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // 暂停图标 - 橙色渐变圆圈
        const iconY = centerY - panelH / 2 + 40;
        ctx.save();
        const iconGrad = ctx.createLinearGradient(centerX - 25, iconY - 25, centerX + 25, iconY + 25);
        iconGrad.addColorStop(0, '#92400e');
        iconGrad.addColorStop(1, '#b45309');
        ctx.fillStyle = iconGrad;
        ctx.beginPath();
        ctx.arc(centerX, iconY, 25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⏸', centerX, iconY);
        ctx.restore();

        // 标题
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('游戏暂停', centerX, iconY + 45);

        // 按钮
        this.pauseMenuButtons.forEach(btn => {
            this.drawGradientButton(ctx, btn.x, btn.y, btn.w, btn.h, btn.colors, btn.text, btn.icon);
        });
    }

    renderSettingsPanel(ctx) {
        // 半透明遮罩 - 与暂停菜单一致
        ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 基于游戏区域居中
        const centerX = this.gameX + this.gameWidth / 2;
        const centerY = this.gameY + this.gameHeight / 2;
        const panelW = 210;
        const panelH = 230;

        // 玻璃面板 - 与暂停菜单一致
        ctx.save();
        this.roundRect(ctx, centerX - panelW / 2, centerY - panelH / 2, panelW, panelH, 16);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // 设置图标 - 蓝色渐变圆圈
        const iconY = centerY - panelH / 2 + 35;
        ctx.save();
        const iconGrad = ctx.createLinearGradient(centerX - 20, iconY - 20, centerX + 20, iconY + 20);
        iconGrad.addColorStop(0, '#3B82F6');
        iconGrad.addColorStop(1, '#6366F1');
        ctx.fillStyle = iconGrad;
        ctx.beginPath();
        ctx.arc(centerX, iconY, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚙', centerX, iconY);
        ctx.restore();

        // 标题
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('音效设置', centerX, iconY + 35);

        const audioManager = this.main.audioManager;
        const itemStartY = centerY - 15;
        const labelX = centerX - panelW / 2 + 20;
        const switchX = centerX + panelW / 2 - 60;

        // 音乐开关
        ctx.font = '13px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText('🎵 背景音乐', labelX, itemStartY);
        this.drawSwitch(ctx, switchX, itemStartY - 8, audioManager.musicEnabled);
        this.settingsMusicBtn = { x: switchX, y: itemStartY - 8, w: 44, h: 22 };

        // 音效开关
        ctx.fillText('🔊 游戏音效', labelX, itemStartY + 32);
        this.drawSwitch(ctx, switchX, itemStartY + 24, audioManager.soundEnabled);
        this.settingsSoundBtn = { x: switchX, y: itemStartY + 24, w: 44, h: 22 };

        // 音量滑动条
        const sliderY = itemStartY + 62;
        ctx.fillText('🔈 音量', labelX, sliderY);
        const sliderX = labelX + 55;
        const sliderW = panelW - 90;
        this.drawSlider(ctx, sliderX, sliderY - 6, sliderW, audioManager.volume);
        this.settingsVolumeSlider = { x: sliderX, y: sliderY - 6, w: sliderW, h: 12 };

        // 返回按钮 - 与暂停菜单按钮样式一致
        const btnY = centerY + panelH / 2 - 42;
        const btnW = 120;
        const btnH = 32;
        this.drawGradientButton(ctx, centerX - btnW / 2, btnY, btnW, btnH, ['#6366F1', '#8B5CF6'], '返回', '←');
        this.settingsBackBtn = { x: centerX - btnW / 2, y: btnY, w: btnW, h: btnH };
    }

    drawSwitch(ctx, x, y, isOn) {
        const w = 44;
        const h = 22;
        const r = h / 2;

        ctx.save();
        this.roundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = isOn ? '#3B82F6' : 'rgba(255, 255, 255, 0.2)';
        ctx.fill();

        const knobX = isOn ? x + w - r - 2 : x + r + 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(knobX, y + r, r - 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    drawSlider(ctx, x, y, w, value) {
        const h = 12;
        const r = h / 2;

        // 背景轨道
        ctx.save();
        this.roundRect(ctx, x, y, w, h, r);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fill();

        // 填充部分
        const fillW = w * value;
        if (fillW > 0) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + Math.max(fillW - r, r), y);
            ctx.quadraticCurveTo(x + fillW, y, x + fillW, y + r);
            ctx.quadraticCurveTo(x + fillW, y + h, x + Math.max(fillW - r, r), y + h);
            ctx.lineTo(x + r, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
            ctx.fillStyle = '#3B82F6';
            ctx.fill();
        }

        // 滑块
        const knobX = x + w * value;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(knobX, y + r, r + 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    renderGameOverScreen(ctx) {
        // 半透明遮罩 - 与原CSS一致
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 基于游戏区域居中
        const centerX = this.gameX + this.gameWidth / 2;
        const centerY = this.gameY + this.gameHeight / 2;
        const panelW = 240;
        const panelH = 300;
        const stats = this.gameState.getStats();

        // 玻璃面板
        ctx.save();
        this.roundRect(ctx, centerX - panelW / 2, centerY - panelH / 2, panelW, panelH, 16);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        // 结果图标 - 渐变圆圈
        const iconY = centerY - panelH / 2 + 30;
        ctx.save();
        const iconGrad = ctx.createLinearGradient(centerX - 15, iconY - 15, centerX + 15, iconY + 15);
        if (this.isLevelComplete) {
            iconGrad.addColorStop(0, '#059669');
            iconGrad.addColorStop(1, '#10b981');
        } else {
            iconGrad.addColorStop(0, '#be185d');
            iconGrad.addColorStop(1, '#ec4899');
        }
        ctx.fillStyle = iconGrad;
        ctx.beginPath();
        ctx.arc(centerX, iconY, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.isLevelComplete ? '✓' : '✕', centerX, iconY);
        ctx.restore();

        // 标题
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        const maxLevelId = 9;
        const isLastLevel = this.levelId >= maxLevelId;
        let title = '游戏结束';
        if (this.isLevelComplete) {
            title = isLastLevel ? '🏆 恭喜通关！' : '关卡完成！';
        }
        ctx.fillText(title, centerX, iconY + 32);

        // 原因
        ctx.font = '10px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillText(this.gameOverReason, centerX, iconY + 50);

        // 统计信息 (2x2网格)
        const boxW = 110;
        const boxH = 45;
        const boxGap = 4;
        const boxStartX = centerX - boxW - boxGap / 2;
        const boxStartY = iconY + 65;

        const statsData = [
            { label: '得分', value: stats.score },
            { label: '关卡', value: this.isEndless ? '∞' : stats.level },
            { label: '蛇的长度', value: stats.snakeLength },
            { label: '吃到的食物', value: stats.foodEaten }
        ];

        statsData.forEach((stat, i) => {
            const row = Math.floor(i / 2);
            const col = i % 2;
            const bx = boxStartX + col * (boxW + boxGap);
            const by = boxStartY + row * (boxH + boxGap);

            // 统计框背景
            this.roundRect(ctx, bx, by, boxW, boxH, 8);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // 数值 - 紫色
            ctx.font = 'bold 18px sans-serif';
            ctx.fillStyle = '#a78bfa';
            ctx.textAlign = 'center';
            ctx.fillText(stat.value, bx + boxW / 2, by + 18);

            // 标签
            ctx.font = '9px sans-serif';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.fillText(stat.label, bx + boxW / 2, by + 36);
        });

        // 完成的颜色循环
        const cyclesY = boxStartY + 2 * (boxH + boxGap) + 2;
        this.roundRect(ctx, centerX - boxW - boxGap / 2, cyclesY, boxW * 2 + boxGap, 38, 8);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.font = 'bold 18px sans-serif';
        ctx.fillStyle = '#a78bfa';
        ctx.fillText(stats.cycles || 0, centerX, cyclesY + 14);
        ctx.font = '9px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillText('完成的颜色循环', centerX, cyclesY + 30);

        // 按钮
        this.gameOverButtons.forEach(btn => {
            this.drawGradientButton(ctx, btn.x, btn.y, btn.w, btn.h, btn.colors, btn.text, btn.icon);
        });
    }

    // ============ 触摸事件处理 ============

    onTouchStart(e) {
        // 遍历所有触摸点（支持多点触控）
        for (const touch of e.touches) {
            const x = touch.clientX;
            const y = touch.clientY;
            const touchId = touch.identifier;

            // 检查暂停按钮
            if (this.pauseBtnPos) {
                const dx = x - this.pauseBtnPos.x;
                const dy = y - this.pauseBtnPos.y;
                if (Math.sqrt(dx * dx + dy * dy) < this.pauseBtnPos.r + 10) {
                    this.togglePause();
                    return;
                }
            }

            // 设置面板触摸处理
            if (this.showSettings) {
                // 音乐开关
                if (this.settingsMusicBtn &&
                    x >= this.settingsMusicBtn.x && x <= this.settingsMusicBtn.x + this.settingsMusicBtn.w &&
                    y >= this.settingsMusicBtn.y && y <= this.settingsMusicBtn.y + this.settingsMusicBtn.h) {
                    this.main.audioManager.toggleMusic(!this.main.audioManager.musicEnabled);
                    return;
                }
                // 音效开关
                if (this.settingsSoundBtn &&
                    x >= this.settingsSoundBtn.x && x <= this.settingsSoundBtn.x + this.settingsSoundBtn.w &&
                    y >= this.settingsSoundBtn.y && y <= this.settingsSoundBtn.y + this.settingsSoundBtn.h) {
                    this.main.audioManager.toggleSound(!this.main.audioManager.soundEnabled);
                    return;
                }
                // 音量滑动条
                if (this.settingsVolumeSlider &&
                    x >= this.settingsVolumeSlider.x - 10 && x <= this.settingsVolumeSlider.x + this.settingsVolumeSlider.w + 10 &&
                    y >= this.settingsVolumeSlider.y - 10 && y <= this.settingsVolumeSlider.y + this.settingsVolumeSlider.h + 10) {
                    this.isDraggingVolume = true;
                    const newVolume = Math.max(0, Math.min(1, (x - this.settingsVolumeSlider.x) / this.settingsVolumeSlider.w));
                    this.main.audioManager.setVolume(newVolume);
                    return;
                }
                // 返回按钮
                if (this.settingsBackBtn &&
                    x >= this.settingsBackBtn.x && x <= this.settingsBackBtn.x + this.settingsBackBtn.w &&
                    y >= this.settingsBackBtn.y && y <= this.settingsBackBtn.y + this.settingsBackBtn.h) {
                    this.showSettings = false;
                    return;
                }
                return; // 阻止其他操作
            }

            if (this.isPaused) {
                for (const btn of this.pauseMenuButtons) {
                    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
                        if (btn.action === 'resume') this.resumeGame();
                        else if (btn.action === 'restart') this.restartGame();
                        else if (btn.action === 'quit') this.quitToMenu();
                        else if (btn.action === 'settings') {
                            this.showSettings = true;
                        }
                        return;
                    }
                }
                return;
            }

            if (this.isGameOver) {
                for (const btn of this.gameOverButtons) {
                    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
                        if (btn.action === 'restart') this.restartGame();
                        else if (btn.action === 'quit') this.quitToMenu();
                        else if (btn.action === 'nextLevel') this.nextLevel();
                        return;
                    }
                }
                return;
            }

            // 左下角区域 - 摇杆 (左半屏且下半屏)
            const isLeftBottom = x < this.screenWidth / 2 && y > this.screenHeight / 2;
            // 右下角区域 - 加速 (右半屏且下半屏)
            const isRightBottom = x >= this.screenWidth / 2 && y > this.screenHeight / 2;

            if (isLeftBottom && !this.joystick.visible) {
                this.joystick.visible = true;
                this.joystick.touchId = touchId;
                this.joystick.baseX = x;
                this.joystick.baseY = y;
                this.joystick.centerX = x;
                this.joystick.centerY = y;
                this.joystick.knobX = 0;
                this.joystick.knobY = 0;
            }
            else if (isRightBottom && !this.speedButton.visible) {
                this.speedButton.visible = true;
                this.speedButton.touchId = touchId;
                this.speedButton.baseX = x;
                this.speedButton.baseY = y;
                this.speedButton.pressed = true;
                this.gameState.setSpeedBoost(true);
            }
        }
    }

    onTouchMove(e) {
        // 音量滑动条拖动处理
        if (this.isDraggingVolume && this.settingsVolumeSlider) {
            const touch = e.changedTouches[0];
            const x = touch.clientX;
            const newVolume = Math.max(0, Math.min(1, (x - this.settingsVolumeSlider.x) / this.settingsVolumeSlider.w));
            this.main.audioManager.setVolume(newVolume);
            return;
        }

        if (this.isPaused || this.isGameOver) return;

        // 遍历所有变化的触摸点
        for (const touch of e.changedTouches) {
            const x = touch.clientX;
            const y = touch.clientY;
            const touchId = touch.identifier;

            // 摇杆移动 - 只响应对应的触摸点
            if (this.joystick.visible && this.joystick.touchId === touchId) {
                const dx = x - this.joystick.centerX;
                const dy = y - this.joystick.centerY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const maxRadius = 40;

                if (distance > maxRadius) {
                    const ratio = maxRadius / distance;
                    this.joystick.knobX = dx * ratio;
                    this.joystick.knobY = dy * ratio;
                } else {
                    this.joystick.knobX = dx;
                    this.joystick.knobY = dy;
                }

                if (distance > 10) {
                    if (Math.abs(dx) > Math.abs(dy)) {
                        this.gameState.setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
                    } else {
                        this.gameState.setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
                    }
                }
            }
        }
    }

    onTouchEnd(e) {
        // 重置音量拖动状态
        this.isDraggingVolume = false;

        // 遍历所有结束的触摸点
        for (const touch of e.changedTouches) {
            const touchId = touch.identifier;

            // 摇杆结束
            if (this.joystick.visible && this.joystick.touchId === touchId) {
                this.joystick.visible = false;
                this.joystick.touchId = null;
                this.joystick.knobX = 0;
                this.joystick.knobY = 0;
            }

            // 加速按钮结束
            if (this.speedButton.visible && this.speedButton.touchId === touchId) {
                this.speedButton.visible = false;
                this.speedButton.touchId = null;
                this.speedButton.pressed = false;
                this.gameState.setSpeedBoost(false);
            }
        }
    }

    destroy() {
        this.main.audioManager.stopBgm();
    }
}
