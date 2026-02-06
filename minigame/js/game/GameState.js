/**
 * 游戏状态管理 - 小游戏版本 (ES6 模块)
 * 从原小程序代码迁移
 */

import { colorMap, levelData, GRID_SIZE, CANVAS_WIDTH, CANVAS_HEIGHT, SPEED_BOOST_MULTIPLIER, endlessModeConfig } from './constants';

export default class GameState {
    constructor() {
        this.reset();
    }

    reset() {
        // 游戏状态
        this.isGameOver = false;
        this.isLevelComplete = false;
        this.isPaused = false;
        this.score = 0;
        this.totalFoodEaten = 0;
        this.cyclesCompleted = 0; // 完成的颜色循环次数
        this.gameSpeed = 150;
        this.baseGameSpeed = 150;
        this.isSpeedBoost = false;
        this.gameMode = 'level'; // 'level' or 'endless'

        // 蛇的状态
        this.snake = [];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };

        // 移动累加器 (Delta Time)
        this.moveAccumulator = 0;

        // 食物状态
        this.foods = [];

        // 颜色顺序
        this.colorOrder = [];
        this.currentColorIndex = 0;

        // 关卡信息
        this.currentLevel = 1;

        // 痕迹效果
        this.trailGrid = {};
        this.trailCounter = 0;

        // 画布尺寸
        this.gridSize = GRID_SIZE;
        this.canvasWidth = CANVAS_WIDTH;
        this.canvasHeight = CANVAS_HEIGHT;

        // 无尽模式
        this.endlessMode = {
            colorCounts: {},
            activeColors: [],
            ballsEaten: 0
        };

        // 闪烁机制（高级关卡）
        this.blinkingCount = null;       // 闪烁数量限制
        this.blinkingFoodIds = [];       // 当前可闪烁的食物ID列表
        this.lastTargetColor = null;     // 上次目标颜色
        this.foodIdCounter = 0;          // 食物ID计数器
    }

    // 初始化关卡
    initLevel(levelId) {
        this.reset();

        const level = levelData.find(l => l.id === levelId);
        if (!level) {
            console.error('关卡不存在:', levelId);
            return false;
        }

        this.currentLevel = levelId;
        this.gameMode = 'level';
        this.baseGameSpeed = level.gameSpeed;
        this.gameSpeed = level.gameSpeed;
        this.colorOrder = [...level.colorOrder];
        this.currentColorIndex = 0;

        // 闪烁机制配置
        this.blinkingCount = level.blinkingCount || null;

        // 初始化蛇
        this.initSnake(level.initialSnakeLength);

        // 初始化食物
        this.initFoods(level);

        return true;
    }

    // 初始化无尽模式
    initEndlessMode() {
        this.reset();

        this.gameMode = 'endless';
        this.baseGameSpeed = 120;
        this.gameSpeed = 120;

        // 初始化无尽模式状态
        const allColors = Object.keys(colorMap);
        this.endlessMode.activeColors = allColors.slice(0, endlessModeConfig.initialColors);
        this.endlessMode.colorCounts = {};
        this.endlessMode.ballsEaten = 0;

        for (const color of this.endlessMode.activeColors) {
            this.endlessMode.colorCounts[color] = endlessModeConfig.initialBallsPerColor;
        }

        this.colorOrder = [...this.endlessMode.activeColors];
        this.currentColorIndex = 0;

        // 初始化蛇
        this.initSnake(3);

        // 初始化食物
        this.initEndlessFoods();

        return true;
    }

    // 初始化蛇
    initSnake(length) {
        this.snake = [];
        this.direction = { x: 1, y: 0 };
        this.nextDirection = { x: 1, y: 0 };

        const centerX = Math.floor(this.canvasWidth / this.gridSize / 2);
        const centerY = Math.floor(this.canvasHeight / this.gridSize / 2);

        for (let i = 0; i < length; i++) {
            this.snake.push({
                x: centerX - i,
                y: centerY,
                color: this.colorOrder[0] || 'red'
            });
        }

        // 记录初始痕迹
        for (let i = this.snake.length - 1; i >= 0; i--) {
            const segment = this.snake[i];
            const key = `${segment.x},${segment.y}`;
            if (!this.trailGrid[key]) {
                this.trailCounter++;
                this.trailGrid[key] = {
                    x: segment.x,
                    y: segment.y,
                    counter: this.trailCounter,
                    opacity: 0.3
                };
            }
        }
    }

    // 初始化关卡食物
    initFoods(level) {
        this.foods = [];
        const targetColor = level.colorOrder[0];

        // 先创建目标颜色的食物
        for (let i = 0; i < level.foodPerColor; i++) {
            const food = this.createFood(targetColor, true);
            if (food) this.foods.push(food);
        }

        // 创建其他颜色的食物
        level.colorOrder.forEach(color => {
            if (color !== targetColor) {
                for (let i = 0; i < level.foodPerColor; i++) {
                    const food = this.createFood(color, false);
                    if (food) this.foods.push(food);
                }
            }
        });
    }

    // 初始化无尽模式食物
    initEndlessFoods() {
        this.foods = [];

        this.endlessMode.activeColors.forEach(color => {
            for (let i = 0; i < this.endlessMode.colorCounts[color]; i++) {
                const food = this.createFood(color, false);
                if (food) this.foods.push(food);
            }
        });
    }

    // 创建食物
    createFood(color, isTargetColor) {
        let x, y;
        let attempts = 0;
        const maxAttempts = 100;
        const head = this.snake[0];

        do {
            x = Math.floor(Math.random() * (this.canvasWidth / this.gridSize));
            y = Math.floor(Math.random() * (this.canvasHeight / this.gridSize));
            attempts++;

            if (attempts > maxAttempts) {
                console.warn('无法找到可用位置创建物品');
                return null;
            }
        } while (this.isPositionOccupied(x, y) || (!isTargetColor && this.isNearSnakeHead(x, y, head)));

        return {
            id: ++this.foodIdCounter,  // 唯一ID
            x,
            y,
            color,
            scale: 1,
            growing: true,
            opacity: 1,
            blinking: false,
            isMirrored: Math.random() > 0.5 // 随机镜像
        };
    }

    // 检查位置是否被占用
    isPositionOccupied(x, y) {
        // 检查蛇身
        for (const segment of this.snake) {
            if (segment.x === x && segment.y === y) return true;
        }
        // 检查食物
        for (const food of this.foods) {
            if (food.x === x && food.y === y) return true;
        }
        return false;
    }

    // 检查是否靠近蛇头
    isNearSnakeHead(x, y, head) {
        if (!head) return false;
        const distance = Math.abs(x - head.x) + Math.abs(y - head.y);
        return distance <= 5;
    }

    // 设置方向
    setDirection(dir) {
        const { x, y } = dir;
        // 防止反向移动
        if (this.direction.x !== -x || this.direction.y !== -y) {
            this.nextDirection = dir;
        }
    }

    // 设置加速状态
    setSpeedBoost(enabled) {
        this.isSpeedBoost = enabled;
        if (enabled) {
            this.gameSpeed = Math.floor(this.baseGameSpeed * SPEED_BOOST_MULTIPLIER);
        } else {
            this.gameSpeed = this.baseGameSpeed;
        }
    }

    // 更新游戏状态 (Delta Time)
    update(dt) {
        if (this.isGameOver || this.isPaused) return null;

        // 更新食物动画
        this.updateFoods();

        // 累加时间
        this.moveAccumulator += dt;

        // 检查是否达到移动阈值
        if (this.moveAccumulator >= this.gameSpeed) {
            this.moveAccumulator -= this.gameSpeed;
            return this.moveSnake();
        }

        return null;
    }

    // 移动蛇
    moveSnake() {
        if (this.isGameOver || this.isPaused) return { collision: false };

        this.direction = this.nextDirection;

        // 创建新头部
        const head = { ...this.snake[0] };
        head.x += this.direction.x;
        head.y += this.direction.y;

        // 检查碰撞
        if (this.checkCollision(head)) {
            return { collision: true, reason: '撞到了边界或自己！' };
        }

        // 添加新头部
        this.snake.unshift(head);

        // 记录痕迹
        const newTrail = this.addTrail(head);

        // 检查食物碰撞
        const foodResult = this.checkFoodCollision();

        if (!foodResult.ate) {
            // 没有吃到食物，移除尾部
            this.snake.pop();
        }

        return { ...foodResult, newTrail };
    }

    // 检查碰撞
    checkCollision(head) {
        // 边界碰撞
        if (
            head.x < 0 ||
            head.x >= this.canvasWidth / this.gridSize ||
            head.y < 0 ||
            head.y >= this.canvasHeight / this.gridSize
        ) {
            return true;
        }

        // 自身碰撞
        for (const segment of this.snake) {
            if (segment.x === head.x && segment.y === head.y) {
                return true;
            }
        }

        return false;
    }

    // 检查食物碰撞
    checkFoodCollision() {
        const head = this.snake[0];

        for (let i = 0; i < this.foods.length; i++) {
            const food = this.foods[i];
            if (head.x === food.x && head.y === food.y) {
                const targetColor = this.colorOrder[this.currentColorIndex];

                if (food.color === targetColor) {
                    // 高级关卡：检查是否是闪烁的小球
                    if (this.blinkingCount && !this.blinkingFoodIds.includes(food.id)) {
                        // 吃到未闪烁的目标色小球，与错误颜色同样处理
                        return {
                            ate: false,
                            collision: true,
                            reason: `吃到了未闪烁的物品！应该吃${colorMap[targetColor].name}色闪烁的物品。`
                        };
                    }
                    // 吃到正确颜色（且是闪烁的）
                    return this.eatCorrectFood(food, i);
                } else {
                    // 吃到错误颜色
                    return {
                        ate: false,
                        collision: true,
                        reason: `吃到了错误颜色的物品！应该吃${colorMap[targetColor].name}色的物品。`
                    };
                }
            }
        }

        return { ate: false, collision: false };
    }

    // 吃到正确食物
    eatCorrectFood(food, index) {
        this.totalFoodEaten++;
        this.score += 10;

        // 删除食物
        this.foods.splice(index, 1);

        // 更新蛇头颜色
        this.snake[0].color = food.color;

        // 更新颜色索引
        this.currentColorIndex = (this.currentColorIndex + 1) % this.colorOrder.length;

        // 检查循环完成
        if (this.currentColorIndex === 0) {
            this.score += 50; // 循环奖励
            this.cyclesCompleted++; // 增加循环计数
        }

        // 无尽模式特殊处理
        if (this.gameMode === 'endless') {
            this.handleEndlessScoring(food);
        }

        // 检查关卡完成
        let levelComplete = false;
        if (this.gameMode === 'level' && this.foods.length === 0) {
            levelComplete = true;
        }

        return {
            ate: true,
            collision: false,
            score: 10,
            levelComplete
        };
    }

    // 无尽模式得分处理
    handleEndlessScoring(food) {
        const em = this.endlessMode;
        em.ballsEaten++;

        if (em.colorCounts[food.color] > 0) {
            em.colorCounts[food.color]--;
        }

        // 检查是否需要添加新球
        const oldScore = this.score - 10;
        if (Math.floor(this.score / endlessModeConfig.pointsForNewBall) > Math.floor(oldScore / endlessModeConfig.pointsForNewBall)) {
            this.addNewBallsForScore();
        }

        // 检查解锁新颜色
        this.checkUnlockNewColor();

        // 无尽模式速度递增：每500分加速5ms，最快90ms
        this.updateEndlessSpeed();
    }

    // 更新无尽模式速度
    updateEndlessSpeed() {
        const speedIncrements = Math.floor(this.score / 300); // 每300分一次加速
        const speedReduction = speedIncrements * 5; // 每次减少5ms
        const minSpeed = 90; // 最快速度
        const initialSpeed = 150; // 无尽模式初始速度

        const newBaseSpeed = Math.max(minSpeed, initialSpeed - speedReduction);

        // 检测速度是否提升
        if (newBaseSpeed < this.baseGameSpeed) {
            this.speedLevelUp = true; // 标记速度提升事件
            this.speedLevelUpTime = Date.now(); // 记录提升时间
        }

        this.baseGameSpeed = newBaseSpeed;
        this.currentSpeedLevel = speedIncrements; // 当前速度等级

        // 根据当前加速状态重新计算gameSpeed
        if (this.isSpeedBoost) {
            this.gameSpeed = Math.floor(this.baseGameSpeed * SPEED_BOOST_MULTIPLIER);
        } else {
            this.gameSpeed = this.baseGameSpeed;
        }
    }

    // 添加新球
    addNewBallsForScore() {
        const em = this.endlessMode;
        em.activeColors.forEach(color => {
            if (em.colorCounts[color] < endlessModeConfig.maxBallsPerColor) {
                const food = this.createFood(color, false);
                if (food) {
                    this.foods.push(food);
                    em.colorCounts[color]++;
                }
            }
        });
    }

    // 检查解锁新颜色
    checkUnlockNewColor() {
        const em = this.endlessMode;
        if (em.activeColors.length >= endlessModeConfig.maxColors) return;

        const allMaxed = em.activeColors.every(color =>
            em.colorCounts[color] >= endlessModeConfig.maxBallsPerColor
        );

        if (allMaxed) {
            const allColors = Object.keys(colorMap);
            for (const color of allColors) {
                if (!em.activeColors.includes(color)) {
                    em.activeColors.push(color);
                    em.colorCounts[color] = 1;
                    const food = this.createFood(color, false);
                    if (food) this.foods.push(food);
                    this.colorOrder = [...em.activeColors];
                    break;
                }
            }
        }
    }

    // 添加痕迹
    addTrail(position) {
        const key = `${position.x},${position.y}`;
        if (!this.trailGrid[key]) {
            this.trailCounter++;
            this.trailGrid[key] = {
                x: position.x,
                y: position.y,
                counter: this.trailCounter,
                opacity: 0.1
            };
            return this.trailGrid[key];
        }
        return null;
    }

    // 更新食物动画
    updateFoods() {
        const currentTargetColor = this.colorOrder[this.currentColorIndex];

        // 高级关卡：检测目标颜色变化，重新选择闪烁的小球
        if (this.blinkingCount && currentTargetColor !== this.lastTargetColor) {
            this.lastTargetColor = currentTargetColor;
            this.selectBlinkingFoods(currentTargetColor);
        }

        this.foods.forEach(food => {
            // 仅对目标颜色应用动画 (缩放 + 闪烁)
            if (food.color === currentTargetColor) {
                // 高级关卡：只有被选中的小球才闪烁
                const shouldBlink = !this.blinkingCount || this.blinkingFoodIds.includes(food.id);

                if (shouldBlink) {
                    // 缩放动画
                    if (food.growing) {
                        food.scale += 0.05;
                        if (food.scale >= 1.2) food.growing = false;
                    } else {
                        food.scale -= 0.05;
                        if (food.scale <= 0.5) food.growing = true;
                    }

                    // 透明度闪烁
                    food.blinking = true;
                    food.opacity = 0.3 + 0.7 * Math.sin(Date.now() / 90);
                } else {
                    // 目标颜色但不闪烁（高级关卡的陷阱）
                    food.scale = 1;
                    food.blinking = false;
                    food.opacity = 1;
                }
            } else {
                // 非目标颜色保持静止
                food.scale = 1;
                food.blinking = false;
                food.opacity = 1;
            }
        });
    }

    // 随机选择闪烁的小球（高级关卡）
    selectBlinkingFoods(targetColor) {
        // 获取所有目标颜色的食物
        const targetFoods = this.foods.filter(f => f.color === targetColor);

        // 随机打乱并选择 blinkingCount 个
        const shuffled = [...targetFoods].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, Math.min(this.blinkingCount, shuffled.length));

        this.blinkingFoodIds = selected.map(f => f.id);
    }

    // 获取当前目标颜色
    getCurrentTargetColor() {
        return this.colorOrder[this.currentColorIndex];
    }

    // 获取游戏统计
    getStats() {
        return {
            score: this.score,
            level: this.gameMode === 'endless' ? '无尽' : this.currentLevel,
            snakeLength: this.snake.length,
            foodEaten: this.totalFoodEaten,
            cycles: this.cyclesCompleted
        };
    }
}
