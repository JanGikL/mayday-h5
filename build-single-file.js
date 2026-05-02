const fs = require("fs");
const path = require("path");

const root = process.cwd();
const imagePath = path.join(root, "assets", "holiday-bg.png");
const imageData = fs.readFileSync(imagePath).toString("base64");
const imageUrl = `data:image/png;base64,${imageData}`;

let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const js = fs.readFileSync(path.join(root, "script.js"), "utf8");

css = css.replaceAll('url("assets/holiday-bg.png")', `url("${imageUrl}")`);
css = css.replaceAll("url('assets/holiday-bg.png')", `url("${imageUrl}")`);
css = css.replaceAll("url(assets/holiday-bg.png)", `url("${imageUrl}")`);

html = html.replace(/<link rel="stylesheet" href="styles\.css" \/>/, `<style>\n${css}\n</style>`);
html = html.replace(/<script src="script\.js"><\/script>/, `<script>\n${js}\n</script>`);

fs.writeFileSync(path.join(root, "h5-single.html"), html, "utf8");
console.log("created h5-single.html");
