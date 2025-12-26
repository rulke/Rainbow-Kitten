// pages/levels/levels.js
const { levelData, colorMap } = require('../../utils/constants');

Page({
    data: {
        levels: levelData,
        colorMap: colorMap
    },

    goBack() {
        wx.navigateBack();
    },

    selectLevel(e) {
        const levelId = e.currentTarget.dataset.id;
        wx.navigateTo({
            url: `/pages/game/game?level=${levelId}`
        });
    }
});
