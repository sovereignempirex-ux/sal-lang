const { Lexer } = require('./lexer.js');
const { Parser } = require('./parser.js');

class Runtime {
  constructor() {
    this.variables = {};
    this.functions = {};
    this.classes = {};
    this.output = [];
  }

  runFile(filePath) {
    const fs = require('fs');
    const code = fs.readFileSync(filePath, 'utf8');
    return this.run(code);
  }

  run(code) {
    const lexer = new Lexer(code);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens);
    const ast = parser.parse();
    return this.evaluate(ast);
  }

  evaluate(ast) {
    let result = null;
    for (const node of ast.body) {
      result = this.evaluateNode(node);
    }
    return result;
  }

  evaluateNode(node) {
    if (!node) return null;

    switch (node.type) {
      case 'Program':
        return this.evaluate(node);

      case 'Variable':
        const val = this.evaluateNode(node.value);
        this.variables[node.name] = { value: val, kind: node.kind };
        return val;

      case 'Assignment':
        const newVal = this.evaluateNode(node.value);
        if (this.variables[node.name]) {
          this.variables[node.name].value = newVal;
        } else {
          this.variables[node.name] = { value: newVal, kind: 'VAR' };
        }
        return newVal;

      case 'Function':
        this.functions[node.name] = node;
        return node;

      case 'Call':
        return this.callFunction(node.name, node.args);

      case 'If':
        const cond = this.evaluateNode(node.condition);
        if (cond) {
          for (const child of node.thenBody) this.evaluateNode(child);
        } else if (node.elseBody) {
          for (const child of node.elseBody) this.evaluateNode(child);
        }
        return null;

      case 'While':
        while (this.evaluateNode(node.condition)) {
          for (const child of node.body) this.evaluateNode(child);
        }
        return null;

      case 'For':
        const start = this.evaluateNode(node.start);
        const end = this.evaluateNode(node.end);
        for (let i = start; i < end; i++) {
          this.variables[node.variable] = { value: i, kind: 'VAR' };
          for (const child of node.body) this.evaluateNode(child);
        }
        return null;

      case 'Print':
        const pval = this.evaluateNode(node.value);
        console.log(pval);
        this.output.push(pval);
        return pval;

      case 'Return':
        return this.evaluateNode(node.value);

      case 'Number':
        return node.value;

      case 'String':
        return node.value;

      case 'Boolean':
        return node.value;

      case 'Null':
        return null;

      case 'Identifier':
        if (this.variables[node.name]) {
          return this.variables[node.name].value;
        }
        throw new Error(`❌ المتغير '${node.name}' غير معرف`);

      case 'BinaryOp':
        const left = this.evaluateNode(node.left);
        const right = this.evaluateNode(node.right);
        switch (node.op) {
          case '+': return left + right;
          case '-': return left - right;
          case '*': return left * right;
          case '/': return right === 0 ? Infinity : left / right;
          case '%': return left % right;
          case '==': case '===': return left === right;
          case '!=': case '!==': return left !== right;
          case '>': return left > right;
          case '<': return left < right;
          case '>=': return left >= right;
          case '<=': return left <= right;
          case '&&': return left && right;
          case '||': return left || right;
          default: throw new Error(`❌ عملية غير معروفة: ${node.op}`);
        }

      case 'UnaryOp':
        const op = this.evaluateNode(node.operand);
        if (node.op === '!' || node.op === 'ليس' || node.op === 'not') return !op;
        if (node.op === '-') return -op;
        return op;

      case 'Array':
        return node.elements.map(e => this.evaluateNode(e));

      case 'PropertyAccess':
        const obj = this.variables[node.object]?.value;
        if (obj && typeof obj === 'object') {
          return obj[node.property];
        }
        if (Array.isArray(obj)) {
          if (node.property === 'length' || node.property === 'طول') return obj.length;
        }
        return null;

      case 'New':
        const cls = this.classes[node.className];
        if (!cls) throw new Error(`❌ الصنف '${node.className}' غير معرف`);
        const instance = {};
        // تنفيذ دالة البناء إذا وجدت
        return instance;

      case 'Class':
        this.classes[node.name] = node;
        return node;

      case 'Comment':
        return null;

      case 'Page':
      case 'Element':
      case 'Button':
      case 'Style':
        // هذه العقد تُترجم فقط، لا تُنفذ في runtime
        return null;

      default:
        throw new Error(`❌ نوع غير معروف: ${node.type}`);
    }
  }

  callFunction(name, args) {
    const funcMap = {
      'تنبيه': (msg) => { console.log(`[تنبيه] ${msg}`); return msg; },
      'alert': (msg) => { console.log(`[Alert] ${msg}`); return msg; },
      'اطبع': (msg) => { console.log(msg); return msg; },
      'print': (msg) => { console.log(msg); return msg; },
      'طول': (arr) => arr.length,
      'length': (arr) => arr.length,
      'دفع': (arr, item) => { arr.push(item); return arr.length; },
      'push': (arr, item) => { arr.push(item); return arr.length; },
      'حذف': (arr, index) => arr.splice(index, 1),
      'delete': (arr, index) => arr.splice(index, 1),
    };

    if (funcMap[name]) {
      const evaluatedArgs = args.map(a => this.evaluateNode(a));
      return funcMap[name](...evaluatedArgs);
    }

    if (this.functions[name]) {
      const func = this.functions[name];
      const evaluatedArgs = args.map(a => this.evaluateNode(a));

      // حفظ المتغيرات الحالية
      const oldVars = { ...this.variables };

      // تعيين المعاملات
      for (let i = 0; i < func.params.length; i++) {
        this.variables[func.params[i]] = { value: evaluatedArgs[i], kind: 'VAR' };
      }

      let result = null;
      for (const child of func.body) {
        result = this.evaluateNode(child);
        if (child.type === 'Return') break;
      }

      // استعادة المتغيرات (ما عدا المعاملات)
      for (const key of Object.keys(this.variables)) {
        if (!func.params.includes(key)) {
          oldVars[key] = this.variables[key];
        }
      }
      this.variables = oldVars;

      return result;
    }

    throw new Error(`❌ الدالة '${name}' غير معرفة`);
  }
}

module.exports = { Runtime };
