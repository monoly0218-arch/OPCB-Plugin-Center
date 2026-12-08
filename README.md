# Muse 连接器 · 0.3.0

把电脑上独立配对的 Muse Link 接到 OPCB Work。

## 怎么用

1. 电脑端先启动「Buzz Muse Link」（独立配对，不占用圆屏）。
2. 新建一个「Muse 连接器」类型的 Agent，把它拉进要用的频道、Solo 或私信。
3. 你本人提到 Muse 发一句话，Muse 的回复会回到原处：频道回原线程，Solo 和私信回顶层。

## 授权 Agent

在 Muse 的 Settings 页「也可以由这些 Agent 触发」里，每行填一个 Agent 的 hex 公钥并保存。名单里的 Agent 提到 Muse 也会触发，前提是你、Muse 和这个 Agent 都在同一个会话里。Muse 收到的文字前面会标明来自哪个 Agent；回复会同时提醒你和这个 Agent。最多 16 个。

## 边界

- 一次只处理一条请求，忙时拒绝；超时、取消、出错都不自动重试。
- 不读会话历史，不加入任何会话，不以你的身份发消息。
- 需要 python3 和电脑端 Muse Link，安装包里没有配对信息或 SDK token。

旧版本说明见 BASE_README.md、BUSINESS_README.md。
