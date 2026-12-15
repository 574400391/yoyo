# YoYo 的奇妙星球

一个静态家庭首页。直接打开 index.html 即可预览，无需安装依赖或运行构建。游戏在各自的仓库维护，本站仅展示封面和链接。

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

播放按钮支持 purple、blue 和 green。地址请填写已发布的独立游戏网址。

为相册添加回忆时，先在仓库外把原照转成方形插画，确认没有个人信息及定位元数据后再将 WebP 插画放进 assets/album。在 memories 数组添加一项。

```js
{
  title: '回忆标题',
  image: 'assets/album/example.webp',
  caption: '点开大图时显示的一句话'
}
```

本地圆体字体只包含已有页面使用的字形。新增文字中缺少的字形会使用系统字体。字体授权说明在 assets/fonts 目录。

## 发布

目标仓库为 [574400391/yoyo](https://github.com/574400391/yoyo)。发布源为 main 分支根目录，保留 .nojekyll 和静态资源的相对路径。预期站点地址为 https://574400391.github.io/yoyo/ 。

发布前核对 Git 文件清单和插画内容。页面请求搜索引擎不收录，公开站点的文件仍可通过链接直接访问。不要将原照、私人文档或带有真实姓名、学校、住址的素材提交到此仓库。
