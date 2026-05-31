const TOKEN_TYPES = {
  // الكلمات المفتاحية العربية
  صفحة: 'PAGE', عنصر: 'ELEMENT', نمط: 'STYLE', زر: 'BUTTON',
  دالة: 'FUNCTION', متغير: 'VAR', ثابت: 'CONST',
  لو: 'IF', وإلا: 'ELSE', طالما: 'WHILE', لكل: 'FOR',
  ارجع: 'RETURN', اطبع: 'PRINT', استورد: 'IMPORT',
  صنف: 'CLASS', جديد: 'NEW', هذا: 'THIS',
  صح: 'TRUE', خطأ: 'FALSE', فارغ: 'NULL',
  و: 'AND', أو: 'OR', ليس: 'NOT',

  // الكلمات المفتاحية الإنجليزية
  page: 'PAGE', element: 'ELEMENT', style: 'STYLE', button: 'BUTTON',
  function: 'FUNCTION', var: 'VAR', const: 'CONST',
  if: 'IF', else: 'ELSE', while: 'WHILE', for: 'FOR',
  return: 'RETURN', print: 'PRINT', import: 'IMPORT',
  class: 'CLASS', new: 'NEW', this: 'THIS',
  true: 'TRUE', false: 'FALSE', null: 'NULL',
  and: 'AND', or: 'OR', not: 'NOT',

  // أنواع البيانات
  نص: 'STRING_TYPE', رقم: 'NUMBER_TYPE', منطقي: 'BOOL_TYPE',
  string: 'STRING_TYPE', number: 'NUMBER_TYPE', boolean: 'BOOL_TYPE',

  // دوال مدمجة
  تنبيه: 'ALERT', طول: 'LENGTH', دفع: 'PUSH', حذف: 'DELETE',
  alert: 'ALERT', length: 'LENGTH', push: 'PUSH', delete: 'DELETE',

  // أحداث
  عند_النقر: 'ON_CLICK', عند_التحميل: 'ON_LOAD',
  on_click: 'ON_CLICK', on_load: 'ON_LOAD',

  // رموز
  '{': 'LBRACE', '}': 'RBRACE', '(': 'LPAREN', ')': 'RPAREN',
  '[': 'LBRACKET', ']': 'RBRACKET',
  ';': 'SEMICOLON', ':': 'COLON', ',': 'COMMA',
  '.': 'DOT', '=': 'ASSIGN',
  '+': 'PLUS', '-': 'MINUS', '*': 'MULT', '/': 'DIV', '%': 'MOD',
  '==': 'EQ', '!=': 'NEQ', '>': 'GT', '<': 'LT', '>=': 'GTE', '<=': 'LTE',
  '=>': 'ARROW', '->': 'ARROW',

  // أنواع القيم
  NUMBER: 'NUMBER_LITERAL',
  STRING: 'STRING_LITERAL',
  IDENTIFIER: 'IDENTIFIER',
  COMMENT: 'COMMENT',
  NEWLINE: 'NEWLINE',
  EOF: 'EOF'
};

class Lexer {
  constructor(code) {
    this.code = code;
    this.pos = 0;
    this.line = 1;
    this.col = 1;
    this.tokens = [];
  }

  error(msg) {
    throw new Error(`❌ خطأ في السطر ${this.line}, العمود ${this.col}: ${msg}`);
  }

  peek() {
    return this.code[this.pos] || '\0';
  }

  advance() {
    const char = this.code[this.pos];
    this.pos++;
    if (char === '\n') {
      this.line++;
      this.col = 1;
    } else {
      this.col++;
    }
    return char;
  }

  skipWhitespace() {
    while (' \t\r'.includes(this.peek())) this.advance();
  }

  readString(quote) {
    let str = '';
    this.advance(); // skip opening quote
    while (this.peek() !== quote && this.peek() !== '\0') {
      if (this.peek() === '\\') {
        this.advance();
        str += this.advance();
      } else {
        str += this.advance();
      }
    }
    if (this.peek() === quote) this.advance();
    return { type: 'STRING_LITERAL', value: str, line: this.line, col: this.col };
  }

  readNumber() {
    let num = '';
    while (/[0-9.]/.test(this.peek())) {
      num += this.advance();
    }
    return { type: 'NUMBER_LITERAL', value: parseFloat(num), line: this.line, col: this.col };
  }

  readIdentifier() {
    let id = '';
    while (/[a-zA-Z_ء-ي0-9]/.test(this.peek())) {
      id += this.advance();
    }

    // التحقق من الكلمات المفتاحية
    const type = TOKEN_TYPES[id] || 'IDENTIFIER';
    return { type, value: id, line: this.line, col: this.col };
  }

  readComment() {
    let comment = '';
    this.advance(); // skip /
    this.advance(); // skip /
    while (this.peek() !== '\n' && this.peek() !== '\0') {
      comment += this.advance();
    }
    return { type: 'COMMENT', value: comment, line: this.line, col: this.col };
  }

  tokenize() {
    while (this.pos < this.code.length) {
      this.skipWhitespace();
      const char = this.peek();

      if (char === '\0') break;

      if (char === '\n') {
        this.tokens.push({ type: 'NEWLINE', value: '\n', line: this.line, col: this.col });
        this.advance();
        continue;
      }

      if (char === '"' || char === "'") {
        this.tokens.push(this.readString(char));
        continue;
      }

      if (/[0-9]/.test(char)) {
        this.tokens.push(this.readNumber());
        continue;
      }

      if (char === '/' && this.code[this.pos + 1] === '/') {
        this.tokens.push(this.readComment());
        continue;
      }

      if (/[a-zA-Z_ء-ي]/.test(char)) {
        this.tokens.push(this.readIdentifier());
        continue;
      }

      // رموز متعددة الأحرف
      const twoChar = char + (this.code[this.pos + 1] || '');
      if (TOKEN_TYPES[twoChar]) {
        this.tokens.push({ type: TOKEN_TYPES[twoChar], value: twoChar, line: this.line, col: this.col });
        this.advance();
        this.advance();
        continue;
      }

      // رموز مفردة
      if (TOKEN_TYPES[char]) {
        this.tokens.push({ type: TOKEN_TYPES[char], value: char, line: this.line, col: this.col });
        this.advance();
        continue;
      }

      this.error(`رمز غير معروف: '${char}'`);
    }

    this.tokens.push({ type: 'EOF', value: 'EOF', line: this.line, col: this.col });
    return this.tokens;
  }
}

module.exports = { Lexer, TOKEN_TYPES };
