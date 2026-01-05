/**
 * 彩色贪吃蛇 - 主入口
 */

import { screenWidth, screenHeight, devicePixelRatio } from './libs/weapp-adapter'
import SceneManager from './scenes/SceneManager'
import AudioManager from './utils/audio'

export default class Main {
    constructor() {
        // 初始化 Canvas
        this.canvas = GameGlobal.canvas;
        this.ctx = this.canvas.getContext('2d');

        // 屏幕尺寸
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;
        this.dpr = devicePixelRatio;

        // 设置 Canvas 缩放
        this.ctx.scale(this.dpr, this.dpr);

        // 初始化音频管理器
        this.audioManager = new AudioManager();

        // 初始化场景管理器
        this.sceneManager = new SceneManager(this);

        // 绑定触摸事件
        this.bindTouchEvents();

        // 启动主菜单
        this.sceneManager.switchTo('menu');

        // 启动游戏循环
        this.loop();
    }

    bindTouchEvents() {
        wx.onTouchStart((e) => {
            this.sceneManager.onTouchStart(e);
        });

        wx.onTouchMove((e) => {
            this.sceneManager.onTouchMove(e);
        });

        wx.onTouchEnd((e) => {
            this.sceneManager.onTouchEnd(e);
        });
    }

    loop() {
        // 清屏
        this.ctx.clearRect(0, 0, this.screenWidth, this.screenHeight);

        // 渲染当前场景
        this.sceneManager.render(this.ctx);

        // 更新当前场景
        this.sceneManager.update();

        // 继续循环
        requestAnimationFrame(() => this.loop());
    }
}
