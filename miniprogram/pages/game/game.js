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
        gameOverReason: '',

        // 蛇长度和食物统计
        snakeLength: 3,
        foodEaten: 0,

        // 颜色相关
        colorOrder: [],
        currentColorIndex: 0,
        currentTargetColorHex: '#FF0000',
        currentTargetColorName: '红',
        colorMap: colorMap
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

                // 计算网格尺寸适配
                this.calculateGridSize();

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

        const loop = () => {
            if (this.gameState.isGameOver || this.gameState.isPaused) {
                return;
            }

            // 更新游戏状态
            const result = this.gameState.moveSnake();

            if (result.collision) {
                this.handleGameOver(result.reason);
                return;
            }

            if (result.ate) {
                audioManager.playEat();
                this.updateUIData();

                if (result.levelComplete) {
                    this.handleLevelComplete();
                    return;
                }
            }

            // 更新食物动画
            this.gameState.updateFoods();

            // 绘制游戏
            this.drawGame();

            // 继续循环
            this.gameLoopTimer = setTimeout(loop, this.gameState.gameSpeed);
        };

        loop();
    },

    // 停止游戏循环
    stopGameLoop() {
        if (this.gameLoopTimer) {
            clearTimeout(this.gameLoopTimer);
            this.gameLoopTimer = null;
        }
    },

    // 更新UI数据
    updateUIData() {
        const gs = this.gameState;
        const targetColor = gs.getCurrentTargetColor();

        this.setData({
            score: gs.score,
            colorOrder: gs.colorOrder,
            currentColorIndex: gs.currentColorIndex,
            currentTargetColorHex: colorMap[targetColor]?.hex || '#FF0000',
            currentTargetColorName: colorMap[targetColor]?.name || '红',
            snakeLength: gs.snake.length,
            foodEaten: gs.totalFoodEaten,
            isSpeedBoost: gs.isSpeedBoost
        });
    },

    // 绘制游戏
    drawGame() {
        if (!this.ctx) return;

        const ctx = this.ctx;
        const gs = this.gameState;

        // 清除画布
        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

        // 绘制半透明背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

        // 绘制网格
        this.drawGrid();

        // 绘制痕迹
        this.drawTrail();

        // 绘制食物
        this.drawFoods();

        // 绘制蛇
        this.drawSnake();
    },

    // 绘制网格
    drawGrid() {
        const ctx = this.ctx;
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

    // 绘制痕迹
    drawTrail() {
        if (!this.trailCtx) return;

        const ctx = this.trailCtx;
        const gs = this.gameState;

        ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

        Object.values(gs.trailGrid).forEach(grid => {
            const hue = (grid.counter * 5) % 360;
            ctx.fillStyle = `hsla(${hue}, 100%, 50%, ${grid.opacity})`;
            ctx.fillRect(
                grid.x * this.cellWidth,
                grid.y * this.cellHeight,
                this.cellWidth - 1,
                this.cellHeight - 1
            );
        });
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

            // 绘制食物圆形
            ctx.fillStyle = colorMap[food.color].hex;
            ctx.beginPath();
            ctx.arc(0, 0, this.cellWidth / 2 - 2, 0, Math.PI * 2);
            ctx.fill();

            // 高光
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(-this.cellWidth / 6, -this.cellHeight / 6, this.cellWidth / 6, 0, Math.PI * 2);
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

    // 方向键事件
    onDpadUp() {
        this.gameState.setDirection({ x: 0, y: -1 });
    },

    onDpadDown() {
        this.gameState.setDirection({ x: 0, y: 1 });
    },

    onDpadLeft() {
        this.gameState.setDirection({ x: -1, y: 0 });
    },

    onDpadRight() {
        this.gameState.setDirection({ x: 1, y: 0 });
    },

    onDpadEnd() {
        // 方向键释放（可添加视觉反馈）
    },

    // 加速按钮事件
    onSpeedStart() {
        this.gameState.setSpeedBoost(true);
        this.setData({ isSpeedBoost: true });

        // 重启游戏循环以应用新速度
        if (!this.gameState.isPaused && !this.gameState.isGameOver) {
            this.stopGameLoop();
            this.startGameLoop();
        }
    },

    onSpeedEnd() {
        this.gameState.setSpeedBoost(false);
        this.setData({ isSpeedBoost: false });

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
            hasNextLevel: hasNext
        });
    }
});
