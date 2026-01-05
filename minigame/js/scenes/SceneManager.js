/**
 * 场景管理器 - 管理所有游戏场景的切换
 */

import MenuScene from './MenuScene'
import LevelSelectScene from './LevelSelectScene'
import GameScene from './GameScene'
import InstructionsScene from './InstructionsScene'
import SettingsScene from './SettingsScene'

export default class SceneManager {
    constructor(main) {
        this.main = main;
        this.currentScene = null;

        // 注册所有场景
        this.scenes = {
            'menu': MenuScene,
            'levels': LevelSelectScene,
            'game': GameScene,
            'instructions': InstructionsScene,
            'settings': SettingsScene
        };

        // 场景参数
        this.sceneParams = null;
    }

    /**
     * 切换到指定场景
     * @param {string} sceneName 场景名称
     * @param {object} params 传递给场景的参数
     */
    switchTo(sceneName, params = {}) {
        // 销毁当前场景
        if (this.currentScene && this.currentScene.destroy) {
            this.currentScene.destroy();
        }

        // 强制清除画布（修复首次进入场景白色覆盖层问题）
        if (this.main.ctx) {
            this.main.ctx.clearRect(0, 0, this.main.screenWidth, this.main.screenHeight);
        }

        // 创建新场景
        const SceneClass = this.scenes[sceneName];
        if (SceneClass) {
            this.currentScene = new SceneClass(this.main, params);
            this.sceneParams = params;

            // 立即渲染一帧（确保场景正确显示）
            if (this.main.ctx && this.currentScene.render) {
                this.currentScene.render(this.main.ctx);
            }
        } else {
            console.error('Scene not found:', sceneName);
        }
    }

    /**
     * 渲染当前场景
     */
    render(ctx) {
        if (this.currentScene && this.currentScene.render) {
            this.currentScene.render(ctx);
        }
    }

    /**
     * 更新当前场景
     */
    update() {
        if (this.currentScene && this.currentScene.update) {
            this.currentScene.update();
        }
    }

    /**
     * 触摸开始事件
     */
    onTouchStart(e) {
        if (this.currentScene && this.currentScene.onTouchStart) {
            this.currentScene.onTouchStart(e);
        }
    }

    /**
     * 触摸移动事件
     */
    onTouchMove(e) {
        if (this.currentScene && this.currentScene.onTouchMove) {
            this.currentScene.onTouchMove(e);
        }
    }

    /**
     * 触摸结束事件
     */
    onTouchEnd(e) {
        if (this.currentScene && this.currentScene.onTouchEnd) {
            this.currentScene.onTouchEnd(e);
        }
    }
}
