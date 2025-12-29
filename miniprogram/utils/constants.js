// utils/constants.js
// 颜色映射
const colorMap = {
    'red': { hex: '#FF0000', name: '红' },
    'orange': { hex: '#FF7F00', name: '橙' },
    'yellow': { hex: '#FFFF00', name: '黄' },
    'green': { hex: '#00FF00', name: '绿' },
    'blue': { hex: '#0000FF', name: '蓝' },
    'purple': { hex: '#800080', name: '紫' },
    'cyan': { hex: '#00FFFF', name: '青' },
    'pink': { hex: '#FF69B4', name: '粉' },
    'brown': { hex: '#8B4513', name: '棕' }
};

// 关卡配置 (9关卡)
const levelData = [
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
const GRID_SIZE = 20;
const CANVAS_WIDTH = 1600;  // 宽度增加 (80格 x 30格 = 2400个格子)
const CANVAS_HEIGHT = 600;
const SPEED_BOOST_MULTIPLIER = 0.7; // 加速时速度为原来的70%（快30%）

// 无尽模式配置
const endlessModeConfig = {
    maxColors: 9,
    maxBallsPerColor: 10,
    initialColors: 5,
    initialBallsPerColor: 5,
    scorePerBall: 10,
    pointsForNewBall: 30
};

module.exports = {
    colorMap,
    levelData,
    GRID_SIZE,
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    SPEED_BOOST_MULTIPLIER,
    endlessModeConfig
};
