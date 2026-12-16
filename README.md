# YoYo 的奇妙星球

一个静态家庭首页，包含成长相册和游戏乐园。六款游戏随本站发布，戴森球、过山车和乐高拼搭继续使用各自的仓库。无需安装项目依赖或运行构建。本地预览可在项目根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，然后打开 http://127.0.0.1:8000/ 。

## 站内游戏

| 游戏 | 玩法 |
| --- | --- |
| [飞兔大冒险](games/jump/) | 七关浮岛冒险。左右方向键移动，空格跳跃，Shift 冲刺。手机横屏左滑杆、右按键。点关卡名自由选关，也可用 `games/jump/#2` 直接进入第二关。浏览器记住上次关卡和通关最高星数，存档旗只在本轮生效。使用本地 [Three.js](games/jump/Three-LICENSE.txt)，需要 WebGL 2。 |
| [超级造车厂](games/cars/) | 选择零件，重复点螺旋桨、浮筒或气球可调整数量。试车时按住加速、刹车，点按跳跃。 |
| [超级弹珠轨道](games/marbles/) | 拖放零件，轻点转向或更改音调。单球、百球、慢动作都能运行。离轨的弹珠会落下，球与球互不阻挡。 |
| [挖掘机大工地](games/dig/) | 点泥土挖宝，换车填坑、推土或吊起建材。换工地会重新生成宝藏。 |
| [拆楼大作战](games/demolition/) | 点按或拖动搭积木，也能直接选预设。切到拆楼模式后点一种拆法，每次从同一原稿开始。碰撞由本地 [Matter.js](games/demolition/Matter-LICENSE.txt) 计算。 |
| [恐龙拼装实验室](games/dino/) | 选择六类零件，复活后切换动作。点「存图鉴」收藏，打开图鉴点一只恐龙即可继续拼装。 |

汽车、轨道、积木设计和恐龙图鉴保存在当前浏览器的本地存储里。清除网站数据会移除这些作品。工地每次打开都是新场景。

## 更新内容

编辑 [content.js](content.js)，按想展示的顺序排列条目。新增游戏时，把横版封面放进 assets/games，建议宽高比约为 2 比 1，然后在 games 数组里加一项。

```js
{
  title: '游戏名',
  intro: '一句适合小朋友的介绍',
  cover: 'assets/games/example.webp',
  url: 'https://574400391.github.io/example/',
  color: 'green'
}
```

播放按钮支持 purple、blue、orange 和 green。站内游戏使用相对路径，例如 `games/cars/`。独立游戏填写完整的在线网址。

为相册添加回忆时，先在仓库外把原照转成方形插画，确认没有个人信息及定位元数据后再将 WebP 插画放进 assets/album。把同名的 480 像素缩略图放进 assets/album/thumbs，然后在 memories 数组里添加 `albumPhoto('文件名不含扩展名', '回忆标题', '点开大图时显示的一句话')`。如果只有大图，也可以用以下写法。

```js
{
  title: '回忆标题',
  image: 'assets/album/example.webp',
  caption: '点开大图时显示的一句话'
}
```

### 相册短片

首页只加载缩略图。打开照片再点「播放短片」才会加载对应的 8 秒视频。默认静音，可暂停、拖动进度、重播或切回照片。翻页、关闭相册都会停止播放。短片使用已公开的插画、动画场景和合成音乐，不需要在线生成服务或 API 密钥。

站点直接提供预先生成的 MP4。新插画可以先按上面的方式只显示照片。制作短片时，在 [tools/album-movies.cjs](tools/album-movies.cjs) 的 `scenes` 里以插画文件名为键，设置取景中心、推进幅度和动画函数。用 Node.js 运行以下命令，需安装带 libx264 和 AAC 编码器的 FFmpeg，可通过环境变量 `FFMPEG` 指定可执行文件路径。

```sh
npm install --no-save --package-lock=false @napi-rs/canvas@1.2.1
node tools/album-movies.cjs rainbow-walk
```

上例只重新生成 `assets/album/films/rainbow-walk.mp4`，省略名称会重建所有短片。核对视频后，在对应的 `albumPhoto` 调用中传入第四个参数 `true`。短片目录仅放允许公开的成品。

本地圆体字体只包含已有页面使用的字形。新增文字中缺少的字形会使用系统字体。字体授权说明在 assets/fonts 目录。

## 发布

目标仓库为 [574400391/yoyo](https://github.com/574400391/yoyo)。发布源为 main 分支根目录，保留 .nojekyll 和静态资源的相对路径。预期站点地址为 https://574400391.github.io/yoyo/ 。

发布前核对 Git 文件清单和插画内容。页面请求搜索引擎不收录，公开站点的文件仍可通过链接直接访问。不要将原照、私人文档或带有真实姓名、学校、住址的素材提交到此仓库。
