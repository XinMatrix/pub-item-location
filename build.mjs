// 构建 index.html
// ----------------------------------------------------------------------------
//   node build.mjs
//
// 把 src/template.html + src/prompts.mjs + 下面这份示例数据，拼成一个单文件
// 页面。产物 index.html 可以直接双击打开（看清单），或者丢到任意静态托管上
// （完整功能）。改动模板或提示词之后重新跑一遍就行。
//
import fs from 'node:fs';
import path from 'node:path';
import { SYS_EXTRACT, SYS_REVISE, SYS_ASK } from './src/prompts.mjs';

const HERE = import.meta.dirname;
const TPL = path.join(HERE, 'src', 'template.html');
const OUT = path.join(HERE, 'index.html');
const REPO = 'https://github.com/XinMatrix/pub-item-location';

// 示例数据：一个虚构的出租屋，60 条。不是任何真实家庭的记录。
const seed = {
  meta: {
    title: '虚构出租屋 · 示例数据',
    note: '示例数据是编的，用来演示这套记录长什么样。清空后可以填自己的。'
  },
  items: [
    // 玄关
    { name: '雨伞', path: ['玄关', '鞋柜', '上层'] },
    { name: '鞋油', path: ['玄关', '鞋柜', '上层'] },
    { name: '备用口罩', path: ['玄关', '鞋柜', '上层'], qty: 20 },
    { name: '拖鞋', path: ['玄关', '鞋柜', '下层'], qty: 2 },
    { name: '鞋拔子', path: ['玄关', '鞋柜', '下层'] },
    { name: '钥匙串', path: ['玄关', '门口挂钩'] },
    { name: '快递刀', path: ['玄关', '门口挂钩'] },

    // 书桌
    { name: '台灯', path: ['书桌', '桌面'] },
    { name: '显示器', path: ['书桌', '桌面'] },
    { name: '键盘', path: ['书桌', '桌面'] },
    { name: '鼠标', path: ['书桌', '桌面'] },
    { name: '签字笔', path: ['书桌', '桌面', '笔筒'], qty: 5 },
    { name: '剪刀（小）', path: ['书桌', '桌面', '笔筒'] },
    { name: 'U 盘', path: ['书桌', '桌面', '笔筒'] },
    { name: '充电器', path: ['书桌', '右侧抽屉'] },
    { name: '数据线', path: ['书桌', '右侧抽屉'], qty: 2 },
    { name: '充电宝', path: ['书桌', '右侧抽屉'] },
    { name: '社保卡复印件', path: ['书桌', '左侧抽屉'] },
    { name: '保修卡和说明书', path: ['书桌', '左侧抽屉'] },
    { name: 'A4 纸', path: ['书桌', '桌下收纳箱'] },
    { name: '打印墨盒', path: ['书桌', '桌下收纳箱'] },
    { name: '旧笔记本', path: ['书桌', '桌下收纳箱'] },

    // 厨房
    { name: '挂面', path: ['厨房', '吊柜', '上层'] },
    { name: '干香菇', path: ['厨房', '吊柜', '上层'] },
    { name: '咖啡豆', path: ['厨房', '吊柜', '下层'] },
    { name: '速溶咖啡', path: ['厨房', '吊柜', '下层'] },
    { name: '糖包', path: ['厨房', '吊柜', '下层'] },
    { name: '电水壶', path: ['厨房', '台面'] },
    { name: '砧板', path: ['厨房', '台面'] },
    { name: '杂物盒（调料、电池、橡皮筋）', path: ['厨房', '台面'] },
    { name: '洗洁精', path: ['厨房', '水槽下方'] },
    { name: '钢丝球', path: ['厨房', '水槽下方'] },
    { name: '垃圾袋', path: ['厨房', '水槽下方'] },

    // 卫生间
    { name: '牙刷（备用）', path: ['卫生间', '镜柜'] },
    { name: '牙膏', path: ['卫生间', '镜柜'] },
    { name: '剃须刀', path: ['卫生间', '镜柜'] },
    { name: '白色小瓶（不知道是什么）', path: ['卫生间', '镜柜'], unsure: true },
    { name: '洗衣液', path: ['卫生间', '洗手台下方'] },
    { name: '洁厕灵', path: ['卫生间', '洗手台下方'] },
    { name: '备用毛巾', path: ['卫生间', '洗手台下方'], qty: 3 },

    // 卧室
    { name: '眼罩', path: ['卧室', '床头柜', '上层抽屉'] },
    { name: '耳塞', path: ['卧室', '床头柜', '上层抽屉'] },
    { name: '体温计', path: ['卧室', '床头柜', '上层抽屉'] },
    { name: '退烧药', path: ['卧室', '床头柜', '下层'] },
    { name: '创可贴', path: ['卧室', '床头柜', '下层'] },
    { name: '肠胃药', path: ['卧室', '床头柜', '下层'] },
    { name: '行李箱', path: ['卧室', '衣柜', '顶层'] },
    { name: '换季被子', path: ['卧室', '衣柜', '顶层'] },
    { name: '牙膏（旅行装）', path: ['卧室', '衣柜', '顶层', '行李箱'] },
    { name: '数据线（备用）', path: ['卧室', '衣柜', '顶层', '行李箱'] },
    { name: '毕业证', path: ['卧室', '床下', '收纳箱'] },
    { name: '相册', path: ['卧室', '床下', '收纳箱'] },
    { name: '旧书', path: ['卧室', '床下', '收纳箱'], qty: 15 },

    // 阳台
    { name: '螺丝刀', path: ['阳台', '折叠桌下', '工具箱'], qty: 3 },
    { name: '扳手', path: ['阳台', '折叠桌下', '工具箱'] },
    { name: '卷尺', path: ['阳台', '折叠桌下', '工具箱'] },
    { name: '绝缘胶带', path: ['阳台', '折叠桌下', '工具箱'] },
    { name: '拖把', path: ['阳台', '墙角'] },
    { name: '扫帚', path: ['阳台', '墙角'] },
    { name: '快递纸箱', path: ['阳台'] }
  ]
};

// 自检：示例数据里不许出现真实记录里的独特写法。
// 这个仓库是公开的，示例数据被搬错一次就收不回来了，宁可构建失败。
const BANNED = ['室友', '铝碳酸镁', '二硫化硒', '磁吸挂钩', 'iGO', '关东煮', '暖气片'];
const leaked = BANNED.filter(w => JSON.stringify(seed).includes(w));
if (leaked.length) {
  console.error('✗ 示例数据里出现了真实记录的痕迹：' + leaked.join('、'));
  process.exit(1);
}

const tpl = fs.readFileSync(TPL, 'utf8').replace(/\r\n/g, '\n');

// 把模板里的品牌位换成开源版的说法
const swap = [
  [
    '<title>口述物品台账 · 试用版 | 鑫创矩阵</title>',
    '<title>口述物品台账 · 开源版</title>'
  ],
  [
    '<a class="back" href="https://xinmatrix.top/#/ledger/item-location">← 回项目记录</a>',
    `<a class="back" href="${REPO}">← GitHub 仓库</a>`
  ],
  [
    `alert("双击打开的文件（file://）浏览器不给麦克风权限。用线上这份 https://xinmatrix.top/f/loc7m2k/ 再试。");`,
    `alert("双击打开的文件（file://）浏览器不给麦克风权限。起一个本地静态服务（http://localhost:8000 之类）再打开这一页。");`
  ],
  [
    `  <div class="notice">
    <b>这是试用版。</b>台账里那 60 条是编出来的示例——一个虚构的出租屋，不是任何人家里真实的记录。
    你可以直接用它试一遍流程，也可以清空后填自己的。<b>所有数据只存在你这台设备的浏览器里</b>，
    不会传到本站的服务器；调用模型用的是你自己填的接口和密钥。
  </div>`,
    `  <div class="notice">
    <b>这是开源版。</b>下面那 60 条是编出来的示例——一个虚构的出租屋，不是任何人家里真实的记录。
    清空之后填自己的就行。<b>所有数据只存在你这台设备的浏览器里</b>，没有服务器也没有账号；
    调用模型用的是你自己填的接口和密钥。用法和已知限制写在仓库的 README 里。
  </div>`
  ]
];

let html = tpl;
for (const [from, to] of swap) {
  if (!html.includes(from)) {
    console.error('✗ 模板里找不到这段，先看看 src/template.html 是不是改了：\n' + from.slice(0, 80));
    process.exit(1);
  }
  html = html.split(from).join(to);
}

// 用 split/join 而不是 replace：内容里若出现 $& 之类不会被当成替换指令
const PROMPTS = JSON.stringify({ extract: SYS_EXTRACT, revise: SYS_REVISE, ask: SYS_ASK });
html = html.split('/*__SEED__*/').join(JSON.stringify(seed))
           .split('/*__PROMPTS__*/').join(PROMPTS);

fs.writeFileSync(OUT, html, 'utf8');

const areas = [...new Set(seed.items.map(i => i.path[0]))];
console.log('✓ 已生成 index.html');
console.log('  示例条目 ' + seed.items.length + ' 条，' + areas.length + ' 个区域：' + areas.join('、'));
console.log('  文件大小 ' + (html.length / 1024).toFixed(1) + ' KB（单文件）');
