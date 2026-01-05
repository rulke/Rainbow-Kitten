/**
 * 微信小游戏适配器
 * 提供 Canvas、Audio 等 Web API 适配
 */

// 获取系统信息
const systemInfo = wx.getSystemInfoSync();
const screenWidth = systemInfo.screenWidth;
const screenHeight = systemInfo.screenHeight;
const devicePixelRatio = systemInfo.devicePixelRatio || 1;

// 创建共享 Canvas
const sharedCanvas = wx.createCanvas();
const sharedContext = sharedCanvas.getContext('2d');

// 设置 Canvas 尺寸
sharedCanvas.width = screenWidth * devicePixelRatio;
sharedCanvas.height = screenHeight * devicePixelRatio;

// 全局对象适配
GameGlobal.canvas = sharedCanvas;
GameGlobal.screenWidth = screenWidth;
GameGlobal.screenHeight = screenHeight;
GameGlobal.devicePixelRatio = devicePixelRatio;

// 触摸事件适配
GameGlobal.innerWidth = screenWidth;
GameGlobal.innerHeight = screenHeight;

// Image 适配
GameGlobal.Image = function () {
    return wx.createImage();
};

// Audio 适配
GameGlobal.Audio = function () {
    return wx.createInnerAudioContext();
};

// 导出 Canvas
export default sharedCanvas;
export { sharedContext, screenWidth, screenHeight, devicePixelRatio };
