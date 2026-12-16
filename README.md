# CS2 Logo Transitions

《2026 CS2 顶级赛事回顾》里的两套动效，用 Python + ModernGL 单独渲染成 MP4。可以用透明 PNG 和视频做队标转场，也可以用经纬度生成[地球航线和片尾](#globe)。

![八种转场依次演示，图形和背景均由程序绘制](assets/preview.gif)

## 先跑一条

在 Windows、Python 3.12 和支持 OpenGL 3.3 的显卡环境下测试。下载并解压 [源码 ZIP](https://github.com/Qssyv20/cs2-logo-transitions/archive/refs/heads/main.zip)，在有 `render.py` 的文件夹打开 PowerShell，依次运行

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe render.py --style spiral --title SPIRAL
```

打开生成的 `reveal.mp4`。第一次运行不需要准备素材，示例徽标和日出背景由代码绘制。

<a id="globe"></a>
## 地球航线和片尾

![上海飞往科隆，随后拉远展示全年赛事地点](assets/globe.gif)

按上面的步骤安装依赖后，在仓库根目录运行。第一条生成上海飞科隆的 `flight.mp4`，第二条生成片尾 `finale.mp4`。

```powershell
.\.venv\Scripts\python.exe globe.py --title "COLOGNE MAJOR"
.\.venv\Scripts\python.exe globe.py --finale
```

起点和终点都按经度、纬度填写，东经和北纬为正。下面从香港飞往北京，中文标题需要指定支持中文的字体文件。

```powershell
.\.venv\Scripts\python.exe globe.py --start 114.172 22.303 --end 116.28 39.911 --title "IEM北京" --font "$env:WINDIR\Fonts\msyh.ttc" --height 1080 --fps 60 --seconds 3 --out beijing.mp4
```

省略 `--title` 会让地球居中，方便后期叠字。起终点相同可以直接推近第一站。片尾沿原片镜头从新加坡向西转动，按经度从东到西点亮 [tour.json](tour.json) 中的 22 站，背面的点会被球体遮挡。用 `--finale --tour my-tour.json` 可换成自己的 1 至 64 个地点，镜头路径保持不变。

[globe.py](globe.py) 负责传入坐标、贴图和时间并编码视频。[globe.frag](globe.frag) 逐像素计算视线与球面的交点，混合昼夜贴图和云层，再沿大圆绘制航线。地球贴图由 [Solar System Scope](https://www.solarsystemscope.com/textures/) 提供，使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授权，分享渲染结果时请保留[署名和修改说明](assets/earth/CREDITS.md)。

## 换成自己的队标和视频

把透明底的 `logo.png` 和 `clip.mp4` 放在当前目录，运行

```powershell
.\.venv\Scripts\python.exe render.py --logo logo.png --video clip.mp4 --style claws --title "MY TEAM" --color FF8746 --height 1080 --fps 60 --hold 1.2 --duration 5 --out team.mp4
```

- 前 0.2 秒入场，随后展示队标。上例在第 1.4 秒开始播放素材，前约半秒通过蒙版显现。想保留完整的举杯动作，可以在素材开头多留 0.6 秒。
- `--duration` 是视频素材使用时长上限，默认 1.8 秒。输出为 **16:9 无声 MP4**，视频居中裁切，音轨可在剪辑软件内另配。已有文件不会被覆盖。
- `--height` 可选 360、720、1080，`--fps` 可选 24、25、30、50、60。默认 720p30。
- `--color` 控制环境光和示例图形的颜色，自备 PNG 保留原色。深色标志建议提供浅色版本。中文队名请用 `--font` 指定支持中文的本地字体路径。
- 如果提示找不到 OpenGL 上下文，请检查显卡驱动和 OpenGL 3.3 支持情况。测试命令为 `.\.venv\Scripts\python.exe smoke_test.py`。

## 选一种动作

| `--style` | 动作 | 原片对应战队 |
|---|---|---|
| `cross` | 双向交叉展开 | PARIVISION |
| `hive` | 六边形蜂巢扩散 | Vitality |
| `slash` | 斜向条带交错 | NAVI |
| `spiral` | 龙尾旋开 | Spirit |
| `petals` | 六瓣光圈展开 | Legacy |
| `wing` | 弧形羽翼扫过 | Falcons |
| `jaw` | M 形上下张开 | MOUZ |
| `claws` | 三道爪痕依次划开 | FURIA |

## 源码从哪里看

[render.py](render.py) 的 `badge()` 从透明度通道计算有符号距离场。每个像素都记录它到队标轮廓的距离，内部为负，外部为正。

[transition.frag](transition.frag) 的 `crest()` 读取距离场。入场时先对采样坐标做分片变换，利用距离场梯度计算倒角和高光。实拍开始后，`core` 表示队标轮廓，`edge` 表示每种转场的动态边界，取两者的并集就能逐步露出视频。替换队标会改变轮廓，展开方式由预设决定。

这是地球和队标动效的独立示例。原片的完整时间轴、片尾文案、赛事转播、战队图形和配乐均未打包。请自行准备有权使用的素材。
