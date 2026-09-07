/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
// Local preview supports pricing arithmetic, comparisons, ternaries and the
// supplied pricing functions. It never evaluates JavaScript or accesses objects.
type Value = number | string | boolean
type Environment = Record<string, number | ((...args: Value[]) => Value)>
type Expression = () => Value

const precedence: Record<string, number> = {
  '||': 1,
  '&&': 2,
  '==': 3,
  '!=': 3,
  '<': 4,
  '<=': 4,
  '>': 4,
  '>=': 4,
  '+': 5,
  '-': 5,
  '*': 6,
  '/': 6,
  '%': 6,
  '**': 7,
}

function numeric(value: Value): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error('Expected a finite number in pricing preview')
  }
  return value
}

function binary(
  operator: string,
  left: Expression,
  right: Expression
): Expression {
  return () => {
    const a = left()
    if (operator === '&&') return a && right()
    if (operator === '||') return a || right()
    const b = right()
    if (operator === '==') return a === b
    if (operator === '!=') return a !== b
    const x = numeric(a),
      y = numeric(b)
    switch (operator) {
      case '+':
        return x + y
      case '-':
        return x - y
      case '*':
        return x * y
      case '/':
        return x / y
      case '%':
        return x % y
      case '**':
        return x ** y
      case '<':
        return x < y
      case '<=':
        return x <= y
      case '>':
        return x > y
      case '>=':
        return x >= y
      default:
        throw new Error('Unsupported pricing operator')
    }
  }
}

export function evaluatePricingExpression(
  source: string,
  env: Environment
): number {
  if (source.length > 10000) throw new Error('Pricing expression is too long')
  const tokenPattern =
    /\s*(\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[a-zA-Z_][a-zA-Z_0-9]*|&&|\|\||==|!=|<=|>=|\*\*|[()+\-*/%<>,!?:])/y
  const tokens: string[] = []
  let offset = 0
  while (offset < source.trimEnd().length) {
    tokenPattern.lastIndex = offset
    const match = tokenPattern.exec(source)
    if (!match) throw new Error('Unsupported syntax in local pricing preview')
    tokens.push(match[1])
    offset = tokenPattern.lastIndex
    if (tokens.length > 2048) {
      throw new Error('Pricing expression is too complex')
    }
  }
  let position = 0
  const expect = (token: string) => {
    if (tokens[position++] !== token) {
      throw new Error('Invalid pricing expression')
    }
  }

  function parse(minimum = 0, depth = 0): Expression {
    if (depth > 64) throw new Error('Pricing expression is too deeply nested')
    const token = tokens[position++]
    if (!token) throw new Error('Incomplete pricing expression')
    let left: Expression
    if (token === '(') {
      left = parse(0, depth + 1)
      expect(')')
    } else if (token === '-' || token === '+' || token === '!') {
      const operand = parse(7, depth + 1)
      left = () => {
        const value = operand()
        if (token === '!') return !value
        return token === '-' ? -numeric(value) : numeric(value)
      }
    } else if (/^[\d.]/.test(token)) {
      const value = Number(token)
      left = () => value
    } else if (token.startsWith('"') || token.startsWith("'")) {
      // Tier labels use JSON-style escapes, with single quotes also accepted.
      const value: string = token.startsWith('"')
        ? JSON.parse(token)
        : JSON.parse(
            `"${token.slice(1, -1).replaceAll("\\'", "'").replaceAll('"', '\\"')}"`
          )
      left = () => value
    } else if (token === 'true' || token === 'false') {
      left = () => token === 'true'
    } else if (Object.hasOwn(env, token)) {
      const value = env[token]
      if (typeof value === 'function') {
        expect('(')
        const args: Expression[] = []
        if (tokens[position] !== ')') {
          do {
            if (args.length > 0) expect(',')
            args.push(parse(0, depth + 1))
          } while (tokens[position] === ',')
        }
        expect(')')
        left = () => value(...args.map((arg) => arg()))
      } else {
        left = () => value
      }
    } else {
      throw new Error(
        'Unsupported variable or function in local pricing preview'
      )
    }

    while (
      Object.hasOwn(precedence, tokens[position]) &&
      precedence[tokens[position]] >= minimum
    ) {
      const operator = tokens[position++]
      const right = parse(
        precedence[operator] + (operator === '**' ? 0 : 1),
        depth + 1
      )
      left = binary(operator, left, right)
    }
    if (minimum === 0 && tokens[position] === '?') {
      position++
      const condition = left
      const yes = parse(0, depth + 1)
      expect(':')
      const no = parse(0, depth + 1)
      left = () => (condition() ? yes() : no())
    }
    return left
  }

  const expression = parse()
  if (position !== tokens.length) {
    throw new Error('Unsupported syntax in local pricing preview')
  }
  return numeric(expression())
}
