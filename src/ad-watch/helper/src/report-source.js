// 千川公开 qc-home 静态脚本 8808.09ed35218c.js 定义 home.frameId
// 和 home.moduleIds.dataOverviewUniCost。2781.2753058724.js 按
// ecp,frameId,moduleId,dataSetKey 拼接 Extra.refer。两项是首页框架和
// 全域消耗组件的公共标识，广告账户由独立的 advertiser_id 过滤条件指定。
// 仅从当前页面已加载的静态脚本提取数字，不执行脚本，不读取登录或请求内容。
function sourceFromScript(text) {
  const ids = /\bhome:\{frameId:"(\d{15,22})",moduleIds:\{[^{}]{0,8192}?\bdataOverviewUniCost:"(\d{15,22})"/.exec(text);
  return ids ? `ecp,${ids[1]},${ids[2]},home_cost_uni_prom` : null;
}
const staticUrl = /^https:\/\/lf\d+-ad-platform\.byteadverts\.com\/obj\/ad-platform\/ecom\/fe\/qc-home\/static\/js\/(?:async\/)?[\w.-]+\.js$/;
async function homeSource(debuggerApi) {
  const {frameTree} = await debuggerApi.sendCommand("Page.getResourceTree");
  const url = new URL(frameTree.frame.url);
  if (url.origin !== "https://qianchuan.jinritemai.com" || !/^\/home\/?$/.test(url.pathname)) return null;
  const scripts = frameTree.resources.filter(r => r.type === "Script" && staticUrl.test(r.url)
    && !r.failed && r.contentSize < 4 * 1024 * 1024);
  // Prefer the known chunk, tolerate a new chunk id or content hash.
  scripts.sort((a,b)=>Number(b.url.includes("/8808."))-Number(a.url.includes("/8808.")));
  for (const r of scripts.slice(0,32)) {
    try {
      const {content,base64Encoded} = await debuggerApi.sendCommand("Page.getResourceContent",
        {frameId:frameTree.frame.id, url:r.url});
      const source = sourceFromScript(base64Encoded ? Buffer.from(content,"base64").toString() : content);
      if (source) return source;
    } catch { /* A resource may already have been evicted. */ }
  }
  return null;
}
module.exports = { homeSource, sourceFromScript };
