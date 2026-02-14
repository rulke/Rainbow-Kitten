/**
 * 游戏常量和关卡配置
 * 从原小程序代码迁移
 */

// 颜色配置 - 使用更标准鲜明的颜色
export const colorMap = {
    'red': { hex: '#ff0803ff', name: '红' },       // 标准红色
    'orange': { hex: '#ff9900ff', name: '橙' },    // 标准橙色
    'yellow': { hex: '#FFEB3B', name: '黄' },    // 标准黄色
    'green': { hex: '#20bb25ff', name: '绿' },     // 标准绿色
    'blue': { hex: '#0984e9ff', name: '蓝' },      // 标准蓝色
    'purple': { hex: '#e700fcff', name: '紫' },    // 标准紫色
    'cyan': { hex: '#00BCD4', name: '青' },      // 标准青色
    'pink': { hex: '#ff6b9cff', name: '粉' },      // 标准粉色
    'brown': { hex: '#d6592bce', name: '棕' },      // 标准棕色
    'rouge': { hex: '#e02f96ff', name: '胭脂红' },      // 标准胭脂红
};

// 关卡配置 (12关卡)
export const levelData = [
    {
        id: 1,
        name: '入门',
        colorOrder: ['red', 'orange', 'yellow'],
        initialSnakeLength: 3,
        gameSpeed: 155,
        foodPerColor: 5,
        winMessage: '喵！我叫七七，你也是猫咪嘛？'
    },
    {
        id: 2,
        name: '初级',
        colorOrder: ['red', 'orange', 'yellow', 'green'],
        initialSnakeLength: 3,
        gameSpeed: 150,
        foodPerColor: 6,
        winMessage: '呼噜噜~ 再也不熬夜了，要早点睡觉啦。'
    },
    {
        id: 3,
        name: '中级',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue'],
        initialSnakeLength: 3,
        gameSpeed: 145,
        foodPerColor: 7,
        winMessage: '身手敏捷！不愧是你呀，大笨蛋。'
    },
    {
        id: 4,
        name: '进阶',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple'],
        initialSnakeLength: 3,
        gameSpeed: 140,
        foodPerColor: 8,
        winMessage: '本喵不仅吃得快，更保持了高傲的姿态，喵呜！'
    },
    {
        id: 5,
        name: '高级',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan'],
        initialSnakeLength: 4,
        gameSpeed: 135,
        foodPerColor: 9,
        winMessage: '人类，你已经成功引起了本喵的注意！'
    },
    {
        id: 6,
        name: '专家',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink'],
        initialSnakeLength: 4,
        gameSpeed: 130,
        foodPerColor: 10,
        winMessage: '走成华大道，过二仙桥，找七七。'
    },
    {
        id: 7,
        name: '大师',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown'],
        initialSnakeLength: 4,
        gameSpeed: 125,
        foodPerColor: 10,
        winMessage: '优雅永不过时，本喵是这片地毯的王者！'
    },
    {
        id: 8,
        name: '宗师',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown', 'rouge'],
        initialSnakeLength: 5,
        gameSpeed: 120,
        foodPerColor: 10,
        winMessage: '嘻嘻，你愿意和我一起慢慢变老吗？'
    },
    {
        id: 9,
        name: '传说',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown', 'rouge'],
        initialSnakeLength: 5,
        gameSpeed: 115,
        foodPerColor: 10,
        winMessage: '本喵不需要减肥，本喵只是爱运动。',
        blinkingCount: 7  // 只有7个目标色小球闪烁
    },
    {
        id: 10,
        name: '迷幻',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown', 'rouge'],
        initialSnakeLength: 5,
        gameSpeed: 110,
        foodPerColor: 10,
        winMessage: '哇呜，你是不是喜欢我？',
        blinkingCount: 5  // 只有5个目标色小球闪烁
    },
    {
        id: 11,
        name: '噩梦',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown', 'rouge'],
        initialSnakeLength: 5,
        gameSpeed: 105,
        foodPerColor: 10,
        winMessage: '你已经征服了所有的食物，现在征服我吧！',
        blinkingCount: 3  // 只有3个目标色小球闪烁
    },
    {
        id: 12,
        name: '地狱',
        colorOrder: ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'cyan', 'pink', 'brown', 'rouge'],
        initialSnakeLength: 5,
        gameSpeed: 100,
        foodPerColor: 10,
        winMessage: '月色与雪色之间，你是第三种绝色',
        blinkingCount: 1  // 只有1个目标色小球闪烁
    }
];

// 游戏常量 (横向比例，保持格子为正方形)
export const GRID_SIZE = 32;
export const CANVAS_WIDTH = 1600;  // 宽度 (50格)
export const CANVAS_HEIGHT = 800;  // 高度增加 (25格) - 填充底部区域
export const CANVAS_COLS = CANVAS_WIDTH / GRID_SIZE;
export const CANVAS_ROWS = CANVAS_HEIGHT / GRID_SIZE;
export const SPEED_BOOST_MULTIPLIER = 0.7; // 加速时速度为原来的70%（快30%）

// 无尽模式配置
export const endlessModeConfig = {
    maxColors: 10,
    maxBallsPerColor: 10,
    initialColors: 5,
    initialBallsPerColor: 5,
    scorePerBall: 10,
    pointsForNewBall: 30
};
