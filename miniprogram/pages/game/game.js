// pages/game/game.js
const GameState = require('../../utils/game-state');
const audioManager = require('../../utils/audio-manager');
const { colorMap, levelData, GRID_SIZE } = require('../../utils/constants');

Page({
    data: {
        // 游戏状态
        score: 0,
        currentLevel: 1,
        isEndless: false,
        isPaused: false,
        isGameOver: false,
        isLevelComplete: false,
        isSpeedBoost: false,
        hasNextLevel: false,
        isSpeedBoost: false,
        hasNextLevel: false,
        gameOverReason: '',
        isLowEnd: false,

        // 蛇长度和食物统计
        snakeLength: 3,
        foodEaten: 0,
        colorCycles: 0,

        // 颜色相关
        colorOrder: [],
        currentColorIndex: 0,
        currentTargetColorHex: '#FF0000',
        currentTargetColorName: '红',
        colorMap: colorMap,
        foodCounts: [], // 各颜色食物剩余数量

        // 虚拟摇杆状态
        joystickData: {
            x: 0,
            y: 0,
            angle: 0,
            transition: 'none'
        },
        joystickVisible: false,
        joystickBaseX: 0,
        joystickBaseY: 0,

        // 加速按钮动态位置
        speedVisible: false,
        speedBaseX: 0,
        speedBaseY: 0,

        // 设置相关
        musicEnabled: true,
        soundEnabled: true,
        volume: 70,
        volumePercent: 70,
        showSettings: false
    },


    // Canvas相关
    canvas: null,
    ctx: null,
    trailCanvas: null,
    trailCtx: null,
    gameState: null,
    gameLoopTimer: null,
    dpr: 1,

    onLoad(options) {
        // 初始化游戏状态
        this.gameState = new GameState();

        // 解析参数
        if (options.mode === 'endless') {
            this.setData({ isEndless: true });
            this.gameState.initEndlessMode();
        } else {
            const levelId = parseInt(options.level) || 1;
            this.setData({ currentLevel: levelId });
            this.gameState.initLevel(levelId);
        }

        // Detect device performance
        const sysInfo = wx.getSystemInfoSync();
        // benchmarkLevel: -1: unknown, 1-50: low, >50: high
        // Using a conservative threshold or checking model specific info
        let isLowEnd = false;
        if (sysInfo.benchmarkLevel > 0 && sysInfo.benchmarkLevel < 25) {
            isLowEnd = true;
        }

        this.setData({
            isLowEnd: isLowEnd
        });

        // 加载音频设置
        const app = getApp();
        const { audioSettings } = app.globalData;
        this.setData({
            musicEnabled: audioSettings.musicEnabled,
            soundEnabled: audioSettings.soundEnabled,
            volume: Math.round(audioSettings.volume * 100),
            volumePercent: Math.round(audioSettings.volume * 100)
        });

        // 更新UI数据
        this.updateUIData();
    },

    onReady() {
        // 初始化Canvas
        this.initCanvas();
        // 初始化音频
        audioManager.init();
    },

    onUnload() {
        // 清理资源
        this.stopGameLoop();
        audioManager.stopBgm();
    },

    // 初始化Canvas
    initCanvas() {
        const query = wx.createSelectorQuery();

        // 获取系统信息
        const sysInfo = wx.getSystemInfoSync();
        this.dpr = sysInfo.pixelRatio;

        // 初始化游戏画布
        query.select('#gameCanvas')
            .fields({ node: true, size: true })
            .exec((res) => {
                if (!res[0]) {
                    console.error('未找到游戏画布');
                    return;
                }

                const canvas = res[0].node;
                const ctx = canvas.getContext('2d');

                // 设置画布尺寸
                canvas.width = res[0].width * this.dpr;
                canvas.height = res[0].height * this.dpr;
                ctx.scale(this.dpr, this.dpr);

                this.canvas = canvas;
                this.ctx = ctx;
                this.canvasWidth = res[0].width;
                this.canvasHeight = res[0].height;

                // 创建离屏Canvas用于缓存背景
                this.bgCanvas = wx.createOffscreenCanvas({ type: '2d', width: this.canvasWidth * this.dpr, height: this.canvasHeight * this.dpr });
                this.bgCtx = this.bgCanvas.getContext('2d');
                this.bgCtx.scale(this.dpr, this.dpr);

                // 计算网格尺寸适配
                this.calculateGridSize();

                // 计算网格尺寸适配
                this.calculateGridSize();

                // 预渲染背景网格
                this.drawGrid();

                // 初始化痕迹画布
                this.initTrailCanvas();
            });
    },

    // 初始化痕迹画布
    initTrailCanvas() {
        const query = wx.createSelectorQuery();
        query.select('#trailCanvas')
            .fields({ node: true, size: true })
            .exec((res) => {
                if (!res[0]) {
                    console.error('未找到痕迹画布');
                    return;
                }

                const canvas = res[0].node;
                const ctx = canvas.getContext('2d');

                canvas.width = res[0].width * this.dpr;
                canvas.height = res[0].height * this.dpr;
                ctx.scale(this.dpr, this.dpr);

                this.trailCanvas = canvas;
                this.trailCtx = ctx;

                // Canvas初始化完成，开始游戏
                this.startGame();
            });
    },

    // 重置痕迹画布
    resetTrailCanvas() {
        if (this.trailCtx) {
            this.trailCtx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
        }
    },

    // 计算网格尺寸以适配屏幕
    calculateGridSize() {
        const gs = this.gameState;
        // 根据画布尺寸计算实际网格大小
        this.gridWidth = Math.floor(this.canvasWidth / GRID_SIZE);
        this.gridHeight = Math.floor(this.canvasHeight / GRID_SIZE);
        this.cellWidth = this.canvasWidth / (gs.canvasWidth / gs.gridSize);
        this.cellHeight = this.canvasHeight / (gs.canvasHeight / gs.gridSize);
    },

    // 开始游戏
    startGame() {
        // 播放背景音乐
        audioManager.playBgm();

        // 开始游戏循环
        this.startGameLoop();
    },

    // 开始游戏循环
    startGameLoop() {
        this.stopGameLoop();

        let lastTime = Date.now();

        const loop = () => {
            if (this.gameState.isGameOver || this.gameState.isPaused) {
                return;
            }

            const now = Date.now();
            const dt = now - lastTime;
            lastTime = now;

            // 更新游戏状态 (使用Delta Time)
            const result = this.gameState.update(dt);

            // 如果发生移动，处理结果
            if (result) {
                if (result.collision) {
                    this.handleGameOver(result.reason);
                    return;
                }

                if (result.ate) {
                    audioManager.playEat();
                    this.updateUIData();

                    // 触感反馈 (如果支持)
                    if (wx.vibrateShort) wx.vibrateShort({ type: 'light' });

                    if (result.levelComplete) {
                        this.handleLevelComplete();
                        return;
                    }
                }

                // 绘制新痕迹 (增量渲染)
                if (result.newTrail) {
                    this.drawNewTrail(result.newTrail);
                }
            }

            // 绘制游戏
            this.drawGame();

            // 继续循环
            this.gameLoopTimer = this.canvas.requestAnimationFrame(loop);
        };

        this.gameLoopTimer = this.canvas.requestAnimationFrame(loop);
    },

    // 停止游戏循环
    stopGameLoop() {
        if (this.gameLoopTimer && this.canvas) {
            this.canvas.cancelAnimationFrame(this.gameLoopTimer);
            this.gameLoopTimer = null;
        }
    },

    // 更新UI数据
    updateUIData() {
        const gs = this.gameState;
        const targetColor = gs.getCurrentTargetColor();

        // 计算各颜色食物剩余数量
        const foodColorCounts = {};
        gs.foods.forEach(food => {
            if (!foodColorCounts[food.color]) {
                foodColorCounts[food.color] = 0;
            }
            foodColorCounts[food.color]++;
        });

        // 根据当前关卡颜色顺序生成显示数据
        const foodCounts = gs.colorOrder.map(color => ({
            color: color,
            hex: colorMap[color]?.hex || '#FFF',
            count: foodColorCounts[color] || 0
        }));

        this.setData({
            score: gs.score,
            colorOrder: gs.colorOrder,
            currentColorIndex: gs.currentColorIndex,
            currentTargetColorHex: colorMap[targetColor]?.hex || '#FF0000',
            currentTargetColorName: colorMap[targetColor]?.name || '红',
            snakeLength: gs.snake.length,
            foodEaten: gs.totalFoodEaten,
            isSpeedBoost: gs.isSpeedBoost,
            foodCounts: foodCounts
        });
    },

    // 绘制游戏
    drawGame() {
        if (!this.ctx) return;

        const ctx = this.ctx;
        const gs = this.gameState;

        // 清除画布
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

        // 绘制缓存的背景网格
        if (this.bgCanvas) {
            ctx.drawImage(this.bgCanvas, 0, 0, this.canvasWidth, this.canvasHeight);
        } else {
            // 降级：如果没有离屏Canvas，直接清除
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        }

        // 注意：痕迹现在是增量绘制到 trailCanvas，不需要每帧重绘
        // this.drawTrail();

        // 绘制食物
        this.drawFoods();

        // 绘制蛇
        this.drawSnake();
    },

    // 绘制并缓存网格背景
    drawGrid() {
        if (!this.bgCtx) return;
        const ctx = this.bgCtx;

        // 绘制背景色
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

        // 绘制网格线
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;

        // 垂直线
        for (let x = 0; x <= this.canvasWidth; x += this.cellWidth) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvasHeight);
            ctx.stroke();
        }

        // 水平线
        for (let y = 0; y <= this.canvasHeight; y += this.cellHeight) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvasWidth, y);
            ctx.stroke();
        }
    },

    // 绘制新痕迹 (增量) - 水彩笔效果
    drawNewTrail(trail) {
        if (!this.trailCtx) return;
        const ctx = this.trailCtx;

        // 纯净彩虹色调色板 - 只包含鲜艳的彩虹色
        const rainbowColors = [
            'rgba(255, 0, 0, 0.32)',      // 红
            'rgba(255, 127, 0, 0.32)',    // 橙
            'rgba(255, 255, 0, 0.32)',    // 黄
            'rgba(0, 255, 0, 0.32)',      // 绿
            'rgba(0, 255, 255, 0.32)',    // 青
            'rgba(0, 127, 255, 0.32)',    // 天蓝
            'rgba(0, 0, 255, 0.32)',      // 蓝
            'rgba(139, 0, 255, 0.32)',    // 紫
            'rgba(255, 0, 255, 0.32)',    // 洋红
            'rgba(255, 0, 127, 0.32)'     // 玫红
        ];

        // 快速循环切换颜色 - 每3个格子换一个颜色
        const colorIndex = Math.floor(trail.counter / 3) % rainbowColors.length;

        ctx.fillStyle = rainbowColors[colorIndex];
        ctx.fillRect(
            trail.x * this.cellWidth,
            trail.y * this.cellHeight,
            this.cellWidth - 1,
            this.cellHeight - 1
        );
    },

    // 绘制食物
    drawFoods() {
        const ctx = this.ctx;
        const gs = this.gameState;

        gs.foods.forEach(food => {
            ctx.save();

            ctx.translate(
                food.x * this.cellWidth + this.cellWidth / 2,
                food.y * this.cellHeight + this.cellHeight / 2
            );
            ctx.scale(food.scale, food.scale);
            ctx.globalAlpha = food.opacity;

            // 绘制食物圆形 - 增大尺寸匹配格子
            ctx.fillStyle = colorMap[food.color].hex;
            ctx.beginPath();
            ctx.arc(0, 0, this.cellWidth / 2, 0, Math.PI * 2); // 移除-2，完整填充格子
            ctx.fill();

            // 高光
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(-this.cellWidth / 5, -this.cellHeight / 5, this.cellWidth / 5, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        });
    },

    // 绘制蛇
    drawSnake() {
        const ctx = this.ctx;
        const gs = this.gameState;

        gs.snake.forEach((segment, index) => {
            const color = colorMap[segment.color]?.hex || '#FF0000';

            ctx.fillStyle = color;
            ctx.fillRect(
                segment.x * this.cellWidth,
                segment.y * this.cellHeight,
                this.cellWidth - 1,
                this.cellHeight - 1
            );

            // 头部高光
            if (index === 0) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fillRect(
                    segment.x * this.cellWidth + this.cellWidth * 0.3,
                    segment.y * this.cellHeight + this.cellHeight * 0.3,
                    this.cellWidth * 0.4,
                    this.cellHeight * 0.4
                );
            }
        });
    },


    onJoystickStart(e) {
        const touch = e.changedTouches[0]; // 使用changedTouches支持多点触控

        // 使用相对于触摸区域的坐标
        // 触摸区域是左下角，bottom:0, height:50%
        const screenHeight = wx.getSystemInfoSync().windowHeight;
        const safeAreaLeft = 60;
        const touchZoneTop = screenHeight / 2; // 触摸区域顶部在屏幕中间

        const relativeX = touch.clientX - safeAreaLeft;
        const relativeY = touch.clientY - touchZoneTop;

        // 记录触摸位置作为摇杆中心（用于计算移动偏移）
        this.joystickCenterX = touch.clientX;
        this.joystickCenterY = touch.clientY;

        // 显示摇杆并设置位置
        this.setData({
            joystickVisible: true,
            joystickBaseX: relativeX,
            joystickBaseY: relativeY,
            'joystickData.transition': 'none'
        });
    },

    onJoystickMove(e) {
        const touch = e.changedTouches[0]; // 使用changedTouches支持多点触控
        const dx = touch.clientX - this.joystickCenterX;
        const dy = touch.clientY - this.joystickCenterY;

        // 限制最大半径 (例如 40px)
        const maxRadius = 40;
        const distance = Math.sqrt(dx * dx + dy * dy);
        let moveX = dx;
        let moveY = dy;

        if (distance > maxRadius) {
            const ratio = maxRadius / distance;
            moveX = dx * ratio;
            moveY = dy * ratio;
        }

        // 更新 UI
        this.setData({
            'joystickData.x': moveX,
            'joystickData.y': moveY
        });

        // 计算方向
        if (distance > 10) { // 死区
            if (Math.abs(dx) > Math.abs(dy)) {
                // 水平
                if (dx > 0) this.gameState.setDirection({ x: 1, y: 0 }); // Right
                else this.gameState.setDirection({ x: -1, y: 0 }); // Left
            } else {
                // 垂直
                if (dy > 0) this.gameState.setDirection({ x: 0, y: 1 }); // Down
                else this.gameState.setDirection({ x: 0, y: -1 }); // Up
            }
        }
    },

    onJoystickEnd() {
        // 回弹并隐藏摇杆
        this.setData({
            joystickVisible: false,
            'joystickData.x': 0,
            'joystickData.y': 0,
            'joystickData.transition': 'all 0.2s ease-out'
        });
    },

    // 加速按钮事件 - 动态位置
    onSpeedStart(e) {
        const touch = e.changedTouches[0]; // 使用changedTouches支持多点触控

        // 计算相对位置（右下角触摸区域）
        // 触摸区域是right:0, bottom:0, width:50%, height:50%
        const screenWidth = wx.getSystemInfoSync().windowWidth;
        const screenHeight = wx.getSystemInfoSync().windowHeight;
        const touchZoneTop = screenHeight / 2; // 触摸区域顶部在屏幕中间

        // 相对于右下角触摸区域的坐标
        const relativeX = touch.clientX - screenWidth / 2;
        const relativeY = touch.clientY - touchZoneTop;

        this.gameState.setSpeedBoost(true);
        this.setData({
            isSpeedBoost: true,
            speedVisible: true,
            speedBaseX: relativeX,
            speedBaseY: relativeY
        });

        // 重启游戏循环以应用新速度
        if (!this.gameState.isPaused && !this.gameState.isGameOver) {
            this.stopGameLoop();
            this.startGameLoop();
        }
    },

    onSpeedMove(e) {
        // 加速按钮不需要移动逻辑，只需保持按下状态
    },

    onSpeedEnd() {
        this.gameState.setSpeedBoost(false);
        this.setData({
            isSpeedBoost: false,
            speedVisible: false
        });

        // 重启游戏循环以应用原速度
        if (!this.gameState.isPaused && !this.gameState.isGameOver) {
            this.stopGameLoop();
            this.startGameLoop();
        }
    },

    // 暂停游戏
    pauseGame() {
        this.gameState.isPaused = true;
        this.stopGameLoop();
        audioManager.pauseBgm();
        this.setData({ isPaused: true });
    },

    // 继续游戏
    resumeGame() {
        this.gameState.isPaused = false;
        this.setData({ isPaused: false });
        audioManager.resumeBgm();
        this.startGameLoop();
    },

    // 切换音乐
    toggleMusic(e) {
        const enabled = e.detail.value;
        this.setData({ musicEnabled: enabled });
        audioManager.toggleMusic(enabled);
        this.saveAudioSettings();
    },

    // 切换音效
    toggleSound(e) {
        const enabled = e.detail.value;
        this.setData({ soundEnabled: enabled });
        audioManager.toggleSound(enabled);
        this.saveAudioSettings();
    },

    // 调整音量
    changeVolume(e) {
        const volume = e.detail.value;
        this.setData({
            volume: volume,
            volumePercent: volume
        });
        audioManager.setVolume(volume / 100);
        this.saveAudioSettings();
    },

    // 保存音频设置
    saveAudioSettings() {
        const app = getApp();
        app.globalData.audioSettings = {
            musicEnabled: this.data.musicEnabled,
            soundEnabled: this.data.soundEnabled,
            volume: this.data.volume / 100
        };
        app.saveSettings();
    },

    // 打开设置
    openSettings() {
        this.setData({ showSettings: true });
    },

    // 关闭设置
    closeSettings() {
        this.setData({ showSettings: false });
    },

    // 重新开始
    restartGame() {
        this.stopGameLoop();

        if (this.data.isEndless) {
            this.gameState.initEndlessMode();
        } else {
            this.gameState.initLevel(this.data.currentLevel);
        }

        this.setData({
            isPaused: false,
            isGameOver: false,
            isLevelComplete: false
        });

        this.resetTrailCanvas();
        this.updateUIData();
        this.startGame();
    },

    // 下一关
    nextLevel() {
        const nextLevelId = this.data.currentLevel + 1;
        if (levelData.find(l => l.id === nextLevelId)) {
            this.setData({ currentLevel: nextLevelId });
            this.gameState.initLevel(nextLevelId);
            this.setData({
                isPaused: false,
                isGameOver: false,
                isLevelComplete: false
            });
            this.resetTrailCanvas(); // 清除上一关的色彩痕迹
            this.updateUIData();
            this.startGame();
        }
    },

    // 退出游戏
    quitGame() {
        this.stopGameLoop();
        audioManager.stopBgm();
        wx.navigateBack();
    },

    // 处理游戏结束
    handleGameOver(reason) {
        this.gameState.isGameOver = true;
        this.stopGameLoop();
        audioManager.stopBgm();
        audioManager.playGameOver();

        const stats = this.gameState.getStats();
        this.setData({
            isGameOver: true,
            isLevelComplete: false,
            gameOverReason: reason || '游戏失败！',
            snakeLength: stats.snakeLength,
            foodEaten: stats.foodEaten,
            colorCycles: stats.cycles || 0,
            hasNextLevel: false
        });
    },

    // 处理关卡完成
    handleLevelComplete() {
        this.gameState.isGameOver = true;
        this.gameState.isLevelComplete = true;
        this.stopGameLoop();
        audioManager.stopBgm();
        audioManager.playLevelComplete();

        const stats = this.gameState.getStats();
        const nextLevelId = this.data.currentLevel + 1;
        const hasNext = !!levelData.find(l => l.id === nextLevelId);

        this.setData({
            isGameOver: true,
            isLevelComplete: true,
            gameOverReason: '恭喜你成功完成了本关卡！',
            snakeLength: stats.snakeLength,
            foodEaten: stats.foodEaten,
            colorCycles: stats.cycles || 0,
            hasNextLevel: hasNext
        });
    }
});
