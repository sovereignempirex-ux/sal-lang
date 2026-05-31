class Compiler {
  constructor() {
    this.html = '';
    this.css = '';
    this.js = '';
    this.cssRules = [];
    this.elementCount = 0;
  }

  compile(ast) {
    this.cssRules = [];
    this.js = '';
    this.elementCount = 0;
    let bodyHtml = '';
    let pageComments = '';

    for (const node of ast.body) {
      if (node.type === 'Page') {
        pageComments += `<!-- صفحة: ${node.name} -->\n`;
        for (const child of node.body) {
          bodyHtml += this.compileNodeToString(child);
        }
      } else {
        const stmt = this.compileStatementToString(node);
        if (stmt) this.js += stmt;
      }
    }

    let html = '<!DOCTYPE html>\n<html lang="ar" dir="rtl">\n<head>\n';
    html += '<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n';
    html += '<title>SAL App</title>\n<style>\n';
    html += this.cssRules.join('\n');
    html += '\n</style>\n</head>\n<body>\n';
    html += pageComments;
    html += bodyHtml;
    if (this.js) html += '<script>\n' + this.js + '\n</script>\n';
    html += '</body>\n</html>';

    return html;
  }

  compileNode(node, parentId = null) {
    switch (node.type) {
      case 'Page':
        this.html += `<!-- صفحة: ${node.name} -->\n`;
        for (const child of node.body) this.compileNode(child);
        break;

      case 'Element':
        this.elementCount++;
        const elId = `sal-el-${this.elementCount}`;
        let elHtml = `<${node.tag} id="${elId}">`;
        let hasText = false;

        for (const child of node.body) {
          if (child.type === 'Style') {
            this.compileStyle(child, elId);
          } else if (child.type === 'String' && !hasText) {
            elHtml += child.value;
            hasText = true;
          } else {
            elHtml += this.compileNodeToString(child);
          }
        }

        elHtml += `</${node.tag}>\n`;
        this.html += elHtml;
        break;

      case 'Button':
        this.elementCount++;
        const btnId = `sal-btn-${this.elementCount}`;
        let btnHtml = `<button id="${btnId}">${node.text}</button>\n`;

        for (const child of node.body) {
          if (child.type === 'Assignment' && child.name === 'عند_النقر' || child.name === 'on_click') {
            const funcCode = this.compileFunctionInline(child.value);
            this.js += `document.getElementById('${btnId}').addEventListener('click', ${funcCode});\n`;
          }
        }

        this.html += btnHtml;
        break;

      case 'Function':
        this.js += this.compileFunction(node);
        break;

      case 'Variable':
        const keyword = node.kind === 'CONST' ? 'const' : 'let';
        const val = this.compileExpression(node.value);
        this.js += `${keyword} ${node.name} = ${val};\n`;
        break;

      case 'If':
        const cond = this.compileExpression(node.condition);
        this.js += `if (${cond}) {\n`;
        for (const child of node.thenBody) this.compileNode(child);
        this.js += `}`;
        if (node.elseBody) {
          this.js += ` else {\n`;
          for (const child of node.elseBody) this.compileNode(child);
          this.js += `}\n`;
        } else {
          this.js += `\n`;
        }
        break;

      case 'While':
        const wcond = this.compileExpression(node.condition);
        this.js += `while (${wcond}) {\n`;
        for (const child of node.body) this.compileNode(child);
        this.js += `}\n`;
        break;

      case 'For':
        const start = this.compileExpression(node.start);
        const end = this.compileExpression(node.end);
        this.js += `for (let ${node.variable} = ${start}; ${node.variable} < ${end}; ${node.variable}++) {\n`;
        for (const child of node.body) this.compileNode(child);
        this.js += `}\n`;
        break;

      case 'Print':
        const pval = this.compileExpression(node.value);
        this.js += `console.log(${pval});\n`;
        break;

      case 'Return':
        const rval = this.compileExpression(node.value);
        this.js += `return ${rval};\n`;
        break;

      case 'Assignment':
        const aval = this.compileExpression(node.value);
        this.js += `${node.name} = ${aval};\n`;
        break;

      case 'Call':
        const cargs = node.args.map(a => this.compileExpression(a)).join(', ');
        this.js += `${node.name}(${cargs});\n`;
        break;

      case 'Import':
        this.js += `// استيراد: ${node.path}\n`;
        break;

      case 'Comment':
        this.js += `// ${node.value}\n`;
        break;

      case 'Style':
        // تم التعامل معه في Element
        break;

      default:
        if (node.type) {
          this.js += `// غير مدعوم: ${node.type}\n`;
        }
    }
  }

  compileNodeToString(node) {
    if (node.type === 'String') return node.value;
    if (node.type === 'Element') {
      this.elementCount++;
      const id = `sal-el-${this.elementCount}`;
      let html = `<${node.tag} id="${id}">`;
      for (const child of node.body) {
        if (child.type === 'Style') {
          this.compileStyle(child, id);
        } else {
          html += this.compileNodeToString(child);
        }
      }
      html += `</${node.tag}>`;
      return html;
    }
    if (node.type === 'Button') {
      this.elementCount++;
      const btnId = `sal-btn-${this.elementCount}`;
      let btnHtml = `<button id="${btnId}">${node.text}</button>`;
      for (const child of node.body) {
        if (child.type === 'Assignment' && (child.name === 'عند_النقر' || child.name === 'on_click')) {
          const funcCode = this.compileFunctionInline(child.value);
          this.js += `document.getElementById('${btnId}').addEventListener('click', ${funcCode});\n`;
        }
        if (child.type === 'Style') {
          this.compileStyle(child, btnId);
        }
      }
      return btnHtml;
    }
    return '';
  }

  compileStyle(node, elementId) {
    let css = `#${elementId} {`;
    const propMap = {
      'لون': 'color', 'color': 'color',
      'خلفية': 'background-color', 'background': 'background-color',
      'حجم_الخط': 'font-size', 'font_size': 'font-size', 'font-size': 'font-size',
      'هامش': 'margin', 'margin': 'margin',
      'حشوة': 'padding', 'padding': 'padding',
      'ارتفاع': 'height', 'height': 'height',
      'حدود': 'border', 'border': 'border',
      'نصف_قطر_الحدود': 'border-radius', 'border_radius': 'border-radius',
      'عرض_الخط': 'font-weight', 'font_weight': 'font-weight',
      'محاذاة_النص': 'text-align', 'text_align': 'text-align',
      'عرض_العرض': 'display', 'display': 'display',
      'عرض': 'width', 'width': 'width',
      'موضع': 'position', 'position': 'position',
      'أعلى': 'top', 'top': 'top',
      'يمين': 'right', 'right': 'right',
      'يسار': 'left', 'left': 'left',
      'أسفل': 'bottom', 'bottom': 'bottom',
      'ظل': 'box-shadow', 'shadow': 'box-shadow',
      'تحول': 'transform', 'transform': 'transform',
      'انتقال': 'transition', 'transition': 'transition',
      'مؤشر': 'cursor', 'cursor': 'cursor',
      'تجاوز': 'overflow', 'overflow': 'overflow',
      'ز_الفهرس': 'z-index', 'z_index': 'z-index',
    };

    for (const [key, value] of Object.entries(node.properties)) {
      const cssProp = propMap[key] || key;
      let cssValue = this.compileExpression(value);
      // إزالة علامات التنصيص إذا كانت موجودة
      if (cssValue.startsWith('"') && cssValue.endsWith('"')) {
        cssValue = cssValue.slice(1, -1);
      }
      css += `\n  ${cssProp}: ${cssValue};`;
    }
    css += `\n}`;
    this.cssRules.push(css);
  }

  compileFunction(node) {
    const params = node.params.join(', ');
    let body = '';
    for (const child of node.body) {
      body += '  ' + this.compileStatementToString(child);
    }
    return `function ${node.name}(${params}) {\n${body}}\n`;
  }

  compileFunctionInline(node) {
    if (node.type === 'Function') {
      const params = node.params.join(', ');
      let body = '';
      for (const child of node.body) {
        body += this.compileStatementToString(child);
      }
      return `function(${params}) {\n${body}}`;
    }
    return this.compileExpression(node);
  }

  compileStatementToString(node) {
    let result = '';
    switch (node.type) {
      case 'Print':
        result = `console.log(${this.compileExpression(node.value)});\n`;
        break;
      case 'Return':
        result = `return ${this.compileExpression(node.value)};\n`;
        break;
      case 'Variable':
        const keyword = node.kind === 'CONST' ? 'const' : 'let';
        result = `${keyword} ${node.name} = ${this.compileExpression(node.value)};\n`;
        break;
      case 'Assignment':
        result = `${node.name} = ${this.compileExpression(node.value)};\n`;
        break;
      case 'Call':
        const args = node.args.map(a => this.compileExpression(a)).join(', ');
        result = `${node.name}(${args});\n`;
        break;
      case 'If':
        const cond = this.compileExpression(node.condition);
        result = `if (${cond}) {\n`;
        for (const c of node.thenBody) result += this.compileStatementToString(c);
        result += `}`;
        if (node.elseBody) {
          result += ` else {\n`;
          for (const c of node.elseBody) result += this.compileStatementToString(c);
          result += `}\n`;
        } else {
          result += `\n`;
        }
        break;
      case 'Alert':
      case 'ALERT':
        result = `alert(${this.compileExpression(node.value)});\n`;
        break;
      default:
        result = `// ${node.type}\n`;
    }
    return result;
  }

  compileExpression(node) {
    if (!node) return 'undefined';

    switch (node.type) {
      case 'Number': return node.value.toString();
      case 'String': return `"${node.value}"`;
      case 'Boolean': return node.value.toString();
      case 'Null': return 'null';
      case 'Identifier': return node.name;
      case 'Array':
        const elements = node.elements.map(e => this.compileExpression(e)).join(', ');
        return `[${elements}]`;
      case 'BinaryOp':
        const left = this.compileExpression(node.left);
        const right = this.compileExpression(node.right);
        const opMap = {
          '==': '===', '!=': '!==',
          '>': '>', '<': '<', '>=': '>=', '<=': '<=',
          '+': '+', '-': '-', '*': '*', '/': '/', '%': '%',
          '&&': '&&', '||': '||'
        };
        return `(${left} ${opMap[node.op] || node.op} ${right})`;
      case 'UnaryOp':
        const operand = this.compileExpression(node.operand);
        return `${node.op === 'ليس' || node.op === 'not' ? '!' : node.op}${operand}`;
      case 'Call':
        const args = node.args.map(a => this.compileExpression(a)).join(', ');
        const funcMap = {
          'تنبيه': 'alert', 'alert': 'alert',
          'طول': 'length', 'length': 'length',
          'دفع': 'push', 'push': 'push',
          'حذف': 'delete', 'delete': 'delete',
          'اطبع': 'console.log', 'print': 'console.log'
        };
        return `${funcMap[node.name] || node.name}(${args})`;
      case 'PropertyAccess':
        return `${node.object}.${node.property}`;
      case 'PropertyAssignment':
        return `${node.object}.${node.property} = ${this.compileExpression(node.value)}`;
      case 'New':
        const newArgs = node.args.map(a => this.compileExpression(a)).join(', ');
        return `new ${node.className}(${newArgs})`;
      case 'Function':
        return this.compileFunctionInline(node);
      default:
        return JSON.stringify(node);
    }
  }

  build(entryFile, outputDir) {
    const fs = require('fs');
    const path = require('path');

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const code = fs.readFileSync(entryFile, 'utf8');
    const { Lexer } = require('./lexer.js');
    const { Parser } = require('./parser.js');

    const lexer = new Lexer(code);
    const tokens = lexer.tokenize();
    const parser = new Parser(tokens);
    const ast = parser.parse();

    const html = this.compile(ast);
    fs.writeFileSync(path.join(outputDir, 'index.html'), html, 'utf8');

    return html;
  }
}

module.exports = { Compiler };
