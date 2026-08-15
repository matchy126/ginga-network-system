/**
 * Ginga Server（簡易実装）
 * ----------------------------------------------------------------
 * 仕様書 v0.2 に基づく最小実装：
 *  - GET /afxl              : 自サイトの AFXL(JSON) を返す
 *  - GET /border/status      : Border 検証状態を返す（TTLキャッシュ）
 *                              ?force=1 で強制再検証
 *  - GET /                   : クライアント(HTML)を配信（serveClient指定時のみ）
 *
 * Border 検証は「隣接サイトへ実際にHTTPで /afxl を取得しにいき、
 * bounds 同士の AABB 重複干渉チェック(近接許容)を行う」という、
 * 仕様書 6章の内容をそのままサーバー間通信として実装したもの。
 * ----------------------------------------------------------------
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

function createGingaServer(config) {
  const {
    port,
    siteId,
    afxlPath,
    neighborUrl,   // 例: http://localhost:4002/afxl
    neighborId,
    ttlMs = 15000, // Border検証結果のキャッシュ有効期限（デモ用に短め）
    serveClient = false,
  } = config;

  const afxl = JSON.parse(fs.readFileSync(afxlPath, "utf-8"));

  // Border 検証結果のキャッシュ
  let borderCache = null; // { valid, verifiedAt, neighborBounds, reason }

  function aabbOverlaps(boundsA, boundsB, tolerance = 0.5) {
    const [aMin, aMax] = boundsA;
    const [bMin, bMax] = boundsB;
    const overlapX = Math.min(aMax[0], bMax[0]) - Math.max(aMin[0], bMin[0]);
    const overlapZ = Math.min(aMax[2], bMax[2]) - Math.max(aMin[2], bMin[2]);
    return overlapX > tolerance && overlapZ > tolerance;
  }

  async function verifyBorder() {
    const startedAt = Date.now();
    try {
      const res = await fetch(neighborUrl, { signal: AbortSignal.timeout(3000) });
      if (!res.ok) throw new Error(`neighbor responded ${res.status}`);
      const neighborAfxl = await res.json();
      const interferes = aabbOverlaps(afxl.bounds, neighborAfxl.bounds);
      borderCache = {
        valid: !interferes,
        verifiedAt: new Date().toISOString(),
        latencyMs: Date.now() - startedAt,
        neighbor: neighborId,
        neighborBounds: neighborAfxl.bounds,
        reason: interferes ? "AABB重複干渉を検出" : "重複干渉なし（近接許容内）",
      };
      console.log(
        `[${siteId}] Border検証 -> ${neighborId} : ${borderCache.valid ? "VALID" : "REJECTED"} ` +
        `(${borderCache.latencyMs}ms, ${borderCache.reason})`
      );
    } catch (err) {
      borderCache = {
        valid: false,
        verifiedAt: new Date().toISOString(),
        latencyMs: Date.now() - startedAt,
        neighbor: neighborId,
        reason: `隣接サーバーへの接続失敗: ${err.message}`,
      };
      console.log(`[${siteId}] Border検証失敗 -> ${neighborId} : ${borderCache.reason}`);
    }
    return borderCache;
  }

  function isCacheFresh() {
    if (!borderCache) return false;
    return Date.now() - new Date(borderCache.verifiedAt).getTime() < ttlMs;
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    res.setHeader("Access-Control-Allow-Origin", "*");
    console.log(`[${siteId}] ${req.method} ${url.pathname}${url.search}`);

    if (url.pathname === "/afxl") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(afxl));
      return;
    }

    if (url.pathname === "/border/status") {
      const force = url.searchParams.get("force") === "1";
      if (force || !isCacheFresh()) {
        await verifyBorder();
      }
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          site: siteId,
          ttlMs,
          cacheAgeMs: borderCache ? Date.now() - new Date(borderCache.verifiedAt).getTime() : null,
          ...borderCache,
        })
      );
      return;
    }

    if (serveClient && (url.pathname === "/" || url.pathname === "/client.html")) {
      const html = fs.readFileSync(path.join(__dirname, "public", "client.html"), "utf-8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
  });

  server.listen(port, () => {
    console.log(`[${siteId}] Ginga Server 起動: http://localhost:${port}  (AFXL: ${afxl.area_id})`);
    // 起動直後に一度、隣接サイトとのBorder検証を実行しておく
    verifyBorder();
  });

  return server;
}

module.exports = { createGingaServer };
