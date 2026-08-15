const path = require("path");
const { createGingaServer } = require("./ginga-server");

createGingaServer({
  port: 4002,
  siteId: "space-b.ginga",
  afxlPath: path.join(__dirname, "afxl", "area2.afxl.json"),
  neighborUrl: "http://localhost:4001/afxl",
  neighborId: "space-a.ginga",
  serveClient: false,
});
