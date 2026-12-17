let provname;
if (typeof $argument !== "undefined" && $argument) {
  provname = $argument;
} else {
  // Quantumult X 用户请复制到本地脚本并修改省份名（不能含“省”字）
  // 小火箭、Loon 用户请看模块插件注释，Surge 请用面板
  provname = "湖南";
}

// 默认湖南油价
const encodedprovname = encodeURIComponent(provname);

// 接口基础地址（主 + 备用镜像）
const baseUrls = [
  "http://49.234.56.78/api/jinrong/youjia.php",
  "http://101.35.2.25/api/jinrong/youjia.php",
  "http://101.34.207.105/api/jinrong/youjia.php",
  "http://110.40.214.5/api/jinrong/youjia.php",
  "http://43.142.116.240/api/jinrong/youjia.php"
];

const apiUrls = baseUrls.map(
  base => `${base}?id=10024651&key=ec6ff6b6e449c4924c93ccab35b1117c&sheng=${encodedprovname}`
);

let currentIndex = 0;

if (typeof $httpClient !== "undefined" || typeof $task !== "undefined") {
  testNextUrl();
} else {
  console.log("Unsupported execution environment!");
  if (typeof $done === "function") $done();
}

function testNextUrl() {
  if (currentIndex >= apiUrls.length) {
    console.log("All URLs failed");
    if (typeof $done === "function") $done();
    return;
  }

  const apiUrl = apiUrls[currentIndex];
  const request = { url: apiUrl };

  if (typeof $httpClient !== "undefined") {
    $httpClient.get(request, function (error, response, data) {
      if (error) {
        console.log(`Error for URL ${currentIndex + 1}: ${error}`);
        currentIndex++;
        testNextUrl();
      } else {
        handleResponse(data);
      }
    });
  } else if (typeof $task !== "undefined") {
    $task.fetch(request).then(
      function (response) {
        handleResponse(response.body);
      },
      function (error) {
        console.log(`Error for URL ${currentIndex + 1}: ${error}`);
        currentIndex++;
        testNextUrl();
      }
    );
  }
}

function handleResponse(data) {
  let obj;
  try {
    obj = JSON.parse(data);
  } catch (e) {
    console.log(`JSON解析失败: ${data}`);
    currentIndex++;
    testNextUrl();
    return;
  }
  console.log(obj);

  let prov = provname;
  let time = "";
  let p92, p95, p98, ap98, p0;

  // 1. 解析你的自建接口格式
  if (obj && obj.code === 200 && obj.data && obj.data.data1) {
    const d = obj.data.data1;
    prov = obj.sheng || provname;
    time = obj.date || "";
    p92 = d["92"];
    p95 = d["95"];
    p98 = d["98"];
    ap98 = d["ap98"]; // 爱跑98
    p0 = d["0h"];     // 0号柴油
  } else {
    // 2. 兼容原有 result / data 格式
    const res = obj.result || obj.data;
    if (res && (res.p92 || res.p95 || res.p98 || res.p0)) {
      prov = res.prov || provname;
      time = res.time || "";
      p92 = res.p92;
      p95 = res.p95;
      p98 = res.p98;
      p0 = res.p0;
    }
  }

  // 只要拿到任意一个油价就算成功
  if (p92 != null || p95 != null || p98 != null || ap98 != null || p0 != null) {
    var p92Text = "⛽️92号汽油: " + (p92 != null ? "¥" + p92 : "暂无") + "\n";
    var p95Text = "⛽️95号汽油: " + (p95 != null ? "¥" + p95 : "暂无") + "\n";
    var p98Text = "⛽️98号汽油: " + (p98 != null ? "¥" + p98 : "暂无") + "\n";
    var ap98Text = "⛽️爱跑98汽油: " + (ap98 != null ? "¥" + ap98 : "暂无") + "\n";
    //var p0Text = "⛽️0号柴油: " + (p0 != null ? "¥" + p0 : "暂无");

    if (typeof $notification !== "undefined") {
      $notification.post(prov + "油价提醒", time, p92Text + p95Text + p98Text + ap98Text + p0Text);
    } else if (typeof $notify !== "undefined") {
      $notify(prov + "油价提醒", time, p92Text + p95Text + p98Text + ap98Text + p0Text);
    }

    if (typeof $done === "function") $done();
  } else {
    console.log(`请求失败，错误信息：${obj.msg || JSON.stringify(obj)}`);
    currentIndex++;
    testNextUrl();
  }
}
