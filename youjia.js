// 湖南油价提醒（主接口 + 4个备用接口）
let provname = "湖南";
if (typeof $argument !== "undefined" && $argument) {
  provname = $argument;
}

const encodedprovname = encodeURIComponent(provname);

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
  $done();
}

function testNextUrl() {
  if (currentIndex >= apiUrls.length) {
    console.log("All URLs failed");
    $done();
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

  // 兼容不同返回结构：result / data / 根对象
  const res = obj.result || obj.data || obj;

  if (res && (res.p92 || res.p95 || res.p98 || res.p0)) {
    const prov = res.prov || provname;
    const p0 = "⛽️0号柴油: ¥" + (res.p0 != null ? res.p0 : "--");
    const p92 = "⛽️92号汽油: ¥" + (res.p92 != null ? res.p92 : "--") + "\n";
    const p95 = "⛽️95号汽油: ¥" + (res.p95 != null ? res.p95 : "--") + "\n";
    const p98 = "⛽️98号汽油: ¥" + (res.p98 != null ? res.p98 : "--") + "\n";
    const time = res.time || "";

    if (typeof $notification !== "undefined") {
      $notification.post(prov + "油价提醒", time, p92 + p95 + p98 + p0);
    } else if (typeof $notify !== "undefined") {
      $notify(prov + "油价提醒", time, p92 + p95 + p98 + p0);
    }

    $done();
  } else {
    console.log(`请求失败，错误信息：${obj.msg || JSON.stringify(obj)}`);
    currentIndex++;
    testNextUrl();
  }
}