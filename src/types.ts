/**
 * Type-level contract of the library.
 *
 * A *schema* declares the shape of every message and the interpolation params it
 * requires. Two views are derived from it:
 *
 * - {@link TextsOf} — the authoring view. What a locale dictionary must look like.
 * - {@link MessagesOf} — the consuming view. What call sites see.
 *
 * The two differ only in the leaf type of parameterised messages: authors return a
 * branded {@link MessageTemplate} (so a missing interpolation is a compile error),
 * consumers get a plain `string`.
 */

declare const messageParams: unique symbol;
declare const paramName: unique symbol;

/**
 * Declares a message slot in a schema. `P` is the union of param names the message
 * requires; omit it for a message with no params.
 *
 * @example
 * ```ts
 * interface MessageSchema {
 *   greeting: Msg;                     // "Hello"
 *   welcome: Msg<'name'>;              // ({ name }) => `Hello, ${name}`
 *   duration: Msg<'hour' | 'min'>;
 * }
 * ```
 */
export interface Msg<P extends string = never> {
  readonly [messageParams]: P;
}

/**
 * A single interpolation slot handed to a locale message function. Branded with its
 * own name so {@link ParamOf} can recover which params a template actually used.
 */
export type MessageParam<P extends string> = (string | number) & {
  readonly [paramName]: P;
};

/** The params object a locale message function receives. */
export type MessageParams<P extends string> = {
  readonly [K in P]: MessageParam<K>;
};

/**
 * What a locale message function must return: the result of the {@link msg} tagged
 * template, carrying the set of params it interpolated. Returning a template that
 * skips a declared param fails to satisfy this type.
 */
export interface MessageTemplate<P extends string> {
  readonly i18nParams: { readonly [K in P]: K };
}

/** Recovers the param name a {@link MessageParam} was branded with. */
export type ParamOf<T> = T extends MessageParam<infer P> ? P : never;

/** Leaf type in the authoring view: plain string, or a template-returning function. */
type TextValue<P extends string> = [P] extends [never] ? string : (params: MessageParams<P>) => MessageTemplate<P>;

/** Leaf type in the consuming view: plain string, or a string-returning function. */
type MessageValue<P extends string> = [P] extends [never]
  ? string
  : (params: { readonly [K in P]: string | number }) => string;

/**
 * The authoring view of a schema — the shape every locale dictionary must have.
 * Messages without params are strings; messages with params are functions.
 */
export type TextsOf<S> = {
  [K in keyof S]: S[K] extends Msg<infer P> ? TextValue<P> : TextsOf<S[K]>;
};

/**
 * The consuming view of a schema — what `t` looks like at a call site. Chaining
 * autocompletes and function params are inferred from the schema.
 */
export type MessagesOf<S> = {
  [K in keyof S]: S[K] extends Msg<infer P> ? MessageValue<P> : MessagesOf<S[K]>;
};

type At<T, K> = K extends keyof T ? T[K] : never;

/**
 * Reshapes an authored dictionary against the schema so that a mismatch reports at
 * the offending key rather than as one opaque error at the top of the object.
 * The intersected mapped type turns any key absent from the schema into `never`,
 * which is how excess keys are rejected at every nesting level.
 */
export type ValidateTexts<S, T> = {
  [K in keyof S]: S[K] extends Msg<infer P>
    ? At<T, K> extends TextValue<P>
      ? At<T, K>
      : TextValue<P>
    : ValidateTexts<S[K], At<T, K>>;
} & { [K in Exclude<keyof T, keyof S>]: never };
