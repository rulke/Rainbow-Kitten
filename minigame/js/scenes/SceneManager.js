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
        // 如果当前已经在切换同一个场景，则忽略
        if (this.nextScene && this.nextSceneName === sceneName) return;

        console.log(`Switching to scene: ${sceneName}`);

        const SceneClass = this.scenes[sceneName];
        if (SceneClass) {
            this.nextSceneName = sceneName;
            this.nextScene = new SceneClass(this.main, params);

            // 如果当前没有任何场景，则立即切换 (通常是启动时)
            if (!this.currentScene) {
                this.completeTransition();
            }
        } else {
            console.error('Scene not found:', sceneName);
        }
    }

    /**
     * 完成场景切换逻辑
     */
    completeTransition() {
        if (!this.nextScene) return;

        // 销毁旧场景
        if (this.currentScene && this.currentScene.destroy) {
            this.currentScene.destroy();
        }

        // 替换场景
        this.currentScene = this.nextScene;
        const sceneName = this.nextSceneName;
        this.nextScene = null;
        this.nextSceneName = null;

        // 核心修复：在新场景完全激活后，调用其进入方法（用于播放音乐等）
        // 这样可以避免旧场景 destroy() 里的 stopBgm() 误伤新场景刚开启的音乐
        if (this.currentScene.onEnter) {
            this.currentScene.onEnter();
        } else if (sceneName === 'menu') {
            // 如果菜单场景没写 onEnter，也确保播放 BGM
            this.main.audioManager.playBgm();
        }

        console.log('Scene transition complete');
    }

    /**
     * 渲染当前场景
     */
    render(ctx) {
        // 核心优化：如果正在切换中，且新场景还没完全准备好，则继续渲染旧场景
        // 但如果新场景已经准备好了首帧（即使背景没加载完），我们也在其内部做了底色填充
        if (this.currentScene && this.currentScene.render) {
            this.currentScene.render(ctx);
        }
    }

    /**
     * 更新当前场景
     */
    update() {
        // 检查新场景是否已经准备好
        if (this.nextScene) {
            // 检查场景资源的“就绪”状态。如果场景没有实现 isReady 默认 TRUE
            const isReady = this.nextScene.isReady ? this.nextScene.isReady() : true;

            if (isReady) {
                this.completeTransition();
            } else {
                // 如果没准备好，继续更新旧场景以保证画面是活的
                if (this.currentScene && this.currentScene.update) {
                    this.currentScene.update();
                }
                return;
            }
        }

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
