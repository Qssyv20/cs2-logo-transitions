# CS2 Logo Transitions

《2026 CS2 顶级赛事回顾》里的队标转场，提取成了独立的 Python + ModernGL 工具。输入一张透明 PNG 和一段视频，就能输出带金属扫光、轮廓发光和动态蒙版的 MP4。

![八种转场依次演示，图形和背景均由程序绘制](assets/preview.gif)

## 先跑一条

在 Windows、Python 3.12 和支持 OpenGL 3.3 的显卡环境下测试。下载并解压 [源码 ZIP](https://github.com/Qssyv20/cs2-logo-transitions/archive/refs/heads/main.zip)，在有 `render.py` 的文件夹打开 PowerShell，依次运行

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe render.py --style spiral --title SPIRAL
```

打开生成的 `reveal.mp4`。第一次运行不需要准备素材，示例徽标和日出背景由代码绘制。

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

这是队标动效的独立版。原片的地球、完整时间轴、赛事转播、战队图形和配乐均未打包。请自行准备有权使用的素材。
