import type { ComponentPropsWithRef } from 'react';

export function Anchor({ target, rel, ...props }: ComponentPropsWithRef<'a'>) {
    // Keep native navigation. New browsing contexts never receive an opener.
    const relation =
        typeof target === 'string' && target.toLowerCase() === '_blank'
            ? [...new Set([
                  ...(rel ?? 'noreferrer').split(/\s+/).filter(Boolean)
                      .filter(token => token.toLowerCase() !== 'opener'),
                  'noopener',
              ])].join(' ')
            : rel;
    return <a {...props} target={target} rel={relation} />;
}
