# 风铃谷 · Ding-Dong Valley

[在线试玩 · Play in your browser](https://jasonliu-1214.github.io/ding-dong-valley/)

风铃谷的场景来自我女儿的手绘稿。她很想有一个属于自己的世界，我就把她画在纸上的地方做成了一个可以走进去玩的 3D 童话世界。

Ding-Dong Valley began with my daughter’s hand-drawn sketches. She wanted a world of her own, so I turned the places she drew into a 3D storybook world she could step into and play in.

![风铃谷的黄昏，城堡、小径和游乐设施](docs/images/valley.webp)

在线版会先并行加载首屏资源，再在后台缓存其他场景和声音。访客可以在下载时游玩，浏览器保留缓存后也可以离线打开已下载的内容。

The web version loads the first scene’s assets in parallel and downloads the other scenes and sounds in the background. You can play while they download and revisit cached content offline.

## 一起共建风铃谷

如果你家里也有个爱画画、爱想象的孩子，或是你也想为孩子们做点好玩的事，欢迎一起来建风铃谷。可以做一座小屋，把一棵树或一辆小车做得更细，也可以设计一个孩子会想玩第二遍的小游戏。

一张草图、一个孩子提出来的点子，都可以是下一处新风景。欢迎到 [Issues](https://github.com/JasonLiu-1214/ding-dong-valley/issues) 分享，也欢迎带着模型预览或实机截图提交 PR。

## Build the valley with us

If you have a child who loves to draw and imagine, or you’d simply like to make something fun for kids, come build the valley with us. Model a little house, add detail to a tree or a toy car, or invent a small game a child might ask to play again.

A sketch or an idea from a child could become the valley’s next discovery. Share it in [Issues](https://github.com/JasonLiu-1214/ding-dong-valley/issues), or open a pull request with a model preview or in-game screenshot.

![小兔从星糖塔顶准备滑下，准备穿过三道星铃](docs/images/star-slide.webp)

## 本地运行 · Run locally

需要 Node.js 24 和支持 WebGL 2 的浏览器。 Requires Node.js 24 and a WebGL 2 browser.

```sh
cd Zoo-topia/project
npm ci
npm run dev
```

场景和模型位于 [src/rebuilt](Zoo-topia/project/src/rebuilt)，素材位于 [public](Zoo-topia/project/public)。第三方署名见素材旁的 CREDITS 和 [licenses](Zoo-topia/licenses)。

Scenes and models live in [src/rebuilt](Zoo-topia/project/src/rebuilt), with assets in [public](Zoo-topia/project/public). See the accompanying CREDITS files and [licenses](Zoo-topia/licenses) for third-party attributions.
