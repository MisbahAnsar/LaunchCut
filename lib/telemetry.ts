import * as Sentry from "@sentry/nextjs";

type Attributes = Record<string, string | number | boolean | undefined>;

function clean(attributes: Attributes) {
  return Object.fromEntries(
    Object.entries(attributes).filter(([, value]) => value !== undefined),
  ) as Record<string, string | number | boolean>;
}

/** Runs studio work inside a Sentry span and reports failures. A no-op wrapper when no DSN is set. */
export async function traced<T>(
  name: string,
  op: string,
  attributes: Attributes,
  work: () => Promise<T>,
): Promise<T> {
  return await Sentry.startSpan(
    { name, op, attributes: clean(attributes) },
    async () => {
      try {
        return await work();
      } catch (error) {
        Sentry.captureException(error, { tags: { op }, extra: clean(attributes) });
        throw error;
      }
    },
  );
}

export function breadcrumb(category: string, message: string, data?: Attributes) {
  Sentry.addBreadcrumb({
    category,
    message,
    level: "info",
    data: data ? clean(data) : undefined,
  });
}

export function reportError(error: unknown, context: Attributes = {}) {
  Sentry.captureException(error, { extra: clean(context) });
}
