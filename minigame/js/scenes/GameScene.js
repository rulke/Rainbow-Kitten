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

        // 加载资源
        this.loadAssets();

        // 播放背景音乐
        this.main.audioManager.playBgm();
    }

    loadAssets() {
        this.assets = {
            background: wx.createImage(),
            cats: wx.createImage(),
            foods: wx.createImage()
        };
        this.assets.background.src = 'assets/images/gamescene.png';
        this.assets.cats.src = 'assets/images/cats.png';
        this.assets.foods.src = 'assets/images/foods.png';

        this.assetsLoaded = 0;
        const checkLoaded = () => {
            this.assetsLoaded++;
        };
        this.assets.background.onload = checkLoaded;
        this.assets.cats.onload = checkLoaded;
        this.assets.foods.onload = checkLoaded;
    }

    isReady() {
        return this.assets &&
            this.assets.background && this.assets.background.complete &&
            this.assets.foods && this.assets.foods.complete;
    }

    // 根据 foods.png (1536x2730, 2x5 布局) 获取食物切片区域
    getFoodSpriteRect(color) {
        // 布局映射:
        // 第一列: 红铃铛(red), 胭脂红小鱼(rouge), 粉色毛线(pink), 黄色老鼠(yellow), 绿奶酪(green)
        // 第二列: 紫铃铛(purple), 蓝小鱼(blue), 青色毛线(cyan), 棕色老鼠(brown), 橙色奶酪(orange)
        const mapping = {
            'red': { row: 0, col: 0 }, // 红铃铛
            'purple': { row: 0, col: 1 }, // 紫铃铛

            'rouge': { row: 1, col: 0 }, // 胭脂红小鱼 (胭脂红逻辑位)
            'blue': { row: 1, col: 1 }, // 蓝小鱼 (天蓝逻辑位)

            'pink': { row: 2, col: 0 }, // 粉毛线 (粉色逻辑位 )
            'cyan': { row: 2, col: 1 }, // 青毛线 (青色逻辑位 )

            'yellow': { row: 3, col: 0 }, // 黄老鼠 (黄色逻辑位)
            'brown': { row: 3, col: 1 }, // 棕老鼠 (棕色逻辑位)

            'green': { row: 4, col: 0 }, // 绿奶酪 (绿色逻辑位)
            'orange': { row: 4, col: 1 }  // 橙奶酪 (橙色逻辑位)
        };

        const pos = mapping[color] || { row: 0, col: 0 };
        const sw = 1536 / 2;
        const sh = 2730 / 5 + 15;  // 防止切割过程中，食物被切掉一小部分

        return {
            x: pos.col * sw,
            y: pos.row * sh,
            w: sw,
            h: sh
        };
    }

    calculateGameArea() {
        const gs = this.gameState;
        const aspectRatio = gs.canvasWidth / gs.canvasHeight;

        // 计算游戏区域大小 (接近全屏)
        const safeLeft = 50;  // 左侧颜色计数区域
        const safeRight = 50; // 右侧系统UI
        const safeTop = 50;   // HUD区域
        const safeBottom = 30; // 底部留很小的边距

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
        // 不再使用离屏画布，改为直接渲染
        // 初始化标志表示痕迹系统已就绪
        this.trailCanvasReady = true;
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
        const maxLevelId = 12; // 最大关卡数
        const isLastLevel = this.levelId >= maxLevelId;

        if (this.isLevelComplete && !this.isEndless && !isLastLevel) {
            // 关卡完成（非最后一关） - 只显示下一关和返回菜单
            this.gameOverButtons = [
                {
                    x: centerX - btnWidth / 2, y: centerY, w: btnWidth, h: btnHeight,
                    colors: ['#10B981', '#059669'], text: '下一关卡', icon: '▶', action: 'nextLevel'
                },
                {
                    x: centerX - btnWidth / 2, y: centerY + btnHeight + gap, w: btnWidth, h: btnHeight,
                    colors: ['#EC4899', '#DB2777'], text: '返回菜单', icon: '🏠', action: 'quit'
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
                    colors: ['#EC4899', '#DB2777'], text: '返回菜单', icon: '🏠', action: 'quit'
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
                    colors: ['#EC4899', '#DB2777'], text: '返回菜单', icon: '🏠', action: 'quit'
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

        // 获取当前关卡的胜利台词
        const levelInfo = levelData.find(l => l.id === this.levelId);
        this.gameOverReason = levelInfo?.winMessage || '恭喜完成关卡！';

        this.gameState.isGameOver = true;
        this.gameState.isLevelComplete = true;

        // 保存解锁进度（关卡模式）
        if (!this.isEndless) {
            this.saveProgress();
        }

        this.main.audioManager.stopBgm();
        this.main.audioManager.playSound('levelcomplete');

        this.createGameOverButtons();
    }

    // 保存游戏进度（解锁下一关）
    saveProgress() {
        const nextLevel = this.levelId + 1;
        try {
            const current = wx.getStorageSync('gameProgress') || {};
            if (nextLevel > (current.unlockedLevel || 1)) {
                wx.setStorageSync('gameProgress', {
                    ...current,
                    unlockedLevel: nextLevel
                });
            }
        } catch (e) {
            console.log('Save progress failed:', e);
        }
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
            // 痕迹现在由renderTrails直接从trailGrid渲染，无需增量绘制
        }
    }

    // ============ 主渲染方法 ============



    render(ctx) {
        // 重置Canvas状态
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        // 绘制温馨背景 (木地板 + 地毯)
        this.renderBackground(ctx);

        // 绘制HUD
        this.renderHUD(ctx);

        // 绘制游戏区域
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

    renderBackground(ctx) {
        // --- 核心优化：确保每一帧都有底色铺垫 ---
        ctx.fillStyle = '#f3e5ab';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 1. 绘制高清房间背景
        if (this.assets.background.complete) {
            ctx.drawImage(this.assets.background, 0, 0, this.screenWidth, this.screenHeight);
        } else {
            ctx.fillStyle = 'rgba(255, 182, 193, 0.5)';
            this.roundRect(ctx, this.gameX, this.gameY, this.gameWidth, this.gameHeight, 8);
            ctx.fill();
        }
    }

    renderGameArea(ctx) {
        // 移除了原来的 drawGlassPanel，因为背景现在是地毯图片

        // 速度提升发光效果
        if (this.isEndless && this.gameState.speedLevelUp) {
            const elapsed = Date.now() - (this.gameState.speedLevelUpTime || 0);
            const duration = 1000;

            if (elapsed < duration) {
                const alpha = 0.6 * (1 - elapsed / duration);
                ctx.save();
                ctx.strokeStyle = `rgba(255, 230, 100, ${alpha})`;
                ctx.lineWidth = 6;
                ctx.shadowColor = '#fff700';
                ctx.shadowBlur = 15;
                this.roundRect(ctx, this.gameX - 4, this.gameY - 4, this.gameWidth + 8, this.gameHeight + 8, 8);
                ctx.stroke();
                ctx.restore();
            } else {
                this.gameState.speedLevelUp = false;
            }
        }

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

        // 直接渲染痕迹（从trailGrid读取）
        this.renderTrails(ctx);

        // 绘制食物
        this.renderFoods(ctx);

        // 绘制蛇
        this.renderSnake(ctx);
    }

    renderTrails(ctx) {
        const gs = this.gameState;
        if (!gs || !gs.trailGrid) return;

        const rainbowColors = [
            'rgba(255, 0, 0, 0.2)',
            'rgba(255, 127, 0, 0.2)',
            'rgba(255, 255, 0, 0.2)',
            'rgba(74, 218, 74, 0.2)',
            'rgba(0, 255, 255, 0.2)',
            'rgba(0, 127, 255, 0.2)',
            'rgba(0, 0, 255, 0.2)',
            'rgba(139, 0, 255, 0.2)',
            'rgba(255, 0, 255, 0.2)',
            'rgba(255, 0, 127, 0.2)'
        ];

        ctx.save();
        for (const key in gs.trailGrid) {
            const trail = gs.trailGrid[key];
            const colorIndex = Math.floor(trail.counter / 3) % rainbowColors.length;
            ctx.fillStyle = rainbowColors[colorIndex];
            ctx.fillRect(
                this.gameX + trail.x * this.cellWidth,
                this.gameY + trail.y * this.cellHeight,
                this.cellWidth,
                this.cellHeight
            );
        }
        ctx.restore();
    }

    renderFoods(ctx) {
        const gs = this.gameState;
        if (!gs || !gs.foods) return;

        gs.foods.forEach(food => {
            const x = this.gameX + food.x * this.cellWidth + this.cellWidth / 2;
            const y = this.gameY + food.y * this.cellHeight + this.cellHeight / 2;

            ctx.save();
            ctx.translate(x, y);
            // 应用缩放和随机镜像
            ctx.scale(food.scale * (food.isMirrored ? -1 : 1), food.scale);
            ctx.globalAlpha = food.opacity;

            if (this.assets.foods && this.assets.foods.complete) {
                const rect = this.getFoodSpriteRect(food.color);
                // 保持原画的瘦高比例或强制正方形
                const drawSize = this.cellWidth * 1.2;
                ctx.drawImage(
                    this.assets.foods,
                    rect.x + 10, rect.y + 10, rect.w - 20, rect.h - 20, // 稍微缩口防止白边
                    -drawSize / 2, -drawSize / 2, drawSize, drawSize
                );
            } else {
                // 回退逻辑
                const radius = this.cellWidth / 2 - 2;
                ctx.fillStyle = colorMap[food.color]?.hex || '#FFF';
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.restore();
        });
    }

    renderSnake(ctx) {
        const gs = this.gameState;
        if (!gs.snake || gs.snake.length === 0) return;

        // 设置阴影（猫咪立体感）
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetY = 2;

        for (let i = 0; i < gs.snake.length; i++) {
            const segment = gs.snake[i];
            const px = this.gameX + segment.x * this.cellWidth;
            const py = this.gameY + segment.y * this.cellHeight;

            if (this.assets.cats.complete) {
                // 新的 3x3 布局映射 (1024x1024 图集中的 9 个组件)
                // 行偏移 (颜色): 0=橙, 1=蓝, 2=粉
                let row = 0;
                if (segment.color === 'blue' || segment.color === 'cyan' || segment.color === 'purple') row = 1;
                else if (segment.color === 'pink' || segment.color === 'rouge' || segment.color === 'brown') row = 2;

                const spriteSize = Math.floor(1024 / 3);
                // 放大系数，让角色看起来更大一些
                const drawScale = 1.5;
                const drawW = this.cellWidth * drawScale;
                const drawH = this.cellHeight * drawScale;

                if (i === 0) {
                    // 猫头 - 精准方向处理
                    ctx.save();
                    ctx.translate(px + this.cellWidth / 2, py + this.cellHeight / 2);

                    if (gs.direction.x === -1) {
                        // 向左：水平镜像翻转 + 垂直镜像翻转（等效于 180度）
                        // 但为了让耳朵保持向上，我们只做水平镜像（如果原图脸朝右）
                        // 逻辑：脸朝左，耳朵必须向上。
                        ctx.scale(-1, 1);
                        ctx.drawImage(this.assets.cats, 0, row * spriteSize, spriteSize, spriteSize, -drawW / 2, -drawH / 2, drawW, drawH);
                    } else if (gs.direction.y === -1) {
                        // 向上：旋转 -90度 或 270度
                        ctx.rotate(-Math.PI / 2);
                        ctx.drawImage(this.assets.cats, 0, row * spriteSize, spriteSize, spriteSize, -drawW / 2, -drawH / 2, drawW, drawH);
                    } else if (gs.direction.y === 1) {
                        // 向下：旋转 90度
                        ctx.rotate(Math.PI / 2);
                        ctx.drawImage(this.assets.cats, 0, row * spriteSize, spriteSize, spriteSize, -drawW / 2, -drawH / 2, drawW, drawH);
                    } else {
                        // 向右：原始方向
                        ctx.drawImage(this.assets.cats, 0, row * spriteSize, spriteSize, spriteSize, -drawW / 2, -drawH / 2, drawW, drawH);
                    }
                    ctx.restore();
                } else if (i === gs.snake.length - 1) {
                    // 尾巴 - 基于最后一节相对于前一节的方向旋转
                    const prev = gs.snake[i - 1];
                    // 尾巴的方向取决于从上一节指向当前节的方向
                    const dx = segment.x - prev.x;
                    const dy = segment.y - prev.y;

                    ctx.save();
                    ctx.translate(px + this.cellWidth / 2, py + this.cellHeight / 2);
                    const angle = Math.atan2(dy, dx);
                    ctx.rotate(angle);
                    // 列索引 2 = 尾 (原素材尾巴尖端应朝左，所以如果想让它向后指，可能需要 180度或保持默认)
                    // 假设列2原素材是朝左的，我们旋转角是朝向后方的
                    ctx.drawImage(this.assets.cats, 2 * spriteSize, row * spriteSize, spriteSize, spriteSize, -drawW / 2, -drawH / 2, drawW, drawH);
                    ctx.restore();
                } else {
                    // 身体 - 根据前后节方向旋转
                    const next = gs.snake[i - 1];
                    const dx = next.x - segment.x;
                    const dy = next.y - segment.y;

                    ctx.save();
                    ctx.translate(px + this.cellWidth / 2, py + this.cellHeight / 2);
                    // 如果 dy 不为 0，说明是垂直移动，身体需要旋转 90 度
                    if (dy !== 0) {
                        ctx.rotate(Math.PI / 2);
                    }
                    // 列索引 1 = 身
                    ctx.drawImage(this.assets.cats, 1 * spriteSize, row * spriteSize, spriteSize, spriteSize, -drawW / 2, -drawH / 2, drawW, drawH);
                    ctx.restore();
                }
            } else {
                // 降级：绘制圆角块
                ctx.fillStyle = colorMap[segment.color]?.hex || '#FF0000';
                this.roundRect(ctx, px + 1, py + 1, this.cellWidth - 2, this.cellHeight - 2, 4);
                ctx.fill();
            }
        }
        ctx.restore();

        // 加速时绘制速度线条效果
        if (gs.isSpeedBoost && gs.snake.length > 0) {
            this.renderSpeedLines(ctx);
        }
    }

    // 专业穿风速度线效果
    renderSpeedLines(ctx) {
        const gs = this.gameState;
        if (gs.snake.length === 0) return;

        // 使用蛇尾位置
        const tail = gs.snake[gs.snake.length - 1];
        const centerX = this.gameX + tail.x * this.cellWidth + this.cellWidth / 2;
        const centerY = this.gameY + tail.y * this.cellHeight + this.cellHeight / 2;
        const dir = gs.direction;
        const time = Date.now();

        ctx.save();

        // 左右各一条风线
        for (let i = 0; i < 2; i++) {
            const side = i === 0 ? 1 : -1; // 左右两侧
            const phase = (time / 15) % 100;
            const alpha = 0.6 * (1 - phase / 100);
            const length = 15 + phase * 0.4;

            let startX, startY, endX, endY;
            // 使用格子的一半大小，使风线从尾巴边缘开始
            const sideOffset = side * (this.cellWidth / 2 - 2);

            if (dir.x !== 0) {
                // 水平移动：风线从尾巴边缘向后延伸
                startX = centerX - dir.x * (this.cellWidth / 2);
                startY = centerY + sideOffset;
                endX = startX - dir.x * length;
                endY = startY;
            } else {
                // 垂直移动：风线从尾巴边缘向后延伸
                startX = centerX + sideOffset;
                startY = centerY - dir.y * (this.cellHeight / 2);
                endX = startX;
                endY = startY - dir.y * length;
            }

            // 渐变风线
            const gradient = ctx.createLinearGradient(startX, startY, endX, endY);
            gradient.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
            gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

            ctx.strokeStyle = gradient;
            ctx.lineWidth = 1.5;
            ctx.lineCap = 'round';

            ctx.beginPath();
            ctx.moveTo(startX, startY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
        }

        ctx.restore();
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
        this.drawGradientButton(ctx, centerX - btnW / 2, btnY, btnW, btnH, ['#6366F1', '#8B5CF6'], '返回');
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
        const maxLevelId = 12;
        const isLastLevel = this.levelId >= maxLevelId;
        let title = '游戏结束';
        if (this.isLevelComplete) {
            title = isLastLevel ? '🏆 恭喜通关！' : '🎉 关卡完成！';
        }
        ctx.fillText(title, centerX, iconY + 32);

        // 原因
        ctx.font = 'bold 12px sans-serif'; // 稍微调大字号
        // 胜利使用亮绿色，失败使用亮粉红色
        ctx.fillStyle = this.isLevelComplete ? '#4ade80' : '#fb7185';

        // 多行支持 (防止台词过长超出面板)
        const reasonText = this.gameOverReason;
        const maxTextWidth = panelW - 40;
        const lines = this.wrapText(ctx, reasonText, maxTextWidth, 'bold 10px sans-serif');

        let reasonY = iconY + 52;
        lines.forEach(line => {
            ctx.fillText(line, centerX, reasonY);
            reasonY += 16;
        });

        // 统计信息 (2x2网格)
        const boxW = 110;
        const boxH = 45;
        const boxGap = 4;
        const boxStartX = centerX - boxW - boxGap / 2;
        const boxStartY = iconY + 65;

        const statsData = [
            { label: '得分', value: stats.score },
            { label: '关卡', value: this.isEndless ? '∞' : stats.level },
            { label: '猫的长度', value: stats.snakeLength },
            { label: '吃到的物品', value: stats.foodEaten }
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
        ctx.fillText(this.gameState.cyclesCompleted || 0, centerX, cyclesY + 14);
        ctx.font = '9px sans-serif';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillText('完成的颜色循环', centerX, cyclesY + 30);

        // 按钮
        this.gameOverButtons.forEach(btn => {
            this.drawGradientButton(ctx, btn.x, btn.y, btn.w, btn.h, btn.colors, btn.text, btn.icon);
        });
    }

    wrapText(ctx, text, maxWidth, font) {
        ctx.font = font;
        const words = text ? text.split('') : [];
        const lines = [];
        let currentLine = '';

        words.forEach(char => {
            const testLine = currentLine + char;
            if (ctx.measureText(testLine).width > maxWidth) {
                lines.push(currentLine);
                currentLine = char;
            } else {
                currentLine = testLine;
            }
        });
        if (currentLine) lines.push(currentLine);
        return lines;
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
                const deadZone = 5; // 死区减小，从 10 降到 5，更易触发
                const directionLockThreshold = 0.2; // 方向锁定阈值降低，从 0.5 降到 0.3，灵敏度更高

                if (distance > maxRadius) {
                    const ratio = maxRadius / distance;
                    this.joystick.knobX = dx * ratio;
                    this.joystick.knobY = dy * ratio;
                } else {
                    this.joystick.knobX = dx;
                    this.joystick.knobY = dy;
                }

                // 只有超过死区才更新方向
                if (distance > deadZone) {
                    const absDx = Math.abs(dx);
                    const absDy = Math.abs(dy);
                    const ratio = Math.max(absDx, absDy) / (absDx + absDy);

                    // 方向锁定：只有明显偏向一个方向时才切换
                    if (ratio > directionLockThreshold) {
                        let newDirection;
                        if (absDx > absDy) {
                            newDirection = { x: dx > 0 ? 1 : -1, y: 0 };
                        } else {
                            newDirection = { x: 0, y: dy > 0 ? 1 : -1 };
                        }

                        // 防止快速切换：只有方向真正改变时才更新
                        const currentDir = this.gameState.direction;
                        if (newDirection.x !== currentDir.x || newDirection.y !== currentDir.y) {
                            this.gameState.setDirection(newDirection);
                        }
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
        // 停止加速等游戏状态，音乐由 SceneManager 协调
    }
}
