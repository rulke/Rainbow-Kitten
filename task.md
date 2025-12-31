# 彩色贪吃蛇 - 小游戏重构任务

## 阶段1：项目结构重构 ✅

- [x] 创建 `game.json` 配置文件
- [x] 创建 `game.js` 入口文件
- [x] 修改 `project.config.json` 为小游戏类型
- [x] 创建适配器层 `libs/weapp-adapter.js`

## 阶段2：核心游戏引擎适配 ✅

- [x] 提取游戏核心逻辑到 `js/game/` 目录
- [x] 适配 Canvas API 到小游戏环境
- [x] 迁移 `GameState.js` 核心状态管理 (ES6模块化)
- [x] 更新 `constants.js` 配置

## 阶段3：Canvas UI 重写 ✅

- [x] 创建 `js/ui/` 目录
- [x] 实现 `Button.js` 按钮组件
- [x] 实现 `Slider.js` 滑动条组件
- [x] 实现 `Switch.js` 开关组件

## 阶段4：场景管理系统 ✅

- [x] 创建 `js/scenes/` 目录
- [x] 实现 `SceneManager.js` 场景管理器
- [x] 实现 `MenuScene.js` 主菜单场景
- [x] 实现 `LevelSelectScene.js` 关卡选择场景
- [x] 实现 `GameScene.js` 游戏场景
- [x] 实现 `SettingsScene.js` 设置场景
- [x] 实现 `InstructionsScene.js` 说明场景

## 阶段5：音频和设置迁移 ✅

- [x] 适配 `audio.js` 到小游戏 API
- [x] 迁移设置存储逻辑

## 阶段6：清理和优化 ✅

- [x] 删除小程序文件 (pages/, utils/, app.*)
- [ ] 真机测试
- [ ] 性能优化
- [ ] Bug修复

---

## 当前项目结构

```
miniprogram/
├── game.json          # 小游戏配置
├── game.js            # 入口文件
├── project.config.json
├── js/
│   ├── main.js
│   ├── libs/
│   ├── game/
│   ├── scenes/
│   ├── ui/
│   └── utils/
└── assets/
    └── audio/
```