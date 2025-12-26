// app.js
App({
  globalData: {
    audioSettings: {
      volume: 0.7,
      musicEnabled: true,
      soundEnabled: true
    },
    highScores: {},
    unlockedLevels: [1] // 已解锁的关卡
  },

  onLaunch() {
    // 加载本地存储的设置
    this.loadSettings();
  },

  loadSettings() {
    try {
      const audioSettings = wx.getStorageSync('audioSettings');
      if (audioSettings) {
        this.globalData.audioSettings = audioSettings;
      }
      const highScores = wx.getStorageSync('highScores');
      if (highScores) {
        this.globalData.highScores = highScores;
      }
      const unlockedLevels = wx.getStorageSync('unlockedLevels');
      if (unlockedLevels) {
        this.globalData.unlockedLevels = unlockedLevels;
      }
    } catch (e) {
      console.error('加载设置失败:', e);
    }
  },

  saveSettings() {
    try {
      wx.setStorageSync('audioSettings', this.globalData.audioSettings);
      wx.setStorageSync('highScores', this.globalData.highScores);
      wx.setStorageSync('unlockedLevels', this.globalData.unlockedLevels);
    } catch (e) {
      console.error('保存设置失败:', e);
    }
  }
});
