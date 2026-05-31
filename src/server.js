const fs = require('fs');
const path = require('path');
const http = require('http');
const { Compiler } = require('./compiler.js');

const C = {
  reset: "[0m", green: "[32m", cyan: "[36m",
  yellow: "[33m", gray: "[90m", red: "[31m"
};
const _ = (t, c) => c + t + C.reset;

class DevServer {
  constructor() {
    this.config = this.loadConfig();
    this.compiler = new Compiler();
    this.clients = [];
  }

  loadConfig() {
    try { return JSON.parse(fs.readFileSync('sal.config.json', 'utf8')); }
    catch { return { entry: 'src/main.sal', output: 'dist', port: 3000 }; }
  }

  build() {
    try { this.compiler.build(this.config.entry, this.config.output); return true; }
    catch (err) { console.log(_('❌ خطأ: ' + err.message, C.red)); return false; }
  }

  start() {
    if (!this.build()) console.log(_('⚠️  بدء السيرفر على أي حال...', C.yellow));
    const port = this.config.port || 3000;
    const outputDir = path.resolve(this.config.output);

    const server = http.createServer((req, res) => {
      let filePath = path.join(outputDir, req.url === '/' ? 'index.html' : req.url);
      if (!fs.existsSync(filePath)) filePath = path.join(outputDir, 'index.html');
      const ext = path.extname(filePath);
      const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
      res.writeHead(200, { 'Content-Type': mime[ext] || 'text/plain', 'Cache-Control': 'no-cache' });
      res.end(fs.readFileSync(filePath));
    });

    server.listen(port, () => {
      console.log(_(`🚀 سيرفر SAL يعمل على: http://localhost:${port}`, C.cyan));
      console.log(_('   اضغط Ctrl+C للإيقاف', C.gray));
    });

    // Hot reload via fs.watch
    const watchDir = path.dirname(this.config.entry);
    if (fs.existsSync(watchDir)) {
      fs.watch(watchDir, { recursive: true }, (event, filename) => {
        if (filename && filename.endsWith('.sal')) {
          console.log(_(`📝 تغيير: ${filename}`, C.yellow));
          if (this.build()) console.log(_('✅ إعادة بناء ناجحة', C.green));
        }
      });
    }
  }
}

module.exports = new DevServer();
