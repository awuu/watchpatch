<div align="center">

<img src="../src/shared/icon.png" width="96" alt="">

# WatchPatch

**为屏幕上的任何进度条显示剩余时间。**<br>
任务完成、卡住或进度条消失时提醒你。电脑和手机都能看。

[English](../README.md) · [Polski](README.pl.md) · **中文** · [Русский](README.ru.md)

[**下载 Windows 版**](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch-Setup.exe)

<img src="demo.gif" width="704" alt="WatchPatch">

</div>

有些安装程序、导出和复制窗口只显示进度条，不显示剩余时间。WatchPatch 直接读取进度条本身，因此适用于任何程序。

## 使用方法

<table>
<tr><td width="50%"><img src="select.png" alt=""></td><td width="50%"><img src="watching-light.png" alt=""></td></tr>
<tr><td><b>1. 按 <kbd>Win</kbd> + <kbd>Alt</kbd> + <kbd>P</kbd>，框选进度条</b><br>请包括整个进度条及其末端。按 <kbd>Esc</kbd> 取消。</td><td><b>2. 去做别的事</b><br>胶囊窗口会显示剩余时间，可以拖到任意位置。</td></tr>
</table>

## 清楚说明当前状态

<img src="states-zh.png" alt="">

完成、卡住和消失是三种不同的情况。读数不确定时，WatchPatch 不会猜测百分比。

## 在手机上查看

正在安装游戏，又想离开房间？打开**手机面板**并扫描二维码。手机需要连接同一 Wi-Fi。你会看到百分比、剩余时间和进度条画面。面板默认关闭，只能查看，不能控制电脑，每次打开都会生成新的私密链接。如果 Windows 防火墙询问，请允许在专用网络上访问。

<img src="phone.png" width="640" alt="">

## 设置

四种语言、自定义快捷键、浅色和深色模式。默认情况下，应用在时钟旁边等待。关闭“在后台运行”后，关闭窗口即退出应用，之后可在“开始”菜单中输入 WatchPatch 重新打开。

<p><img src="welcome.png" width="32%" alt=""> <img src="home-light.png" width="32%" alt=""> <img src="home-dark.png" width="32%" alt=""></p>

## 安装

- [`WatchPatch-Setup.exe`](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch-Setup.exe)：安装程序，会询问语言并添加到“开始”菜单。
- [`WatchPatch.exe`](https://github.com/awuu/watchpatch/releases/latest/download/WatchPatch.exe)：免安装版。

文件没有付费签名，Windows 可能会显示警告。请选择 **更多信息 → 仍要运行**。

## 隐私

画面只保存在内存中，不会发送到互联网。唯一的例外是手机面板：打开后，家庭网络中拥有链接的手机可以看到所选区域。连接使用普通 HTTP，请只在可信网络中使用。

读取精度、算法说明和限制请参阅[英文 README](../README.md)。
