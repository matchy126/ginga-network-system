const path = require("path");
const { createGingaServer } = require("./ginga-server");

createGingaServer({
  port: 4001,
  siteId: "space-a.ginga",
  afxlPath: path.join(__dirname, "afxl", "area.afxl.json"),
  neighborUrl: "http://localhost:4002/afxl",
  neighborId: "space-b.ginga",
  serveClient: true, // このサーバーがクライアント(HTML)も配信する
});
