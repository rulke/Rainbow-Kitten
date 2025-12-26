// utils/audio-manager.js
// 音频管理器 - 使用Web Audio API风格的合成音效

class AudioManager {
    constructor() {
        this.bgmContext = null;
        this.soundEnabled = true;
        this.musicEnabled = true;
        this.volume = 0.7;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;

        // 创建音效上下文
        this.eatSound = wx.createInnerAudioContext();
        this.eatSound.src = '/assets/audio/eat.mp3';
        this.eatSound.volume = this.volume;

        this.gameOverSound = wx.createInnerAudioContext();
        this.gameOverSound.src = '/assets/audio/gameover.mp3';
        this.gameOverSound.volume = this.volume;

        this.levelCompleteSound = wx.createInnerAudioContext();
        this.levelCompleteSound.src = '/assets/audio/levelcomplete.mp3';
        this.levelCompleteSound.volume = this.volume;

        // 背景音乐（用户提供）
        this.bgmContext = wx.createInnerAudioContext();
        this.bgmContext.src = '/assets/audio/bgm.mp3';
        this.bgmContext.loop = true;
        this.bgmContext.volume = this.volume * 0.5; // 背景音乐音量稍低

        this.initialized = true;
        console.log('音频管理器初始化完成');
    }

    setVolume(vol) {
        this.volume = vol;
        if (this.eatSound) this.eatSound.volume = vol;
        if (this.gameOverSound) this.gameOverSound.volume = vol;
        if (this.levelCompleteSound) this.levelCompleteSound.volume = vol;
        if (this.bgmContext) this.bgmContext.volume = vol * 0.5;
    }

    toggleMusic(enabled) {
        this.musicEnabled = enabled;
        if (!enabled) {
            this.stopBgm();
        }
    }

    toggleSound(enabled) {
        this.soundEnabled = enabled;
    }

    playEat() {
        if (!this.soundEnabled || !this.eatSound) return;
        this.eatSound.stop();
        this.eatSound.seek(0);
        this.eatSound.play();
    }

    playGameOver() {
        if (!this.soundEnabled || !this.gameOverSound) return;
        this.gameOverSound.stop();
        this.gameOverSound.seek(0);
        this.gameOverSound.play();
    }

    playLevelComplete() {
        if (!this.soundEnabled || !this.levelCompleteSound) return;
        this.levelCompleteSound.stop();
        this.levelCompleteSound.seek(0);
        this.levelCompleteSound.play();
    }

    playBgm() {
        if (!this.musicEnabled || !this.bgmContext) return;
        this.bgmContext.play();
    }

    stopBgm() {
        if (this.bgmContext) {
            this.bgmContext.stop();
        }
    }

    pauseBgm() {
        if (this.bgmContext) {
            this.bgmContext.pause();
        }
    }

    resumeBgm() {
        if (this.musicEnabled && this.bgmContext) {
            this.bgmContext.play();
        }
    }

    destroy() {
        if (this.eatSound) {
            this.eatSound.destroy();
            this.eatSound = null;
        }
        if (this.gameOverSound) {
            this.gameOverSound.destroy();
            this.gameOverSound = null;
        }
        if (this.levelCompleteSound) {
            this.levelCompleteSound.destroy();
            this.levelCompleteSound = null;
        }
        if (this.bgmContext) {
            this.bgmContext.destroy();
            this.bgmContext = null;
        }
        this.initialized = false;
    }
}

// 导出单例
module.exports = new AudioManager();
