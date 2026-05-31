const { Lexer } = require('./lexer.js');
const { Parser } = require('./parser.js');
const { Compiler } = require('./compiler.js');
const { Runtime } = require('./runtime.js');
const { highlight } = require('./highlighter.js');

class SAL {
  constructor() {
    this.version = '1.0.0';
  }

  static get Lexer() { return Lexer; }
  static get Parser() { return Parser; }
  static get Compiler() { return Compiler; }
  static get Runtime() { return Runtime; }
  static get Highlighter() { return highlight; }

  compile(code) {
    const lexer = new Lexer(code);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens);
    const ast = parser.parse();
    const compiler = new Compiler();
    return compiler.compile(ast);
  }

  run(code) {
    const runtime = new Runtime();
    return runtime.run(code);
  }

  tokenize(code) {
    const lexer = new Lexer(code);
    return lexer.tokenize();
  }

  parse(code) {
    const lexer = new Lexer(code);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens);
    return parser.parse();
  }

  highlight(code) {
    return highlight(code);
  }
}

module.exports = SAL;
