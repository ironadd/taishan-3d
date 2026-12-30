# 岱岳雄魂 · 泰山 3D 全景交互数字山水 (Mount Tai 3D)

**[在线游览 · Live tour ↗](https://ironadd.github.io/taishan-3d/)**　·　[山河入境 · Explore China in 3D](https://ironadd.github.io/)

沿十八盘登南天门，经天街上玉皇顶，在日观峰等日出。<br>
Climb the Eighteen Bends, pass beneath the stone arch of the South Heaven Gate and head east along Tianjie. Change the time of day to catch sunrise from Riguan Peak.

[![泰山三维游览 · Mount Tai](https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/taishan.webp)](https://ironadd.github.io/taishan-3d/)

沿十八盘上南天门，穿过券洞后向东逛天街。从天街可以去碧霞祠，也可以经过唐摩崖和五岳独尊登上玉皇顶。在五岳独尊附近向东转，就能前往日观峰的拱北石。

本项目采用 Three.js、WebGL 和 Web Audio API，在浏览器内生成山体、古建、石刻、松林、云海与环境音。为方便在十处取景点之间游览，模型压缩了地形高差和景点间距。徒步海拔由景点标记分段估算，极顶沿用碑刻标高。请勿用作实地导航、测绘或文物复原依据。

## 操作

| 功能 | 使用方法 |
| --- | --- |
| 观景 | 从底栏选景点，拖动旋转，滚轮或双指缩放。按 H 可收起和恢复界面。 |
| 徒步 | 先选景点再进入徒步，拖动调整朝向。WASD 或方向键移动，Shift 加速，空格跳跃，Esc 退出。触屏可用左下角方向键。 |
| 巡礼 | 点击「自動登岱巡禮」开始自动运镜，点击画面即可中断。 |
| 天象 | 切换日出、晴昼、晚霞和夜景，或单独调整时间、云层高度、浓度和雾气。 |

## 场景取材

- [《泰山志》南天门](https://shandong-chorography.org/database/b9/section/1/article/351/)记载了城台和摩空阁的开间、进深与高度。模型据此调整城台比例、三开间阁楼、券洞和重檐。登山线次序参考[泰山景区红门游览线](https://tsgw.taian.gov.cn/art/2021/5/26/art_198322_10286095.html)。
- [碧霞祠](https://tsgw.taian.gov.cn/art/2026/3/23/art_363608_10320982.html)模型区分了正殿铜瓦和配殿灰色屋面。院内有台阶、御碑亭、铜碑和香炉。
- [唐摩崖《纪泰山铭》](https://tsgw.taian.gov.cn/art/2023/4/13/art_322517_1585.html)采用圆额和两行竖题。正文仅展示开篇节选，其余以风化笔画表示。题字由浏览器字体绘制。

## 本地运行

推荐使用 Node.js 20 和 npm。在项目目录执行以下命令。

```bash
npm ci
npm run dev
```

单独运行几何与导航测试可使用 `npm test`。运行 `npm run build` 时会先执行测试，再将静态站点写入 `dist/`。用 `npm run preview` 检查生产构建。

## 修改模型

- [blueprint.js](src/world/blueprint.js) 管理路线控制点、地基范围、徒步起点和取景位置。[trails.js](src/world/trails.js) 按每段的水平弧长生成连续踏面。山体开挖、护栏和夜间灯点共用这些采样点。
- [architecture.js](src/world/architecture.js) 负责门洞、楼阁、院落和路面。[roofs.js](src/world/roofs.js) 生成屋面、瓦垄、檐口和屋脊。[rocks.js](src/world/rocks.js) 管理摩崖、石刻和奇石。
- [navigation.js](src/world/navigation.js) 从地形三角形、独立建筑构件、石块和简化树干建立碰撞查询。先建立碰撞数据，再按区域和材质[合并静态网格](src/world/batching.js)，保留拱券下方的通行空间。
- [回归测试](test/world.test.js) 对三条路线的中线及左右各 0.75 个场景单位做双向通行检查，并覆盖门洞净空、冲刺、跳跃、取景点切换与自动巡礼。细枝、树叶和脊饰不单独做碰撞。

## 授权

本项目的原创代码及程序生成内容采用 [MIT 许可证](./LICENSE)，可用于商业游戏、修改及再分发。分发本软件的副本或实质性部分时，请保留版权声明和许可声明。Three.js 以及页面引用的字体等第三方资源沿用各自的许可条款。

## 下一站 · Where to next?

<table>
<tr>
<td align="center" width="33%"><a href="https://ironadd.github.io/huashan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/huashan.webp" alt="华山 · Mount Hua"><br><strong>华山</strong><br><sub>Mount Hua</sub></a><br><a href="https://github.com/ironadd/huashan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/songshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/songshan.webp" alt="嵩山 · Mount Song"><br><strong>嵩山</strong><br><sub>Mount Song</sub></a><br><a href="https://github.com/ironadd/songshan-3d">源码 · Code</a></td>
<td align="center" width="33%"><a href="https://ironadd.github.io/nanyue-hengshan-3d/"><img width="235" src="https://raw.githubusercontent.com/ironadd/ironadd.github.io/main/assets/nanyue-hengshan.webp" alt="南岳衡山 · Mount Heng, Hunan"><br><strong>南岳衡山</strong><br><sub>Mount Heng, Hunan</sub></a><br><a href="https://github.com/ironadd/nanyue-hengshan-3d">源码 · Code</a></td>
</tr>
</table>

**[山河入境 · 数字中国 3D 山河](https://ironadd.github.io/)**　·　[查找游线 · Find a route](https://ironadd.github.io/#routes)　·　[系列索引 · All 35 projects](https://github.com/ironadd/ironadd.github.io)

---

**[访问统计说明 · Privacy](https://ironadd.github.io/privacy.html)**　官方演示页只按日期和项目汇总浏览次数，不设置统计 Cookie。自行部署的副本不会上报。

The official demo counts page views by day and project. No analytics cookies. Self-hosted copies do not report.
