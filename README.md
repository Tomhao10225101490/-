# 函数图像绘制器 (Function Graph Viewer)

一个轻量级的 Web 函数图像绘制工具：输入数学表达式，即可实时查看函数曲线。

## 功能

- 输入 `f(x)` 表达式并绘制图像
- 自定义 X / Y 轴范围
- 自动适配 Y 轴
- 鼠标悬停查看坐标与函数值
- 内置常用函数示例

## 支持的语法

- 变量：`x`
- 四则运算：`+` `-` `*` `/`
- 幂运算：`x^2`、`x^(1/2)`
- 函数：`sin`、`cos`、`tan`、`log`、`exp`、`sqrt`、`abs`
- 常数：`pi`、`e`

## 本地运行

本项目为纯静态页面，无需构建。

```bash
# 方式一：直接用浏览器打开
open index.html

# 方式二：启动本地静态服务器
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

## 在线演示

部署到 GitHub Pages 后，可通过 Pages 地址直接访问。

## 技术栈

- HTML / CSS / JavaScript
- [math.js](https://mathjs.org/) — 数学表达式解析与计算
- Canvas — 图像绘制

## 示例

| 表达式 | 说明 |
|--------|------|
| `sin(x)` | 正弦函数 |
| `x^2` | 抛物线 |
| `x^3 - 3*x` | 三次函数 |
| `exp(-x^2)` | 高斯曲线 |

## License

MIT
