type NestedRecord = { [key: string]: string | string[] | NestedRecord | { title: string; desc: string }[] | { title: string; desc: string } };

export type Translations = {
  [K: string]: string | string[] | NestedRecord | { title: string; desc: string }[];
};

export type DeepValue<T, P extends string> = P extends `${infer K}.${infer R}`
  ? K extends keyof T
    ? T[K] extends Record<string, unknown>
      ? DeepValue<T[K], R>
      : never
    : never
  : P extends keyof T
    ? T[P]
    : never;
