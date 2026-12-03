import React from 'react';

/** @param {import('react').ComponentPropsWithRef<'a'>} props */
export function Anchor({ target, rel, ...props }) {
  // Preserve normal anchor navigation and native attributes, including
  // download/referrerPolicy. New browsing contexts never receive an opener.
  const relation = typeof target === 'string' && target.toLowerCase() === '_blank'
    ? [...new Set([...(rel ?? 'noreferrer').split(/\s+/).filter(Boolean)
        .filter(token => token.toLowerCase() !== 'opener'), 'noopener'])].join(' ')
    : rel;
  return <a {...props} target={target} rel={relation}/>;
}
