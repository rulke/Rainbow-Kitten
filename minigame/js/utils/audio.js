/**
 * 音频管理器 - 小游戏版本
 */

export default class AudioManager {
    constructor() {
        this.bgm = null;
        this.sounds = {};
        this.musicEnabled = true;
        this.soundEnabled = true;
        this.volume = 0.3;  // 默认音量 30%

        this.init();
    }

    init() {
        // 加载设置
        this.loadSettings();

        // 创建背景音乐
        this.bgm = wx.createInnerAudioContext();
        this.bgm.loop = true;
        this.bgm.src = 'assets/audio/bgm.mp3';
        this.bgm.volume = this.volume;

        // 创建音效
        this.sounds.eat = this.createSound('assets/audio/eat.mp3');
        this.sounds.gameover = this.createSound('assets/audio/gameover.mp3');
        this.sounds.levelcomplete = this.createSound('assets/audio/levelcomplete.mp3');
    }

    createSound(src) {
        const audio = wx.createInnerAudioContext();
        audio.src = src;
        audio.volume = this.volume;
        return audio;
    }

    loadSettings() {
        try {
            const settings = wx.getStorageSync('audioSettings');
            if (settings) {
                this.musicEnabled = settings.musicEnabled !== false;
                this.soundEnabled = settings.soundEnabled !== false;
                // 修复: 使用 typeof 检查避免 volume=0 被视为 falsy
                this.volume = typeof settings.volume === 'number' ? settings.volume : 0.3;
            }
        } catch (e) {
            console.log('Load settings failed:', e);
        }
    }

    saveSettings() {
        try {
            wx.setStorageSync('audioSettings', {
                musicEnabled: this.musicEnabled,
                soundEnabled: this.soundEnabled,
                volume: this.volume
            });
        } catch (e) {
            console.log('Save settings failed:', e);
        }
    }

    playBgm() {
        if (this.musicEnabled && this.bgm) {
            this.bgm.play();
        }
    }

    pauseBgm() {
        if (this.bgm) {
            this.bgm.pause();
        }
    }

    stopBgm() {
        if (this.bgm) {
            this.bgm.stop();
        }
    }

    playSound(name) {
        if (this.soundEnabled && this.sounds[name]) {
            this.sounds[name].stop();
            this.sounds[name].play();
        }
    }

    setVolume(value) {
        this.volume = value;
        if (this.bgm) {
            this.bgm.volume = value;
        }
        Object.values(this.sounds).forEach(sound => {
            sound.volume = value;
        });
        this.saveSettings();
    }

    toggleMusic(enabled) {
        this.musicEnabled = enabled;
        if (enabled) {
            this.playBgm();
        } else {
            this.stopBgm();
        }
        this.saveSettings();
    }

    toggleSound(enabled) {
        this.soundEnabled = enabled;
        this.saveSettings();
    }
}
