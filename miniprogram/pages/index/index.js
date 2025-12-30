// pages/index/index.js
const app = getApp();
const audioManager = require('../../utils/audio-manager');

Page({
    data: {
        showSettings: false,
        musicEnabled: true,
        soundEnabled: true,
        volume: 70,
        volumePercent: 70
    },

    onLoad() {
        // 初始化音频管理器
        audioManager.init();
        // 加载设置
        this.loadSettings();
    },

    onShow() {
        // 每次页面显示时重新加载设置（同步游戏内修改的设置）
        this.loadSettings();
    },

    // 加载设置
    loadSettings() {
        const { audioSettings } = app.globalData;
        this.setData({
            musicEnabled: audioSettings.musicEnabled,
            soundEnabled: audioSettings.soundEnabled,
            volume: Math.round(audioSettings.volume * 100),
            volumePercent: Math.round(audioSettings.volume * 100)
        });
        audioManager.setVolume(audioSettings.volume);
        audioManager.toggleMusic(audioSettings.musicEnabled);
        audioManager.toggleSound(audioSettings.soundEnabled);
    },

    // 开始游戏（第一关）
    startGame() {
        wx.navigateTo({
            url: '/pages/game/game?level=1'
        });
    },

    // 开始无尽模式
    startEndless() {
        wx.navigateTo({
            url: '/pages/game/game?mode=endless'
        });
    },

    // 跳转到关卡选择
    goToLevels() {
        wx.navigateTo({
            url: '/pages/levels/levels'
        });
    },

    // 跳转到说明页
    goToInstructions() {
        wx.navigateTo({
            url: '/pages/instructions/instructions'
        });
    },

    // 打开设置
    openSettings() {
        this.setData({ showSettings: true });
    },

    // 关闭设置
    closeSettings() {
        this.setData({ showSettings: false });
    },

    // 切换音乐
    toggleMusic(e) {
        const enabled = e.detail.value;
        this.setData({ musicEnabled: enabled });
        audioManager.toggleMusic(enabled);
        this.autoSaveSettings(); // 自动保存
    },

    // 切换音效
    toggleSound(e) {
        const enabled = e.detail.value;
        this.setData({ soundEnabled: enabled });
        audioManager.toggleSound(enabled);
        this.autoSaveSettings(); // 自动保存
    },

    // 调整音量
    changeVolume(e) {
        const volume = e.detail.value;
        this.setData({
            volume: volume,
            volumePercent: volume
        });
        audioManager.setVolume(volume / 100);
        this.autoSaveSettings(); // 自动保存
    },

    // 自动保存设置（每次更改时调用）
    autoSaveSettings() {
        const { musicEnabled, soundEnabled, volume } = this.data;
        app.globalData.audioSettings = {
            musicEnabled,
            soundEnabled,
            volume: volume / 100
        };
        app.saveSettings();
    },

    // 恢复默认设置
    resetSettings() {
        const defaults = {
            musicEnabled: true,
            soundEnabled: true,
            volume: 70,
            volumePercent: 70
        };

        this.setData(defaults);

        // 应用默认设置
        audioManager.setVolume(0.7);
        audioManager.toggleMusic(true);
        audioManager.toggleSound(true);

        // 保存默认设置
        app.globalData.audioSettings = {
            musicEnabled: true,
            soundEnabled: true,
            volume: 0.7
        };
        app.saveSettings();
    }
});
