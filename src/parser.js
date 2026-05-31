class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
    this.ast = { type: 'Program', body: [] };
  }

  current() {
    return this.tokens[this.pos] || { type: 'EOF', value: 'EOF' };
  }

  peek() {
    return this.tokens[this.pos + 1] || { type: 'EOF', value: 'EOF' };
  }

  advance() {
    return this.tokens[this.pos++];
  }

  expect(type) {
    const token = this.current();
    if (token.type !== type) {
      throw new Error(`❌ متوقع '${type}' ولكن وجد '${token.type}' في السطر ${token.line}`);
    }
    this.advance();
    return token;
  }

  expectIdentifier() {
    if (this.match('IDENTIFIER', 'STRING_TYPE', 'NUMBER_TYPE', 'BOOL_TYPE', 'ON_CLICK', 'ON_LOAD', 'ALERT', 'LENGTH', 'PUSH', 'DELETE', 'PRINT')) {
      return this.advance().value;
    }
    return this.expect('IDENTIFIER').value;
  }

  match(...types) {
    return types.includes(this.current().type);
  }

  skipNewlines() {
    while (this.match('NEWLINE')) this.advance();
  }

  parse() {
    this.skipNewlines();
    while (!this.match('EOF')) {
      this.ast.body.push(this.parseStatement());
      this.skipNewlines();
    }
    return this.ast;
  }

  parseStatement() {
    this.skipNewlines();
    const token = this.current();

    switch (token.type) {
      case 'PAGE': return this.parsePage();
      case 'ELEMENT': return this.parseElement();
      case 'STYLE': return this.parseStyle();
      case 'BUTTON': return this.parseButton();
      case 'FUNCTION': return this.parseFunction();
      case 'VAR': case 'CONST': return this.parseVariable();
      case 'IF': return this.parseIf();
      case 'WHILE': return this.parseWhile();
      case 'FOR': return this.parseFor();
      case 'RETURN': return this.parseReturn();
      case 'PRINT': return this.parsePrint();
      case 'IMPORT': return this.parseImport();
      case 'CLASS': return this.parseClass();
      case 'ON_CLICK': case 'ON_LOAD':
        return this.parseAssignmentOrCall();
      case 'ALERT': case 'LENGTH': case 'PUSH': case 'DELETE':
        return this.parseAssignmentOrCall();
      case 'IDENTIFIER': return this.parseAssignmentOrCall();
      case 'STRING_TYPE': case 'NUMBER_TYPE': case 'BOOL_TYPE':
        return this.parseAssignmentOrCall();
      case 'STRING_LITERAL': return { type: 'String', value: this.advance().value };
      case 'NUMBER_LITERAL': return { type: 'Number', value: this.advance().value };
      case 'COMMENT': this.advance(); return { type: 'Comment', value: token.value };
      default:
        throw new Error(`❌ جملة غير معروفة: ${token.type} في السطر ${token.line}`);
    }
  }

  parsePage() {
    this.advance(); // page
    const name = this.expect('STRING_LITERAL').value;
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'Page', name, body };
  }

  parseElement() {
    this.advance(); // element
    const tag = this.expect('STRING_LITERAL').value;
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'Element', tag, body };
  }

  parseStyle() {
    this.advance(); // style
    this.expect('LBRACE');
    const properties = {};
    this.skipNewlines();
    while (!this.match('RBRACE') && !this.match('EOF')) {
      const key = this.expectIdentifier();
      this.expect('COLON');
      const value = this.parseExpression();
      properties[key] = value;
      this.skipNewlines();
    }
    this.expect('RBRACE');
    return { type: 'Style', properties };
  }

  parseButton() {
    this.advance(); // button
    const text = this.expect('STRING_LITERAL').value;
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'Button', text, body };
  }

  parseFunction() {
    this.advance(); // function
    let name = null;
    if (this.match('IDENTIFIER', 'STRING_TYPE', 'NUMBER_TYPE', 'BOOL_TYPE', 'ON_CLICK', 'ON_LOAD')) {
      name = this.expectIdentifier();
    }
    this.expect('LPAREN');
    const params = [];
    while (!this.match('RPAREN') && !this.match('EOF')) {
      params.push(this.expectIdentifier());
      if (this.match('COMMA')) this.advance();
    }
    this.expect('RPAREN');
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'Function', name, params, body };
  }

  parseVariable() {
    const kind = this.advance().type; // VAR or CONST
    const name = this.expectIdentifier();
    let value = null;
    if (this.match('ASSIGN')) {
      this.advance();
      value = this.parseExpression();
    }
    return { type: 'Variable', kind, name, value };
  }

  parseIf() {
    this.advance(); // if
    const condition = this.parseExpression();
    this.expect('LBRACE');
    const thenBody = this.parseBlock();
    let elseBody = null;
    if (this.match('ELSE')) {
      this.advance();
      this.expect('LBRACE');
      elseBody = this.parseBlock();
    }
    return { type: 'If', condition, thenBody, elseBody };
  }

  parseWhile() {
    this.advance(); // while
    const condition = this.parseExpression();
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'While', condition, body };
  }

  parseFor() {
    this.advance(); // for
    const variable = this.expectIdentifier();
    this.expect('ASSIGN');
    const start = this.parseExpression();
    this.expect('COMMA');
    const end = this.parseExpression();
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'For', variable, start, end, body };
  }

  parseReturn() {
    this.advance(); // return
    const value = this.parseExpression();
    return { type: 'Return', value };
  }

  parsePrint() {
    this.advance(); // print
    const value = this.parseExpression();
    return { type: 'Print', value };
  }

  parseImport() {
    this.advance(); // import
    const path = this.expect('STRING_LITERAL').value;
    return { type: 'Import', path };
  }

  parseClass() {
    this.advance(); // class
    const name = this.expectIdentifier();
    this.expect('LBRACE');
    const body = this.parseBlock();
    return { type: 'Class', name, body };
  }

  parseAssignmentOrCall() {
    const name = this.expectIdentifier();

    if (this.match('ASSIGN')) {
      this.advance();
      const value = this.parseExpression();
      return { type: 'Assignment', name, value };
    }

    if (this.match('LPAREN')) {
      this.advance();
      const args = [];
      while (!this.match('RPAREN') && !this.match('EOF')) {
        args.push(this.parseExpression());
        if (this.match('COMMA')) this.advance();
      }
      this.expect('RPAREN');
      return { type: 'Call', name, args };
    }

    if (this.match('DOT')) {
      this.advance();
      const prop = this.expectIdentifier();
      if (this.match('ASSIGN')) {
        this.advance();
        const value = this.parseExpression();
        return { type: 'PropertyAssignment', object: name, property: prop, value };
      }
      return { type: 'PropertyAccess', object: name, property: prop };
    }

    return { type: 'Identifier', name };
  }

  parseBlock() {
    const statements = [];
    this.skipNewlines();
    while (!this.match('RBRACE') && !this.match('EOF')) {
      statements.push(this.parseStatement());
      this.skipNewlines();
    }
    this.expect('RBRACE');
    return statements;
  }

  parseExpression() {
    return this.parseOr();
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.match('OR')) {
      this.advance();
      const right = this.parseAnd();
      left = { type: 'BinaryOp', op: '||', left, right };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseEquality();
    while (this.match('AND')) {
      this.advance();
      const right = this.parseEquality();
      left = { type: 'BinaryOp', op: '&&', left, right };
    }
    return left;
  }

  parseEquality() {
    let left = this.parseComparison();
    while (this.match('EQ', 'NEQ')) {
      const op = this.advance().value;
      const right = this.parseComparison();
      left = { type: 'BinaryOp', op, left, right };
    }
    return left;
  }

  parseComparison() {
    let left = this.parseAdditive();
    while (this.match('GT', 'LT', 'GTE', 'LTE')) {
      const op = this.advance().value;
      const right = this.parseAdditive();
      left = { type: 'BinaryOp', op, left, right };
    }
    return left;
  }

  parseAdditive() {
    let left = this.parseMultiplicative();
    while (this.match('PLUS', 'MINUS')) {
      const op = this.advance().value;
      const right = this.parseMultiplicative();
      left = { type: 'BinaryOp', op, left, right };
    }
    return left;
  }

  parseMultiplicative() {
    let left = this.parseUnary();
    while (this.match('MULT', 'DIV', 'MOD')) {
      const op = this.advance().value;
      const right = this.parseUnary();
      left = { type: 'BinaryOp', op, left, right };
    }
    return left;
  }

  parseUnary() {
    if (this.match('NOT', 'MINUS')) {
      const op = this.advance().value;
      const operand = this.parseUnary();
      return { type: 'UnaryOp', op, operand };
    }
    return this.parsePrimary();
  }

  parsePrimary() {
    const token = this.current();

    switch (token.type) {
      case 'NUMBER_LITERAL':
        this.advance();
        return { type: 'Number', value: token.value };

      case 'STRING_LITERAL':
        this.advance();
        return { type: 'String', value: token.value };

      case 'TRUE': case 'FALSE':
        this.advance();
        return { type: 'Boolean', value: token.type === 'TRUE' };

      case 'NULL':
        this.advance();
        return { type: 'Null' };

      case 'IDENTIFIER': case 'STRING_TYPE': case 'NUMBER_TYPE': case 'BOOL_TYPE':
      case 'ALERT': case 'LENGTH': case 'PUSH': case 'DELETE': case 'PRINT':
      case 'ON_CLICK': case 'ON_LOAD':
        this.advance();
        if (this.match('LPAREN')) {
          this.advance();
          const args = [];
          while (!this.match('RPAREN') && !this.match('EOF')) {
            args.push(this.parseExpression());
            if (this.match('COMMA')) this.advance();
          }
          this.expect('RPAREN');
          return { type: 'Call', name: token.value, args };
        }
        if (this.match('DOT')) {
          this.advance();
          const prop = this.expectIdentifier();
          return { type: 'PropertyAccess', object: token.value, property: prop };
        }
        return { type: 'Identifier', name: token.value };

      case 'LPAREN':
        this.advance();
        const expr = this.parseExpression();
        this.expect('RPAREN');
        return expr;

      case 'LBRACKET':
        this.advance();
        const elements = [];
        while (!this.match('RBRACKET') && !this.match('EOF')) {
          elements.push(this.parseExpression());
          if (this.match('COMMA')) this.advance();
        }
        this.expect('RBRACKET');
        return { type: 'Array', elements };

      case 'NEW':
        this.advance();
        const className = this.expectIdentifier();
        this.expect('LPAREN');
        const args = [];
        while (!this.match('RPAREN') && !this.match('EOF')) {
          args.push(this.parseExpression());
          if (this.match('COMMA')) this.advance();
        }
        this.expect('RPAREN');
        return { type: 'New', className, args };

      case 'FUNCTION':
        return this.parseFunction();

      default:
        throw new Error(`❌ تعبير غير متوقع: ${token.type} في السطر ${token.line}`);
    }
  }
}

module.exports = { Parser };
