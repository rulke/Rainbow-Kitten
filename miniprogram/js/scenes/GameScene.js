/**
 * 游戏场景 - 核心游戏逻辑和渲染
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

        // UI按钮
        this.createButtons();

        // 时间跟踪
        this.lastTime = Date.now();

        // 播放背景音乐
        this.main.audioManager.playBgm();
    }

    calculateGameArea() {
        // 游戏画布尺寸 (保持16:6的宽高比)
        const gs = this.gameState;
        const aspectRatio = gs.canvasWidth / gs.canvasHeight;

        // 计算游戏区域大小 (留出HUD空间)
        const maxWidth = this.screenWidth * 0.95;
        const maxHeight = this.screenHeight * 0.8;

        if (maxWidth / maxHeight > aspectRatio) {
            this.gameHeight = maxHeight;
            this.gameWidth = maxHeight * aspectRatio;
        } else {
            this.gameWidth = maxWidth;
            this.gameHeight = maxWidth / aspectRatio;
        }

        // 居中游戏区域
        this.gameX = (this.screenWidth - this.gameWidth) / 2;
        this.gameY = (this.screenHeight - this.gameHeight) / 2 + 20;

        // 计算单元格大小
        this.cellWidth = this.gameWidth / (gs.canvasWidth / gs.gridSize);
        this.cellHeight = this.gameHeight / (gs.canvasHeight / gs.gridSize);
    }

    initTrailCanvas() {
        // 小游戏中创建离屏canvas用于痕迹渲染
        try {
            const gs = this.gameState;
            this.trailCanvas = wx.createOffscreenCanvas({
                type: '2d',
                width: this.gameWidth * 2,
                height: this.gameHeight * 2
            });
            this.trailCtx = this.trailCanvas.getContext('2d');
            this.trailCtx.scale(2, 2);
        } catch (e) {
            console.warn('离屏Canvas创建失败，禁用痕迹效果');
            this.trailCanvas = null;
            this.trailCtx = null;
        }
    }

    createButtons() {
        // 暂停按钮 (右上角)
        this.pauseButton = new Button({
            x: this.screenWidth - 50,
            y: 10,
            width: 40,
            height: 40,
            text: '⏸',
            bgColor: 'rgba(0, 0, 0, 0.3)',
            onClick: () => this.togglePause()
        });

        // 暂停菜单按钮
        this.pauseMenuButtons = [];
        this.gameOverButtons = [];
    }

    createPauseMenuButtons() {
        const centerX = this.screenWidth / 2;
        const centerY = this.screenHeight / 2;
        const btnWidth = 120;
        const btnHeight = 40;

        this.pauseMenuButtons = [
            new Button({
                x: centerX - btnWidth / 2,
                y: centerY - 30,
                width: btnWidth,
                height: btnHeight,
                text: '继续游戏',
                bgColor: 'rgba(16, 185, 129, 0.9)',
                onClick: () => this.resumeGame()
            }),
            new Button({
                x: centerX - btnWidth / 2,
                y: centerY + 20,
                width: btnWidth,
                height: btnHeight,
                text: '重新开始',
                bgColor: 'rgba(59, 130, 246, 0.9)',
                onClick: () => this.restartGame()
            }),
            new Button({
                x: centerX - btnWidth / 2,
                y: centerY + 70,
                width: btnWidth,
                height: btnHeight,
                text: '返回主菜单',
                bgColor: 'rgba(107, 114, 128, 0.9)',
                onClick: () => this.quitToMenu()
            })
        ];
    }

    createGameOverButtons() {
        const centerX = this.screenWidth / 2;
        const centerY = this.screenHeight / 2 + 60;
        const btnWidth = 100;
        const btnHeight = 36;
        const gap = 15;

        this.gameOverButtons = [
            new Button({
                x: centerX - btnWidth - gap / 2,
                y: centerY,
                width: btnWidth,
                height: btnHeight,
                text: '再来一次',
                bgColor: 'rgba(16, 185, 129, 0.9)',
                onClick: () => this.restartGame()
            }),
            new Button({
                x: centerX + gap / 2,
                y: centerY,
                width: btnWidth,
                height: btnHeight,
                text: '返回菜单',
                bgColor: 'rgba(107, 114, 128, 0.9)',
                onClick: () => this.quitToMenu()
            })
        ];

        // 如果有下一关，添加下一关按钮
        if (this.isLevelComplete && !this.isEndless) {
            const nextLevelId = this.levelId + 1;
            if (levelData.find(l => l.id === nextLevelId)) {
                this.gameOverButtons.push(new Button({
                    x: centerX - btnWidth / 2,
                    y: centerY + 50,
                    width: btnWidth,
                    height: btnHeight,
                    text: '下一关',
                    bgColor: 'rgba(139, 92, 246, 0.9)',
                    onClick: () => this.nextLevel()
                }));
            }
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
        // 重置游戏状态
        if (this.isEndless) {
            this.gameState.initEndlessMode();
        } else {
            this.gameState.initLevel(this.levelId);
        }

        // 清除痕迹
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

        // 更新游戏状态
        const result = this.gameState.update(dt);

        if (result) {
            if (result.collision) {
                this.handleGameOver(result.reason);
                return;
            }

            if (result.ate) {
                this.main.audioManager.playSound('eat');

                // 触感反馈
                if (wx.vibrateShort) {
                    wx.vibrateShort({ type: 'light' });
                }

                if (result.levelComplete) {
                    this.handleLevelComplete();
                    return;
                }
            }

            // 绘制新痕迹
            if (result.newTrail && this.trailCtx) {
                this.drawNewTrail(result.newTrail);
            }
        }
    }

    drawNewTrail(trail) {
        if (!this.trailCtx) return;
        const ctx = this.trailCtx;

        // 彩虹色调色板
        const rainbowColors = [
            'rgba(255, 0, 0, 0.32)',
            'rgba(255, 127, 0, 0.32)',
            'rgba(255, 255, 0, 0.32)',
            'rgba(0, 255, 0, 0.32)',
            'rgba(0, 255, 255, 0.32)',
            'rgba(0, 127, 255, 0.32)',
            'rgba(0, 0, 255, 0.32)',
            'rgba(139, 0, 255, 0.32)',
            'rgba(255, 0, 255, 0.32)',
            'rgba(255, 0, 127, 0.32)'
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

    render(ctx) {
        // 绘制渐变背景
        const gradient = ctx.createLinearGradient(0, 0, this.screenWidth, this.screenHeight);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#4a1942');
        gradient.addColorStop(1, '#1a1a2e');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 绘制HUD
        this.renderHUD(ctx);

        // 绘制游戏区域背景
        this.renderGameBackground(ctx);

        // 绘制痕迹
        if (this.trailCanvas) {
            ctx.drawImage(this.trailCanvas, this.gameX, this.gameY, this.gameWidth, this.gameHeight);
        }

        // 绘制食物
        this.renderFoods(ctx);

        // 绘制蛇
        this.renderSnake(ctx);

        // 绘制摇杆
        this.renderJoystick(ctx);

        // 绘制加速按钮
        this.renderSpeedButton(ctx);

        // 绘制暂停按钮
        this.pauseButton.render(ctx);

        // 绘制暂停菜单
        if (this.isPaused) {
            this.renderPauseMenu(ctx);
        }

        // 绘制游戏结束界面
        if (this.isGameOver) {
            this.renderGameOverScreen(ctx);
        }
    }

    renderHUD(ctx) {
        const gs = this.gameState;
        const targetColor = gs.getCurrentTargetColor();

        // 顶部HUD背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, this.screenWidth, 50);

        // 分数
        ctx.font = 'bold 20px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`分数: ${gs.score}`, 20, 25);

        // 关卡/模式
        const modeText = this.isEndless ? '无尽模式' : `第${this.levelId}关`;
        ctx.fillText(modeText, 150, 25);

        // 目标颜色指示
        ctx.fillText('目标:', 280, 25);
        ctx.fillStyle = colorMap[targetColor]?.hex || '#FFF';
        ctx.beginPath();
        ctx.arc(340, 25, 12, 0, Math.PI * 2);
        ctx.fill();

        // 颜色顺序
        ctx.font = '14px sans-serif';
        ctx.fillStyle = '#999';
        ctx.fillText('顺序:', 370, 25);
        let orderX = 410;
        gs.colorOrder.forEach((color, index) => {
            ctx.fillStyle = colorMap[color]?.hex || '#FFF';
            ctx.globalAlpha = index === gs.currentColorIndex ? 1 : 0.4;
            ctx.beginPath();
            ctx.arc(orderX, 25, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
            orderX += 22;
        });
    }

    renderGameBackground(ctx) {
        ctx.save();

        // 游戏区域背景
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(this.gameX, this.gameY, this.gameWidth, this.gameHeight);

        // 网格线
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;

        // 垂直线
        for (let x = 0; x <= this.gameWidth; x += this.cellWidth) {
            ctx.beginPath();
            ctx.moveTo(this.gameX + x, this.gameY);
            ctx.lineTo(this.gameX + x, this.gameY + this.gameHeight);
            ctx.stroke();
        }

        // 水平线
        for (let y = 0; y <= this.gameHeight; y += this.cellHeight) {
            ctx.beginPath();
            ctx.moveTo(this.gameX, this.gameY + y);
            ctx.lineTo(this.gameX + this.gameWidth, this.gameY + y);
            ctx.stroke();
        }

        ctx.restore();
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

            // 绘制食物圆形
            ctx.fillStyle = colorMap[food.color]?.hex || '#FFF';
            ctx.beginPath();
            ctx.arc(0, 0, this.cellWidth / 2 - 1, 0, Math.PI * 2);
            ctx.fill();

            // 高光效果
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(-this.cellWidth / 5, -this.cellHeight / 5, this.cellWidth / 5, 0, Math.PI * 2);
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
            ctx.fillRect(x, y, this.cellWidth - 1, this.cellHeight - 1);

            // 头部高光
            if (index === 0) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fillRect(
                    x + this.cellWidth * 0.3,
                    y + this.cellHeight * 0.3,
                    this.cellWidth * 0.4,
                    this.cellHeight * 0.4
                );
            }
        });
    }

    renderJoystick(ctx) {
        if (!this.joystick.visible) return;

        // 摇杆底座
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.arc(this.joystick.baseX, this.joystick.baseY, 50, 0, Math.PI * 2);
        ctx.fill();

        // 摇杆球
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(
            this.joystick.baseX + this.joystick.knobX,
            this.joystick.baseY + this.joystick.knobY,
            25, 0, Math.PI * 2
        );
        ctx.fill();
    }

    renderSpeedButton(ctx) {
        if (!this.speedButton.visible) return;

        ctx.fillStyle = this.speedButton.pressed
            ? 'rgba(255, 100, 100, 0.6)'
            : 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.arc(this.speedButton.baseX, this.speedButton.baseY, 40, 0, Math.PI * 2);
        ctx.fill();

        // 闪电图标
        ctx.font = 'bold 24px sans-serif';
        ctx.fillStyle = '#FFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡', this.speedButton.baseX, this.speedButton.baseY);
    }

    renderPauseMenu(ctx) {
        // 半透明遮罩
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 标题
        ctx.font = 'bold 32px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('游戏暂停', this.screenWidth / 2, this.screenHeight / 2 - 80);

        // 按钮
        this.pauseMenuButtons.forEach(btn => btn.render(ctx));
    }

    renderGameOverScreen(ctx) {
        // 半透明遮罩
        ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        const centerX = this.screenWidth / 2;
        const centerY = this.screenHeight / 2 - 40;

        // 标题
        ctx.font = 'bold 36px sans-serif';
        ctx.fillStyle = this.isLevelComplete ? '#5CD85C' : '#FF6B6B';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.isLevelComplete ? '🎉 关卡完成！' : '💀 游戏结束', centerX, centerY - 60);

        // 原因
        ctx.font = '18px sans-serif';
        ctx.fillStyle = '#CCCCCC';
        ctx.fillText(this.gameOverReason, centerX, centerY - 20);

        // 统计信息
        const stats = this.gameState.getStats();
        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(`得分: ${stats.score}   蛇长: ${stats.snakeLength}   吃掉: ${stats.foodEaten}`, centerX, centerY + 20);

        // 按钮
        this.gameOverButtons.forEach(btn => btn.render(ctx));
    }

    onTouchStart(e) {
        const touch = e.touches[0];
        const x = touch.clientX;
        const y = touch.clientY;

        // 检查UI按钮
        if (this.pauseButton.handleTouch(x, y)) return;

        if (this.isPaused) {
            for (const btn of this.pauseMenuButtons) {
                if (btn.handleTouch(x, y)) return;
            }
            return;
        }

        if (this.isGameOver) {
            for (const btn of this.gameOverButtons) {
                if (btn.handleTouch(x, y)) return;
            }
            return;
        }

        // 左半屏 - 摇杆
        if (x < this.screenWidth / 2) {
            this.joystick.visible = true;
            this.joystick.baseX = x;
            this.joystick.baseY = y;
            this.joystick.centerX = x;
            this.joystick.centerY = y;
            this.joystick.knobX = 0;
            this.joystick.knobY = 0;
        }
        // 右半屏 - 加速
        else {
            this.speedButton.visible = true;
            this.speedButton.baseX = x;
            this.speedButton.baseY = y;
            this.speedButton.pressed = true;
            this.gameState.setSpeedBoost(true);
        }
    }

    onTouchMove(e) {
        if (this.isPaused || this.isGameOver) return;

        const touch = e.changedTouches[0];
        const x = touch.clientX;
        const y = touch.clientY;

        // 更新摇杆
        if (this.joystick.visible && x < this.screenWidth / 2) {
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

            // 计算方向
            if (distance > 10) {
                if (Math.abs(dx) > Math.abs(dy)) {
                    this.gameState.setDirection({ x: dx > 0 ? 1 : -1, y: 0 });
                } else {
                    this.gameState.setDirection({ x: 0, y: dy > 0 ? 1 : -1 });
                }
            }
        }
    }

    onTouchEnd(e) {
        // 隐藏摇杆
        if (this.joystick.visible) {
            this.joystick.visible = false;
            this.joystick.knobX = 0;
            this.joystick.knobY = 0;
        }

        // 隐藏加速按钮
        if (this.speedButton.visible) {
            this.speedButton.visible = false;
            this.speedButton.pressed = false;
            this.gameState.setSpeedBoost(false);
        }
    }

    destroy() {
        this.main.audioManager.stopBgm();
    }
}
