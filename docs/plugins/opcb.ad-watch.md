# 投放监控

OPCB·研发维护。面向在 Mac 上值守千川的投放人员。版本 0.1.0-rc.3 为本地候选版，仅在受邀会话中测试。安装与操作见 [用户说明](../../plugins/opcb.ad-watch/0.1.0-rc.3/README.md)。

## 功能与限制

- 顶部切换栏一次显示一个店铺的双看板。运行时切店先撤销旧进程回调，退出旧进程后启动新账户。停止状态只切换选中项。首次添加后启动。旧店停止读取与提醒，切回后重新读取。
- 店名、解析出的数字 ID 和当前选中项通过宿主 artifactStorage.preferences 按社区和身份存储。不保存粘贴链接的其他参数。重复账号会被拒绝，改名保留配置，换 ID 不复制登录资料。删除仅移除列表项，即使删空也不会重建默认店铺。

- 主面板读取北京时间当日账户消耗、整体支付 ROI、成交和订单。执行看板读取商品自选和全店托管计划、预算与余额。自选最多十页，托管读取当前页，未完整读取时提示。无计划、权限不足、页面改版或验证均可能导致缺数。
- 两组随机间隔分别为 15～20 分钟、5～10 分钟。不会在睡眠后补发多轮刷新。看到红线的时间可能晚于实际触线，睡眠、断网、平台数据滞后或验证会增加延迟。以每块看板的更新时间为准。
- 置顶窗口保留规则编辑、忽略、演练、响铃、手机通知和跳到千川查看计划。手机通知初始全部关闭。姓名可选，默认空白，以「收件人 1～3」区分。姓名与设备配置一起加密，不用于手机通知正文及本机推送日志。旧版三组已有设备按原顺序保留开关、文案和目的地。连响可选，首次告警一分钟未处理后再发一次。演练只在本机展示。
- 千川验证由使用人完成，两个看板同时暂停。成功后只重读中断的看板。若窗口被隐藏，在插件内点「显示验证窗口」。登录失败时检查所填账户的访问权。运行库校验失败会中止，检查磁盘和下载网络后重启监控。

## 运行与数据

原生页面使用宿主提供的 React、pages、relay、artifactStorage 和 host。普通插件网页组件无法创建跨应用置顶窗口，也不能按此看板要求读取千川表格。用户点击后才通过声明的本机进程启动伴随窗口。应用不写入系统应用目录，不装登录项，不依赖独立版或额外服务器。完整退出宿主、禁用插件或切换身份后需重新启动。

启动脚本在私有临时目录校验随附源码，按 CPU 从 GitHub Releases 或 npmmirror 下载 Electron 45.7.0，核对内置 SHA-256 后解压。仅缓存运行库压缩包于 ~/Library/Caches/opcb.ad-watch。正常结束后清理临时文件。原生进程负责访问千川、抖店登录及其页面资源。只调用报表查询并读取页面，用户自行操作千川网页。未在宿主中嵌入千川账号或登录凭据。

用户数据位于 ~/Library/Application Support/OPCB-AdWatch，按宿主身份范围摘要与广告账户隔离。千川会话使用独立的本机 Electron 分区。红线设置、忽略项、最近处理日志留在本机。可选手机设置通过 Electron safeStorage 加密，无法加密时拒绝保存。开启后设备标识、所选提醒字段、图标地址和可选会话跳转链接由本机直接提交 api.day.app，图标来自 work.paolab.cn。无插件自建服务，不向频道发送报表。卸载插件不会代删账户目录或缓存。

### 千川报表来源

千川前端 qc-home 的公开脚本 [8808.09ed35218c.js](https://lf3-ad-platform.byteadverts.com/obj/ad-platform/ecom/fe/qc-home/static/js/async/8808.09ed35218c.js) 定义了 home.frameId 和 home.moduleIds.dataOverviewUniCost。[2781.2753058724.js](https://lf3-ad-platform.byteadverts.com/obj/ad-platform/ecom/fe/qc-home/static/js/async/2781.2753058724.js) 将框架、模块和数据集组成 Extra.refer。广告账户由用户输入，独立传入 advertiser_id。插件只解析已加载的静态脚本，不额外下载脚本。若平台改版导致来源不可读，则省略来源字段，报表查询若失败会提示未更新并保留上次读数。

## 构建与验证

仓库默认无预置账户。内部试用包使用构建参数 --internal 和 --defaults，分别指定仓库外的目录与仅含 name、link 的 JSON。预置店铺会写入该内部包供首次打开使用，禁止将其误传至公开仓库。只将模拟店截图用于公开说明。

源码在 src/ad-watch，随附采集和置顶代码源于内部独立版 f1ee8e2，已移除投放控制、固定账号和旧设置迁移。图标为 Tabler Icons 的 chart-bar（MIT）。原生页面与打包脚本以仓库根为起点。

```sh
python3 src/ad-watch/build.py
node --test src/ad-watch/helper/test/*.test.js
python3 scripts/package_release.py
npm run ci
```

通过 buzzodz plugin pack 将候选目录打包到工作树外。用 Electron 45.7.0 运行 src/ad-watch/offline.cjs，依次传入打包文件和截图输出目录。另用 Node 运行 src/ad-watch/isolation.cjs，传入 Electron 可执行文件和打包文件，检查多进程重启后分区路径与规则、提醒状态。离线测试加载包内页面与置顶代码，模拟宿主和千川返回，禁止真实推送。用 Python 运行 src/ad-watch/check_process.py，传入打包文件与本架构官方运行库压缩包，仅校验启动和停止。

| 版本 | 变更 | 核验范围 |
| --- | --- | --- |
| 0.1.0-rc.3 | 增加店铺切换、新增与设置，以及按广告账户隔离的登录和提醒 | 参考 Buzz v1.0.19，Studio 安装版本 Buzz 1.0.7-preview.5 与 OPCB Work 1.1.7-preview005。Apple 芯片隔离运行通过，截图为模拟数据。正式安装、千川实盘、Intel 运行及手机收件待验。 |
