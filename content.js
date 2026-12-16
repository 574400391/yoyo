// 站内游戏使用相对路径，也可以填写其他游戏项目的完整网址。
const games = [
  {
    title: '飞兔大冒险',
    intro: '跳过七座浮岛，点亮灯塔！',
    cover: 'assets/games/jump.webp',
    url: 'games/jump/',
    color: 'green'
  },
  {
    title: '超级造车厂',
    intro: '装上大轮子，开去闯山坡！',
    cover: 'assets/games/cars.webp',
    url: 'games/cars/',
    color: 'blue'
  },
  {
    title: '超级弹珠轨道',
    intro: '让一百颗弹珠弹出音乐！',
    cover: 'assets/games/marbles.webp',
    url: 'games/marbles/',
    color: 'purple'
  },
  {
    title: '挖掘机大工地',
    intro: '往下挖，找找恐龙化石！',
    cover: 'assets/games/dig.webp',
    url: 'games/dig/',
    color: 'orange'
  },
  {
    title: '拆楼大作战',
    intro: '橡皮鸭能撞倒城堡吗？',
    cover: 'assets/games/demolition.webp',
    url: 'games/demolition/',
    color: 'green'
  },
  {
    title: '恐龙拼装实验室',
    intro: '拼一只会飞的彩虹恐龙！',
    cover: 'assets/games/dino.webp',
    url: 'games/dino/',
    color: 'orange'
  },
  {
    title: '戴森球',
    intro: '发射太阳帆，收集星星的能量！',
    cover: 'assets/games/dyson.webp',
    url: 'https://574400391.github.io/daisenhuan/',
    color: 'purple'
  },
  {
    title: '过山车',
    intro: '坐稳啦！一起冲上云霄吧！',
    cover: 'assets/games/coaster.webp',
    url: 'https://574400391.github.io/guoshanche/',
    color: 'blue'
  },
  {
    title: '乐高拼搭',
    intro: '用小小积木，搭出大大世界！',
    cover: 'assets/games/blocks.webp',
    url: 'https://574400391.github.io/lego/',
    color: 'green'
  }
]

// code 为公开行政区划代码，point 取自底图相应区域的 center。
const places = [
  { city: '北京', name: '大兴动物园', icon: 'tiger', code: '110115', point: [551, 221.81], below: true },
  { city: '北京', name: '稻香湖', icon: 'lake', code: '110108', point: [548.4, 216.95], shift: -4 },
  { city: '天津', name: '蓟州', icon: 'hills', code: '120119', point: [561.25, 215.75], shift: 3 },
  { city: '秦皇岛', name: '北戴河', icon: 'beach', code: '130304', point: [582.78, 214.99] },
  { city: '石家庄', name: '石家庄市', region: '河北', icon: 'city', code: '130100', point: [531.88, 244.33] },
  { city: '德州', name: '欧乐堡', icon: 'castle', code: '371425', point: [558.66, 260.68] }
]

// 仅使用检查过的插画，不要把家庭原照放进仓库。
function albumPhoto(name, title, caption, hasFilm = false) {
  return {
    title,
    caption,
    image: 'assets/album/' + name + '.webp',
    thumbnail: 'assets/album/thumbs/' + name + '.webp',
    film: hasFilm ? 'assets/album/films/' + name + '.mp4' : null
  }
}

const memories = [
  albumPhoto('greenhouse', '温室里的长颈鹿', '长颈鹿坐下来，刚好和我一样高！', true),
  albumPhoto('waterfall', '和爸爸听瀑布', '瀑布哗啦啦，我趴在爸爸肩上笑哈哈。', true),
  albumPhoto('two-rocks', '一人一座山', '你站那座山，我站这座山，中间只隔一步远。', true),
  albumPhoto('peek', '从指缝里看你', '两根手指搭个小窗户，嘿，看见你啦！', true),
  albumPhoto('golden-flowers', '两朵小黄花', '一人一朵小黄花，身后还有一整片晚霞。', true),
  albumPhoto('salute', '换个姿势再来', '一、二、三！这次把剪刀手举到帽檐边。', true),
  albumPhoto('willows', '花海里的妈妈', '妈妈戴着粉口罩，我还是看见她笑了。', true),
  albumPhoto('rainbow-walk', '牵着彩虹去看海', '彩虹穿在身上，小手牵在妈妈手里。', true),
  albumPhoto('sandcastle', '沙滩上的小秘密', '妈妈把手伸过来，猜猜我的小拳头里藏了什么？', true),
  albumPhoto('tricycle', '妈妈请上车', '小司机握好车把，载着妈妈拐个大弯！', true),
  albumPhoto('autumn', '落叶里的笑声', '脚下一踩，咔嚓咔嚓，树叶也会讲笑话！', true),
  albumPhoto('blue', '蓝色的全家福', '我们三个挤一挤，让小鱼也游进镜头里。', true),
  albumPhoto('train', '小小列车长', '扶好我的蓝帽子，和妈妈一起出发啦！', true),
  albumPhoto('picnic', '树荫下的野餐', '阳光从树叶缝里钻出来，给我的烤肠加点料。', true),
  albumPhoto('gong', '看我这一招', '大锣还没响，小小功夫高手已经摆好架势了！', true)
]
