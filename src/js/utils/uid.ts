/**
 * Generates a unique id of the form `${prefix}-${randomString}-${suffix}`.
 *
 * @param [prefix=''] - The prefix to use for the id.
 * @param [suffix=''] - The suffix to use for the id.
 * @returns The unique id.
 */
const uid = (prefix = '', suffix = ''): string => {
  const prefixString = prefix ? prefix + '-' : '';
  const suffixString = suffix ? '-' + suffix : '';
  const randomString = Math.random().toString(36).substring(2, 8); // Pseudo-random string of six alphanumeric characters.

  return `${prefixString}${randomString}${suffixString}`;
};

export { uid };
