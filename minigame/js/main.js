/**
 * 彩色小馋猫 - 主入口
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

        // 初始化分享功能
        this.initShareMenu();

        // 启动主菜单
        this.sceneManager.switchTo('menu');

        // 启动游戏循环
        this.loop();
    }

    // 初始化分享菜单
    initShareMenu() {
        // 显示转发按钮
        wx.showShareMenu({
            withShareTicket: true,
            menus: ['shareAppMessage', 'shareTimeline']
        });

        // 设置转发内容
        wx.onShareAppMessage(() => {
            return {
                title: '彩色小馋猫 - 无需联网 随时随地 想玩就玩！',
                imageUrl: 'assets/images/share.png' // 可选：分享图片路径
            };
        });

        // 设置分享到朋友圈内容（可选）
        wx.onShareTimeline && wx.onShareTimeline(() => {
            return {
                title: '彩色小馋猫 - 无需联网 随时随地 想玩就玩！',
                imageUrl: 'assets/images/share.png'
            };
        });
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
        // 移除了每个 native 帧的 ctx.clearRect(0, 0, this.screenWidth, this.screenHeight);
        // 改由各个场景内部负责重绘背景，以防止切换时的白屏闪烁

        // 渲染当前场景
        this.sceneManager.render(this.ctx);

        // 更新当前场景
        this.sceneManager.update();

        // 继续循环
        requestAnimationFrame(() => this.loop());
    }
}
