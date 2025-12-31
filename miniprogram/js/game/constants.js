/**
 * 游戏常量和关卡配置
 * 从原小程序代码迁移
 */

// 颜色配置
export const colorMap = {
    'red': { hex: '#FF6B6B', name: '红' },
    'orange': { hex: '#FF9F43', name: '橙' },
    'yellow': { hex: '#FECA57', name: '黄' },
    'green': { hex: '#5CD85C', name: '绿' },
    'blue': { hex: '#54A0FF', name: '蓝' },
    'purple': { hex: '#A55EEA', name: '紫' },
    'cyan': { hex: '#00CEC9', name: '青' },
    'pink': { hex: '#FD79A8', name: '粉' },
    'brown': { hex: '#8B4513', name: '棕' }
};

// 关卡配置 (9关卡)
export const levelData = [
    {
        id: 1,
        name: '入门',
        colorOrder: ['red', 'yellow', 'blue'],
        initialSnakeLength: 3,
        gameSpeed: 160,
        foodPerColor: 5
    },
    {
        id: 2,
        name: '初级',
        colorOrder: ['red', 'yellow', 'blue'],
        initialSnakeLength: 3,
        gameSpeed: 150,
        foodPerColor: 6
    },
    {
        id: 3,
        name: '中级',
        colorOrder: ['red', 'yellow', 'green', 'blue'],
        initialSnakeLength: 3,
        gameSpeed: 145,
        foodPerColor: 6
    },
    {
        id: 4,
        name: '进阶',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue'],
        initialSnakeLength: 3,
        gameSpeed: 135,
        foodPerColor: 7
    },
    {
        id: 5,
        name: '高级',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple'],
        initialSnakeLength: 4,
        gameSpeed: 125,
        foodPerColor: 7
    },
    {
        id: 6,
        name: '专家',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan'],
        initialSnakeLength: 4,
        gameSpeed: 115,
        foodPerColor: 8
    },
    {
        id: 7,
        name: '大师',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink'],
        initialSnakeLength: 4,
        gameSpeed: 110,
        foodPerColor: 9
    },
    {
        id: 8,
        name: '宗师',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown'],
        initialSnakeLength: 5,
        gameSpeed: 105,
        foodPerColor: 9
    },
    {
        id: 9,
        name: '传说',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown'],
        initialSnakeLength: 5,
        gameSpeed: 100,
        foodPerColor: 10
    }
];

// 游戏常量 (横向比例，保持格子为正方形)
export const GRID_SIZE = 20;
export const CANVAS_WIDTH = 1600;  // 宽度 (80格)
export const CANVAS_HEIGHT = 800;  // 高度增加 (40格) - 填充底部区域
export const CANVAS_COLS = CANVAS_WIDTH / GRID_SIZE;
export const CANVAS_ROWS = CANVAS_HEIGHT / GRID_SIZE;
export const SPEED_BOOST_MULTIPLIER = 0.7; // 加速时速度为原来的70%（快30%）

// 无尽模式配置
export const endlessModeConfig = {
    maxColors: 9,
    maxBallsPerColor: 10,
    initialColors: 5,
    initialBallsPerColor: 5,
    scorePerBall: 10,
    pointsForNewBall: 30
};
