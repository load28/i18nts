import type { MessageTemplate, ParamOf, TextsOf, ValidateTexts } from './types.js';

/**
 * Builds a locale dictionary from a schema. Runtime is identity — everything this
 * does is type-level: it rejects missing keys, excess keys, a string where a
 * parameterised message was declared, and a template that skips a declared param.
 *
 * Curried so the schema is given explicitly while the dictionary stays inferred.
 *
 * @example
 * ```ts
 * export const en = defineMessages<MessageSchema>()({
 *   greeting: 'Hello',
 *   welcome: ({ name }) => msg`Hello, ${name}`,
 * });
 * ```
 */
export function defineMessages<S>() {
  return <const T extends TextsOf<S>>(texts: T extends ValidateTexts<S, T> ? T : ValidateTexts<S, T>): T => texts as T;
}

/**
 * Interpolates a locale message. The returned type records which params were
 * actually used, so declaring `Msg<'hour' | 'min'>` and interpolating only `hour`
 * is a compile error at the message itself.
 *
 * @example
 * ```ts
 * duration: ({ hour, min }) => msg`${hour}h ${min}m`
 * ```
 */
export function msg<const Values extends readonly unknown[]>(
  strings: TemplateStringsArray,
  ...values: Values
): MessageTemplate<ParamOf<Values[number]>> {
  let result = strings[0] ?? '';
  for (let index = 0; index < values.length; index += 1) {
    result += String(values[index]) + (strings[index + 1] ?? '');
  }
  // The template evaluates to a string at runtime; the branded return type exists
  // only to carry the used-param set through to the schema check.
  return result as unknown as MessageTemplate<ParamOf<Values[number]>>;
}
