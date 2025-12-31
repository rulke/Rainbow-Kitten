# 彩色贪吃蛇 - 小游戏重构方案

## 背景

当前项目是小程序架构（WXML/WXSS），需要转换为小游戏架构（Canvas）以满足发布要求。

## 重构进度

### 已完成 ✅

- [x] 项目结构调整 (`game.json`, `game.js`, `project.config.json`)
- [x] 适配器层 (`js/libs/weapp-adapter.js`, `symbol.js`)
- [x] 游戏核心 (`js/game/GameState.js`, `constants.js`)
- [x] UI组件 (`js/ui/Button.js`, `Slider.js`, `Switch.js`)
- [x] 场景管理 (`js/scenes/SceneManager.js`)
- [x] 主菜单 (`MenuScene.js`)
- [x] 关卡选择 (`LevelSelectScene.js`)
- [x] 游戏场景 (`GameScene.js`) - 核心游戏逻辑
- [x] 设置场景 (`SettingsScene.js`)
- [x] 说明场景 (`InstructionsScene.js`)
- [x] 音频管理 (`js/utils/audio.js`)
- [x] 主循环 (`js/main.js`)

### 待测试

- [ ] 真机运行测试
- [ ] 性能优化
- [ ] Bug修复

---

## 新项目结构

```
miniprogram/
├── game.json          # 小游戏配置
├── game.js            # 小游戏入口
├── project.config.json # 已改为小游戏类型
├── js/
│   ├── main.js        # 主循环
│   ├── libs/
│   │   ├── weapp-adapter.js
│   │   └── symbol.js
│   ├── game/
│   │   ├── GameState.js    # 游戏状态管理
│   │   └── constants.js    # 常量配置
│   ├── scenes/
│   │   ├── SceneManager.js
│   │   ├── MenuScene.js
│   │   ├── LevelSelectScene.js
│   │   ├── GameScene.js    # 核心游戏场景
│   │   ├── SettingsScene.js
│   │   └── InstructionsScene.js
│   ├── ui/
│   │   ├── Button.js
│   │   ├── Slider.js
│   │   └── Switch.js
│   └── utils/
│       └── audio.js
└── assets/
    └── audio/
```

---

## 下一步

1. 在微信开发者工具中打开项目
2. 确保 `compileType` 为 `minigame`
3. 真机预览测试
4. 修复发现的问题