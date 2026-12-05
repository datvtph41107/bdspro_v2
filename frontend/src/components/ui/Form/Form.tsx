import type { ComponentPropsWithRef } from 'react';

export function Form(props: ComponentPropsWithRef<'form'>) {
    return <form {...props} />;
}
